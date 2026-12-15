// PHI shield: turns a raw healthcare payload into the view a language model may see.
//
// Every identifier is replaced by a stable token such as [NAME-1] or [DATE-2]. The same
// value always gets the same token, so the model can still reason about "the patient in
// PID-5 is also the person named in NTE-3" without seeing the name. The token-to-value
// map (the vault) lives only in this page's memory. It is never sent to a model, written
// to storage or shared with another site.
//
// Detection runs in two layers:
//  1. Field policy. In HL7 v2, every field the Safe Harbor rule set lists as identifying
//     (PID-5, PID-7, NK1-4 and so on) is tokenized whatever its content, even when the
//     value is malformed and a pattern detector would miss it.
//  2. Pattern detection. The rule-based Safe Harbor screener (./phi/) finds identifiers
//     in free text, FHIR JSON and HL7 free-text fields (OBX-5, NTE-3).
// A final egress pass (Vault.scrub) replaces any known value that reappears anywhere in
// a model-bound result, such as inside a validation message, and runs the free-text
// screener once more.
//
// This is a screening aid, not a de-identification guarantee. Use synthetic data.

import { scan, scanFhir, scanHl7v2, parseHl7, HL7_RULES } from "./phi/index.js";

/** Token label for each finding type of the screener. */
const LABELS = Object.freeze({
  name: "NAME", street_address: "ADDRESS", address: "ADDRESS", city: "PLACE", geographic: "PLACE",
  zip: "ZIP", date: "DATE", age: "AGE", phone: "PHONE", fax: "FAX", email: "EMAIL", ssn: "SSN",
  mrn: "MRN", health_plan_id: "PLAN-ID", account_number: "ACCOUNT", payment_card: "ACCOUNT",
  license_number: "LICENSE", license_plate: "PLATE", vin: "VEHICLE", device_id: "DEVICE",
  url: "URL", ip_address: "IP", image: "IMAGE", npi: "ID", employee_id: "ID",
  visit_number: "VISIT", identifier: "ID", resource_id: "ID", biometric: "BIOMETRIC",
});

/** Matches any token this module writes. */
export const TOKEN_RE = /\[(?:NAME|ADDRESS|PLACE|ZIP|DATE|AGE|PHONE|FAX|EMAIL|SSN|MRN|PLAN-ID|ACCOUNT|LICENSE|PLATE|VEHICLE|DEVICE|URL|IP|IMAGE|ID|VISIT|BIOMETRIC|PHI)-\d+\]/g;

/** Values shorter than this are not searched for in other text: "F" or "1" would match everywhere.
 * Two-character values from the HL7 field policy (a surname such as "Li") are searched too. */
const MIN_SCRUB_LENGTH = 3;

/** Components of each HL7 data type that carry the identifier (same choice as the screener). */
const PHI_COMPONENTS = Object.freeze({
  CX: [1], XPN: [1, 2, 3], XON: [1], DLN: [1], TS: [1], XAD: [1, 2, 3, 5, 8, 9], XTN: [1, 4, 5, 6, 7, 8],
});

/**
 * Describe the shape of a value without revealing it: digits become 9, letters A,
 * other characters stay. "19860311" -> "99999999", "(555)555-0144" -> "(999)999-9999".
 *
 * :param value: The raw value.
 * :return: The shape string, cut to 40 characters.
 */
export function shapeOf(value) {
  const s = String(value).replace(/\p{N}/gu, "9").replace(/\p{L}/gu, "A");
  return s.length > 40 ? `${s.slice(0, 40)}...` : s;
}

/**
 * Say whether an HL7 TS/DT value is a well-formed HL7 timestamp, without revealing it.
 *
 * :param value: The raw value.
 * :return: A short description such as "valid HL7 date (YYYYMMDD)".
 */
export function describeDate(value) {
  const m = /^(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2}(?:\.\d{1,4})?)?([+-]\d{4})?$/.exec(String(value));
  if (!m) {
    return "not a valid HL7 date or timestamp";
  }
  const [, y, mo, d] = m;
  if (mo && (+mo < 1 || +mo > 12)) {
    return "not a valid HL7 date (month out of range)";
  }
  if (d) {
    const days = new Date(Date.UTC(+y, +mo, 0)).getUTCDate();
    if (+d < 1 || +d > days) {
      return "not a valid HL7 date (day out of range)";
    }
  }
  const precision = ["YYYY", "YYYYMM", "YYYYMMDD", "YYYYMMDDHH", "YYYYMMDDHHMM", "YYYYMMDDHHMMSS"][[mo, d, m[4], m[5], m[6]].filter(Boolean).length];
  return `valid HL7 ${precision.length > 8 ? "timestamp" : "date"} (${precision}${m[7] ? "+ZZZZ" : ""})`;
}

/**
 * Other spellings of a date, so a converted FHIR date matches the HL7 token.
 *
 * :param value: An HL7 TS or a date string.
 * :return: A list of alternative spellings.
 */
function dateVariants(value) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:(\d{2})(\d{2})(\d{2})?)?(?:\.\d+)?([+-]\d{2})?(\d{2})?$/.exec(String(value));
  if (!m) {
    return [];
  }
  const [, y, mo, d, hh, mi, ss, tzh, tzm] = m;
  const out = [`${y}-${mo}-${d}`, `${mo}/${d}/${y}`, `${y}${mo}${d}`];
  if (hh) {
    const t = `${y}-${mo}-${d}T${hh}:${mi}:${ss || "00"}`;
    out.push(t);
    if (tzh) {
      out.push(`${t}${tzh}:${tzm || "00"}`);
    }
  }
  return out.filter((v) => v !== value);
}

/**
 * Escape a string for use in a regular expression.
 *
 * :param s: The string.
 * :return: The escaped string.
 */
function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * The page-local map between identifiers and tokens.
 */
export class Vault {
  constructor() {
    this.byKey = new Map();
    this.byToken = new Map();
    this.counts = {};
    this.pattern = null;
  }

  /**
   * Return the token for a value, creating one the first time the value is seen.
   *
   * :param value: The raw identifier.
   * :param type: The screener's finding type, such as "name" or "date".
   * :param meta: Optional extra facts kept with the token (field, shape).
   * :return: The token, such as "[NAME-1]".
   */
  tokenFor(value, type, meta = {}) {
    const raw = String(value);
    const key = raw.trim().toLowerCase();
    const known = this.byKey.get(key);
    if (known) {
      return known.token;
    }
    const label = LABELS[type] || "PHI";
    this.counts[label] = (this.counts[label] || 0) + 1;
    const token = `[${label}-${this.counts[label]}]`;
    const { policy, ...rest } = meta;
    const entry = { token, value: raw.trim(), type, label, shape: shapeOf(raw.trim()), policy: Boolean(policy), ...rest };
    if (label === "DATE") {
      entry.dateCheck = describeDate(raw.trim());
    }
    this.byKey.set(key, entry);
    this.byToken.set(token, entry);
    if (label === "DATE") {
      for (const v of dateVariants(raw.trim())) {
        if (!this.byKey.has(v.toLowerCase())) {
          this.byKey.set(v.toLowerCase(), entry);
        }
      }
    }
    this.pattern = null;
    return token;
  }

  /** Number of distinct identifiers held. */
  get size() {
    return this.byToken.size;
  }

  /**
   * The tokens with what the model may know about each: label, field and shape. Never the value.
   *
   * :param only: Optional set of tokens to describe; default every token.
   * :return: A list of plain objects.
   */
  describe(only = null) {
    return [...this.byToken.values()].filter((e) => !only || only.has(e.token)).map((e) => {
      const out = { token: e.token, kind: e.label.toLowerCase(), shape: e.shape };
      if (e.field) {
        out.firstSeenIn = e.field;
      }
      if (e.dateCheck) {
        out.dateCheck = e.dateCheck;
      }
      return out;
    });
  }

  /**
   * Build one regular expression for every known value, longest first.
   *
   * :return: The expression, or null when nothing long enough is held.
   */
  valuePattern() {
    if (this.pattern !== null) {
      return this.pattern || null;
    }
    const keys = [...this.byKey.entries()]
      .filter(([k, e]) => k.length >= MIN_SCRUB_LENGTH || (k.length === 2 && e.policy && /^\p{L}{2}$/u.test(k)))
      .map(([k]) => k)
      .sort((a, b) => b.length - a.length);
    this.pattern = keys.length ? new RegExp(`(?<![A-Za-z0-9_])(?:${keys.map(escapeRe).join("|")})(?![A-Za-z0-9_])`, "gi") : false;
    return this.pattern || null;
  }

  /**
   * Make a string safe for a model: replace every known value with its token, then
   * tokenize anything the free-text screener still finds.
   *
   * :param text: Any string bound for a model.
   * :param options: {freeText: false} skips the free-text screener, for structured
   *   payloads that the field policy already covered.
   * :return: The scrubbed string.
   */
  scrub(text, { freeText = true } = {}) {
    let s = String(text);
    const re = this.valuePattern();
    if (re) {
      s = s.replace(re, (m) => this.byKey.get(m.toLowerCase())?.token || m);
    }
    if (!freeText) {
      return s;
    }
    const found = scan(s.replace(TOKEN_RE, (t) => " ".repeat(t.length)), { minConfidence: 0.6 }).findings;
    return replaceSpans(s, found, (f, raw) => this.tokenFor(raw, f.type, { field: "free text" }));
  }

  /**
   * Scrub every string in a JSON value. Object keys are kept.
   *
   * :param value: Any JSON value bound for a model.
   * :return: A scrubbed deep copy.
   */
  scrubDeep(value) {
    if (typeof value === "string") {
      return this.scrub(value);
    }
    if (Array.isArray(value)) {
      return value.map((v) => this.scrubDeep(v));
    }
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, this.scrubDeep(v)]));
    }
    return value;
  }

  /**
   * Put the real values back for display in this page. Never use the result in a model call.
   *
   * :param text: Text with tokens, such as a model's answer.
   * :return: The text with values.
   */
  reveal(text) {
    return String(text).replace(TOKEN_RE, (t) => this.byToken.get(t)?.value ?? t);
  }

  /**
   * Look up the value behind a token, for display in this page only.
   *
   * :param token: A token such as "[NAME-1]".
   * :return: The value, or undefined.
   */
  valueOf(token) {
    return this.byToken.get(token)?.value;
  }
}

/**
 * Replace non-overlapping spans of a string.
 *
 * :param text: The source string.
 * :param spans: Objects with start and end offsets.
 * :param replace: Called with (span, rawText) and returns the replacement.
 * :return: The new string.
 */
function replaceSpans(text, spans, replace) {
  const list = spans.filter((f) => Number.isInteger(f.start) && Number.isInteger(f.end) && f.end > f.start)
    .sort((a, b) => a.start - b.start || b.end - a.end);
  let out = "";
  let pos = 0;
  for (const f of list) {
    if (f.start < pos) {
      continue;
    }
    out += text.slice(pos, f.start) + replace(f, text.slice(f.start, f.end));
    pos = f.end;
  }
  return out + text.slice(pos);
}

/**
 * Split s (which starts at offset base) on sep, keeping offsets.
 *
 * :return: A list of {v, start, end}.
 */
function splitPos(s, sep, base) {
  const out = [];
  let start = 0;
  for (let i = 0; i <= s.length; i += 1) {
    if (i === s.length || s[i] === sep) {
      out.push({ v: s.slice(start, i), start: base + start, end: base + i });
      start = i + 1;
    }
  }
  return out;
}

/**
 * Field-policy spans: every component of every identifying HL7 field, valid or not.
 *
 * :param message: The raw HL7 v2 message.
 * :return: A list of spans with type, field and start/end.
 */
export function hl7PolicySpans(message) {
  const { segments, enc } = parseHl7(message);
  const out = [];
  for (const seg of segments) {
    const rules = HL7_RULES[seg.id] || {};
    for (const [no, rule] of Object.entries(rules)) {
      const f = seg.fields[Number(no)];
      if (!f || !f.v || f.v === "\"\"") {
        continue;
      }
      const wanted = PHI_COMPONENTS[rule.dt];
      splitPos(f.v, enc.rep, f.start).forEach((rep, ri) => {
        const comps = splitPos(rep.v, enc.comp, rep.start);
        const pick = wanted ? wanted.map((n) => [n, comps[n - 1]]) : [[0, rep]];
        for (const [n, part] of pick) {
          if (!part || !part.v || part.v === "\"\"") {
            continue;
          }
          let type = rule.type;
          if (rule.dt === "XAD") {
            type = n <= 2 ? "street_address" : n === 5 ? "zip" : "city";
          }
          const field = `${seg.id}-${no}${ri ? `[${ri + 1}]` : ""}${n && comps.length > 1 ? `.${n}` : ""}`;
          out.push({ start: part.start, end: part.end, type, field, confidence: 1 });
        }
      });
    }
  }
  return out;
}

/**
 * Merge two span lists, keeping the first list's span where two overlap.
 *
 * :return: The merged, sorted list.
 */
function mergeSpans(first, second) {
  const kept = [...first];
  for (const s of second) {
    if (!kept.some((k) => k.start < s.end && s.start < k.end)) {
      kept.push(s);
    }
  }
  return kept.sort((a, b) => a.start - b.start);
}

/**
 * Detect the payload kind: "hl7v2", "fhir", "text" or "empty".
 *
 * :param text: The payload.
 * :return: The kind.
 */
export function kindOf(text) {
  const t = String(text || "").replace(/^[\x0b\s]+/, "");
  if (!t) {
    return "empty";
  }
  if (/^(MSH|BHS|FHS)[^\r\n\w]/.test(t)) {
    return "hl7v2";
  }
  if (t[0] === "{") {
    try {
      JSON.parse(t);
      return "fhir";
    } catch {
      return "text";
    }
  }
  return "text";
}

/**
 * Shield a payload. Fills the vault and returns the model's view of the payload.
 *
 * :param text: The raw payload: HL7 v2, FHIR JSON or free text.
 * :param vault: The page's Vault.
 * :return: {kind, text, spans, marks}: the shielded text; where each identifier was
 *   (field or path, kind, token; never the value); and, for the page only, the raw offsets.
 */
export function shieldPayload(text, vault) {
  const raw = String(text || "");
  const kind = kindOf(raw);
  let spans = [];
  if (kind === "hl7v2") {
    const policy = hl7PolicySpans(raw);
    const found = scanHl7v2(raw, { minConfidence: 0.5 }).findings;
    spans = mergeSpans(policy, found);
  } else if (kind === "fhir") {
    spans = scanFhir(raw, { minConfidence: 0.5 }).findings;
  } else if (kind === "text") {
    spans = scan(raw, { minConfidence: 0.5 }).findings;
  }
  const where = [];
  const marks = [];
  const shielded = replaceSpans(raw, spans, (f, value) => {
    const token = vault.tokenFor(value, f.type, { field: f.field || f.path || "free text", policy: f.confidence === 1 });
    const kindLabel = (LABELS[f.type] || "PHI").toLowerCase();
    where.push({ at: f.field || f.path || "free text", kind: kindLabel, token });
    marks.push({ start: f.start, end: f.end, token, kind: kindLabel });
    return token;
  });
  // "marks" holds offsets into the raw text for the page's own highlighting. Never send it to a model.
  return { kind, text: kind === "empty" ? "" : vault.scrub(shielded, { freeText: kind === "text" }), spans: where, marks };
}
