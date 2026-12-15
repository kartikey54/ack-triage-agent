// The interface desk: one workspace message, its analysis and the outputs made from it.
//
// Each operation returns two things: what the page shows the visitor (real values), and
// what a model may see (shielded by ./shield.js). Nothing here touches the DOM, so the
// same rules run in the page, in the Node tests and behind the assistant's tools.

import H from "./vendor/hl7.js";
import D from "./vendor/dict.js";
import F from "./vendor/fhir.js";
import FC from "./vendor/fhir-check.js";
import A from "./vendor/ack.js";
import { Vault, shieldPayload, kindOf } from "./shield.js";
import { CATEGORIES } from "./phi/index.js";
import { SAMPLES, sampleById } from "./samples.js";

/** Largest workspace the desk accepts, in characters. */
export const MAX_MESSAGE_CHARS = 200_000;

/** Largest shielded FHIR bundle returned to a model in full, in characters. */
const MAX_BUNDLE_FOR_MODEL = 14_000;

/** ACK codes for original mode (AA/AE/AR) and enhanced commit mode (CA/CE/CR). */
export const ACK_CODES = Object.freeze(["AA", "AE", "AR", "CA", "CE", "CR"]);

/** HL7 table 0357 error codes the desk can write into ERR-3. */
export const ERROR_CODES = Object.freeze(Object.keys(D.TABLES["0357"]));

/**
 * Format today's date for the state reader, so the model never guesses it.
 *
 * :param now: The current time.
 * :return: {iso, label}, such as {iso: "2026-12-10", label: "Thu, Dec 10, 2026"}.
 */
function today(now) {
  const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const label = now.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  return { iso, label };
}

/**
 * Parse an ERR location such as "PID-7", "PID-5.1" or "OBX-6" with an occurrence number.
 *
 * :param field: The field reference.
 * :param occurrence: Which repeat of the segment, 1-based.
 * :return: The location array [segment, sequence, field, repetition, component], or null.
 */
export function parseFieldRef(field, occurrence = 1) {
  const m = /^([A-Z][A-Z0-9]{2})(?:-(\d{1,3})(?:\.(\d{1,2}))?)?$/.exec(String(field || "").trim().toUpperCase());
  if (!m) {
    return null;
  }
  const loc = [m[1], String(occurrence || 1)];
  if (m[2]) {
    loc.push(m[2]);
  }
  if (m[3]) {
    loc.push("1", m[3]);
  }
  return loc;
}

export class Desk {
  /**
   * :param clock: A function returning the current Date (tests pass a fixed one).
   */
  constructor(clock = () => new Date()) {
    this.clock = clock;
    this.version = 0;
    this.reset("", "empty");
  }

  /**
   * Replace the workspace. Clears every output and starts a new vault.
   *
   * :param text: The new message.
   * :param source: Where it came from: "sample:<id>", "pasted" or "empty".
   */
  reset(text, source) {
    this.text = String(text || "");
    this.source = source;
    // One vault for the whole page session: a token keeps meaning the same value even
    // after the workspace changes, so older chat turns never point at someone else.
    this.vault = this.vault || new Vault();
    this.analysisCache = null;
    this.fhir = null;
    this.ack = null;
    this.version += 1;
  }

  /**
   * Put a message in the workspace, as the page's own text box does.
   *
   * :param text: The message.
   * :return: {ok: true, version} or {ok: false, reason, field}.
   */
  setMessage(text) {
    const s = String(text ?? "");
    if (s.length > MAX_MESSAGE_CHARS) {
      return { ok: false, reason: `The message is longer than ${MAX_MESSAGE_CHARS.toLocaleString("en-US")} characters.`, field: "message" };
    }
    this.reset(s, s.trim() ? "pasted" : "empty");
    return { ok: true, version: this.version };
  }

  /**
   * Load a synthetic sample into the workspace.
   *
   * :param id: The sample id.
   * :return: {ok: true, version, sample} or {ok: false, reason, field}.
   */
  loadSample(id) {
    const sample = sampleById(id);
    if (!sample) {
      return { ok: false, reason: `There is no sample "${id}".`, field: "id" };
    }
    this.reset(sample.text, `sample:${sample.id}`);
    return { ok: true, version: this.version, sample: { id: sample.id, label: sample.label } };
  }

  /**
   * Analyse the workspace once per version: kind, shielded view, parse, checks.
   *
   * :return: The cached analysis.
   */
  analysis() {
    if (this.analysisCache) {
      return this.analysisCache;
    }
    const kind = kindOf(this.text);
    const shielded = shieldPayload(this.text, this.vault);
    const out = { kind, shielded, msg: null, info: null, issues: [], ackFindings: [], json: null, jsonError: null };
    if (kind === "hl7v2") {
      out.msg = H.parse(this.text);
      out.info = H.messageInfo(out.msg);
      out.issues = H.validate(out.msg);
      out.ackFindings = A.findings(out.msg);
      out.shieldedMsg = H.parse(shielded.text);
      // Convert now, before any answer leaves the page: identifiers the FHIR screener finds
      // only in the converted bundle (such as an order number) join the vault up front, so
      // every later result hides them the same way.
      out.mapped = F.map(this.text);
      if (out.mapped && out.mapped.bundle) {
        out.mappedText = JSON.stringify(out.mapped.bundle, null, 2);
        out.mappedShield = shieldPayload(out.mappedText, this.vault);
        out.shielded.text = this.vault.scrub(out.shielded.text, { freeText: false });
        out.shieldedMsg = H.parse(out.shielded.text);
      }
    } else if (kind === "fhir") {
      out.json = JSON.parse(this.text);
    }
    this.analysisCache = out;
    return out;
  }

  /**
   * The tokens of the current workspace (and its converted bundle).
   *
   * :return: A Set of tokens.
   */
  currentTokens() {
    const a = this.analysis();
    const spans = [...a.shielded.spans, ...(a.mappedShield ? a.mappedShield.spans : [])];
    return new Set(spans.map((s) => s.token));
  }

  /**
   * Every fault the desk's own checks found, deterministic, for the model to report.
   *
   * :return: A list of {field, problem, errorCode}.
   */
  faults() {
    const a = this.analysis();
    if (a.kind !== "hl7v2") {
      return [];
    }
    const out = a.issues.filter((i) => i.level === "error" || i.level === "warn").map((i) => ({ field: String(i.where || "message").replace(/^[A-Z0-9]{3} (?=[A-Z0-9]{3}-)/, ""), problem: i.text }));
    for (const x of a.ackFindings) {
      const hit = out.find((o) => o.field === x.at);
      if (hit) {
        hit.errorCode = x.code;
      } else {
        out.push({ field: x.at, problem: x.why, errorCode: x.code });
      }
    }
    return out;
  }

  /**
   * Make any value safe for a model.
   *
   * :param value: A JSON value built from workspace data.
   * :return: The scrubbed copy.
   */
  forModel(value) {
    return this.vault.scrubDeep(value);
  }

  /**
   * The summary state the assistant reads first. Model-safe.
   *
   * :return: Plain JSON.
   */
  state() {
    const a = this.analysis();
    const out = {
      version: this.version,
      workspace: { kind: a.kind, source: this.source, characters: this.text.length },
      samples: SAMPLES.map((s) => ({ id: s.id, label: s.label })),
      shield: {
        identifiersHidden: this.currentTokens().size,
        note: "Identifiers in the workspace appear to you only as tokens such as [NAME-1]. The visitor sees the real values on the page.",
      },
      outputs: {
        fhirBundle: this.fhir ? { resources: this.fhir.resources, structuralIssues: this.fhir.issues.length } : null,
        acknowledgment: this.ack ? { code: this.ack.code, errors: this.ack.errs.length } : null,
      },
    };
    if (a.kind === "hl7v2") {
      out.message = {
        type: a.info.key,
        title: a.info.def ? a.info.def.title : null,
        structure: a.info.structure || null,
        version: a.info.version || null,
        controlId: a.info.control || null,
        segments: a.msg.segments.map((s) => s.id).join(" "),
        problems: a.issues.filter((i) => i.level === "error").length,
        warnings: a.issues.filter((i) => i.level === "warn").length,
        acknowledgmentChecks: a.ackFindings.length,
        ackMode: H.val(a.msg, "MSH", 15) || H.val(a.msg, "MSH", 16) ? "enhanced" : "original",
        faultsFoundByTheDesk: this.faults(),
      };
      if (a.msg.segments.some((s) => s.id === "OBX")) {
        out.message.orders = this.orders(a);
        out.message.observations = this.observations(a);
      }
    } else if (a.kind === "fhir") {
      out.message = { resourceType: a.json && a.json.resourceType, id: a.json && a.json.id ? "[present]" : null };
    }
    // Today's date is not about the patient: add it after the scrub, so the model has it.
    return { today: today(this.clock()), ...this.forModel(out) };
  }

  /**
   * The workspace, shielded and explained field by field. Model-safe.
   *
   * :param segment: Optional segment id to limit an HL7 answer, such as "PID".
   * :return: Plain JSON.
   */
  inspect(segment) {
    const a = this.analysis();
    if (a.kind === "empty") {
      return { ok: false, reason: "The workspace is empty. Load a sample or paste a message first." };
    }
    if (a.kind !== "hl7v2") {
      const body = a.kind === "fhir" ? JSON.parse(a.shielded.text) : a.shielded.text;
      return this.forModel({ ok: true, kind: a.kind, shieldedContent: body, identifiers: this.vault.describe(this.currentTokens()) });
    }
    const want = segment ? String(segment).toUpperCase() : null;
    const segs = a.shieldedMsg.segments.filter((s) => !want || s.id === want);
    if (want && !segs.length) {
      return { ok: false, reason: `The message has no ${want} segment. It has: ${a.msg.segments.map((s) => s.id).join(" ")}.` };
    }
    const segments = segs.map((s) => {
      const def = D.SEGMENTS[s.id];
      const fields = [];
      s.fields.forEach((f, k) => {
        if (!f || !f.raw || k === 0) {
          return;
        }
        const fd = def && def.fields[k - 1];
        const entry = { field: `${s.id}-${k}`, value: f.raw };
        if (fd) {
          entry.name = fd[0];
          entry.dataType = fd[1];
        }
        fields.push(entry);
      });
      return { line: s.line, segment: s.id, name: def ? def.name : "not in the bundled dictionary", fields };
    });
    return this.forModel({
      ok: true,
      kind: "hl7v2",
      message: {
        type: a.info.key,
        version: a.info.version,
        controlId: a.info.control,
        lineEnding: a.msg.ending,
        acceptAckType: H.val(a.msg, "MSH", 15) || "(empty)",
        applicationAckType: H.val(a.msg, "MSH", 16) || "(empty)",
        ackMode: H.val(a.msg, "MSH", 15) || H.val(a.msg, "MSH", 16) ? "enhanced" : "original",
      },
      orders: this.orders(a),
      observations: this.observations(a),
      segments,
      problems: a.issues.map((i) => ({ level: i.level, where: i.where, text: i.text, fix: i.fix })),
      acknowledgmentChecks: a.ackFindings.map((x) => ({ errorCode: x.code, meaning: x.text, at: x.at, why: x.why })),
      identifiers: this.vault.describe(this.currentTokens()),
    });
  }

  /**
   * A summary of each OBR, so a model can check required order fields at a glance.
   *
   * :param a: The analysis.
   * :return: A list, empty when the message has no OBR.
   */
  orders(a) {
    return a.msg.segments.filter((s) => s.id === "OBR").map((s) => ({
      line: s.line,
      "OBR-4 code": H.val(a.msg, s, 4, 1) || "(empty)",
      "OBR-4 coding system": H.val(a.msg, s, 4, 3) || "(empty)",
      "OBR-4 name": H.val(a.msg, s, 4, 2) || "(empty)",
      "OBR-25 result status": H.val(a.msg, s, 25) || "(empty)",
    }));
  }

  /**
   * A summary of each OBX: code, coding system, value, unit, range, flag and status.
   *
   * :param a: The analysis.
   * :return: A list, empty when the message has no OBX.
   */
  observations(a) {
    let n = 0;
    return a.msg.segments.filter((s) => s.id === "OBX").map((s) => {
      n += 1;
      return {
        occurrence: n,
        line: s.line,
        "OBX-2 value type": H.val(a.msg, s, 2) || "(empty)",
        "OBX-3 code": H.val(a.msg, s, 3, 1) || "(empty)",
        "OBX-3 name": H.val(a.msg, s, 3, 2) || "(empty)",
        "OBX-3 coding system": H.val(a.msg, s, 3, 3) || "(empty)",
        "OBX-5 value": H.val(a.msg, s, 5) || "(empty)",
        "OBX-6 unit": H.val(a.msg, s, 6, 1) || "(empty)",
        "OBX-7 range": H.val(a.msg, s, 7) || "(empty)",
        "OBX-8 flag": H.val(a.msg, s, 8) || "(empty)",
        "OBX-11 status": H.val(a.msg, s, 11) || "(empty)",
      };
    });
  }

  /**
   * Where the identifiers are, by Safe Harbor category. Model-safe: no values.
   *
   * :return: Plain JSON.
   */
  phiReport() {
    const a = this.analysis();
    if (a.kind === "empty") {
      return { ok: false, reason: "The workspace is empty. Load a sample or paste a message first." };
    }
    const byKind = {};
    for (const s of a.shielded.spans) {
      byKind[s.kind] = (byKind[s.kind] || 0) + 1;
    }
    return this.forModel({
      ok: true,
      kind: a.kind,
      found: a.shielded.spans.length,
      byKind,
      where: a.shielded.spans.slice(0, 80),
      identifiers: this.vault.describe(this.currentTokens()),
      categories: Object.values(CATEGORIES).map((c) => `${c.id}: ${c.label.split(" (")[0]}`),
      note: "Rule-based screening against the 18 HIPAA Safe Harbor categories. A screening aid only; it does not prove data is de-identified.",
    });
  }

  /**
   * Convert the HL7 v2 workspace to a FHIR R4 Bundle and keep it as the desk's output.
   *
   * :return: {ok: true, ...model-safe summary} or {ok: false, reason}.
   */
  convertToFhir() {
    const a = this.analysis();
    if (a.kind !== "hl7v2") {
      return { ok: false, reason: a.kind === "empty" ? "The workspace is empty. Load an HL7 v2 message first." : "Only HL7 v2 messages convert to FHIR here. The workspace holds " + a.kind + "." };
    }
    const r = a.mapped;
    if (!r || !r.bundle) {
      return { ok: false, reason: "The converter could not read this message." };
    }
    const issues = FC.check(r.bundle);
    const resources = {};
    for (const e of r.bundle.entry || []) {
      const t = e.resource && e.resource.resourceType;
      resources[t] = (resources[t] || 0) + 1;
    }
    const bundleText = a.mappedText;
    this.fhir = { bundle: r.bundle, text: bundleText, flags: r.flags, links: r.links, issues, resources };
    // The bundle has the real values. Its model view went through the FHIR screener and the vault.
    const shielded = a.mappedShield.text;
    const out = {
      ok: true,
      shownOnPage: "The FHIR Bundle with the real values is in the page's FHIR output panel.",
      resources,
      mappingNotes: r.flags.slice(0, 40).map((f) => ({ source: f.label, kind: f.kind, note: f.text })),
      structuralIssues: issues.slice(0, 40),
    };
    if (shielded.length <= MAX_BUNDLE_FOR_MODEL) {
      out.shieldedBundle = JSON.parse(shielded);
    } else {
      out.shieldedBundle = `Too large to return (${shielded.length} characters). Ask about one resource type at a time.`;
    }
    return this.forModel(out);
  }

  /**
   * Build an HL7 acknowledgment for the workspace message and keep it as the desk's output.
   *
   * :param code: "auto" or one of ACK_CODES.
   * :param errors: [{errorCode, field, occurrence}] for ERR segments; empty uses the checks.
   * :param text: Optional MSA-3 text (deprecated field; kept for old receivers).
   * :return: {ok: true, ...model-safe ACK} or {ok: false, reason, field}.
   */
  buildAck({ code = "auto", errors = [], text = "" } = {}) {
    const a = this.analysis();
    if (a.kind !== "hl7v2") {
      return { ok: false, reason: "Acknowledgments answer HL7 v2 messages. The workspace holds " + a.kind + ".", field: "code" };
    }
    if (code !== "auto" && !ACK_CODES.includes(code)) {
      return { ok: false, reason: `"${code}" is not an acknowledgment code. Use one of ${ACK_CODES.join(", ")}.`, field: "code" };
    }
    const errs = [];
    for (const e of errors) {
      if (!ERROR_CODES.includes(String(e.errorCode))) {
        return { ok: false, reason: `Error code ${e.errorCode} is not in HL7 table 0357.`, field: "errors" };
      }
      const loc = e.field ? parseFieldRef(e.field, e.occurrence) : [];
      if (e.field && !loc) {
        return { ok: false, reason: `"${e.field}" is not a field reference like PID-7 or OBX-6.`, field: "errors" };
      }
      errs.push({ code: String(e.errorCode), loc });
    }
    const r = A.build(this.text, { outcome: code, errors: errs, msa3Text: text ? String(text) : undefined, now: this.nowTs() });
    if (r.error) {
      return { ok: false, reason: { nomsh: "The message has no MSH segment.", empty: "The workspace is empty.", code: "That code is not valid here." }[r.error] || r.error, field: "code" };
    }
    this.ack = { code: r.code, autoCode: r.autoCode, errs: r.errs, text: r.text, notes: r.notes, explain: r.explain, mode: r.mode };
    return this.forModel({
      ok: true,
      shownOnPage: "The acknowledgment is in the page's ACK output panel.",
      code: r.code,
      codeFromChecks: r.autoCode,
      mode: r.mode,
      acknowledgment: r.text.split("\r"),
      notes: r.notes.map((n) => `${n.level}: ${n.text}`),
    });
  }

  /**
   * The current time as an HL7 timestamp, from the desk's clock.
   *
   * :return: Such as "20261210093000-0500".
   */
  nowTs() {
    const d = this.clock();
    const p = (n) => String(n).padStart(2, "0");
    const off = -d.getTimezoneOffset();
    const tz = `${off >= 0 ? "+" : "-"}${p(Math.floor(Math.abs(off) / 60))}${p(Math.abs(off) % 60)}`;
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}${tz}`;
  }

  /**
   * Read-only check for saving a de-identified copy. Changes nothing.
   *
   * :param what: "workspace" or "fhir".
   * :param expectedVersion: The workspace version the visitor saw.
   * :return: {ok: true, filename, content, hidden} or {ok: false, reason, field}.
   */
  checkSave({ what, expectedVersion }) {
    if (expectedVersion !== this.version) {
      return { ok: false, reason: `The workspace changed (version ${this.version}, not ${expectedVersion}). Read the desk state again.`, field: "expectedVersion" };
    }
    const a = this.analysis();
    if (a.kind === "empty") {
      return { ok: false, reason: "The workspace is empty, so there is nothing to save.", field: "what" };
    }
    if (what === "fhir") {
      if (!this.fhir) {
        return { ok: false, reason: "There is no FHIR output yet. Convert the message first.", field: "what" };
      }
      const s = shieldPayload(this.fhir.text, this.vault);
      return { ok: true, what, filename: "wardline-deidentified-bundle.json", content: s.text, hidden: s.spans.length };
    }
    if (what !== "workspace") {
      return { ok: false, reason: `Choose "workspace" or "fhir", not "${what}".`, field: "what" };
    }
    const ext = { hl7v2: "hl7", fhir: "json", text: "txt" }[a.kind];
    return { ok: true, what, filename: `wardline-deidentified.${ext}`, content: a.shielded.text, hidden: a.shielded.spans.length };
  }
}
