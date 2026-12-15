// phi-engine: rule-based screening for the 18 HIPAA Safe Harbor identifier categories (45 CFR 164.514(b)(2)).
// Pure ES modules. No DOM, no file system, no network, no eval, no runtime dependencies.
// A screening aid only: it does not determine that data is de-identified.

import { CATEGORIES, RESTRICTED_ZIP3, CFR } from './categories.js';
import { detectText, resolveOverlaps } from './text.js';
import { detectFhir, classifyIdentifier } from './fhir.js';
import { detectHl7, parseHl7, HL7_RULES } from './hl7.js';
import { redact, tagFor } from './redact.js';
import * as validators from './validators.js';

export { CATEGORIES, RESTRICTED_ZIP3, CFR, redact, tagFor, validators, classifyIdentifier, parseHl7, HL7_RULES };
export const VERSION = '0.1.0';

const DEFAULT_MIN = 0.5;

function finish(findings, opts) {
  const min = opts.minConfidence == null ? DEFAULT_MIN : opts.minConfidence;
  const cats = opts.categories ? new Set(opts.categories) : null;
  const kept = resolveOverlaps(findings.filter((f) => f.confidence >= min && (!cats || cats.has(f.category))));
  return { findings: kept, summary: summarize(kept) };
}

/** Counts by category and type, plus which of the 18 categories were found and which were not. */
export function summarize(findings) {
  const byCategory = {}, byType = {};
  for (const f of findings) {
    byCategory[f.category] = (byCategory[f.category] || 0) + 1;
    byType[f.type] = (byType[f.type] || 0) + 1;
  }
  const found = Object.keys(byCategory).sort();
  return {
    total: findings.length,
    byCategory,
    byType,
    categoriesFound: found.map((id) => ({ id, label: CATEGORIES[id].label, count: byCategory[id] })),
    categoriesNotFound: Object.keys(CATEGORIES).filter((id) => !byCategory[id]),
    maxConfidence: findings.reduce((m, f) => Math.max(m, f.confidence), 0),
    ageOver89: findings.some((f) => f.ageOver89 || f.type === 'age'),
    restrictedZip3: findings.some((f) => f.zip3 && f.zip3.restricted),
    note: 'Screening aid only. Absence of findings does not mean the data is de-identified.',
  };
}

/**
 * Scan free text.
 * opts: { minConfidence = 0.5, categories: ['A'...'R'], referenceDate: Date, restrictedZip3: string[] }
 * Returns { findings: [{ type, category, start, end, match, confidence, rule, ... }], summary }.
 */
export function scan(text, opts = {}) {
  return finish(detectText(text, opts), opts);
}

/** Scan a FHIR R4 resource or Bundle (JSON string or object). Findings add `path` and `jsonPath`. */
export function scanFhir(resourceOrBundleJson, opts = {}) {
  return finish(detectFhir(resourceOrBundleJson, opts), opts);
}

/** Scan an HL7 v2 message. Findings add `field` (e.g. PID-5.1), `segment` and `line`. */
export function scanHl7v2(message, opts = {}) {
  return finish(detectHl7(message, opts), opts);
}

/** Guess the payload kind and scan it: FHIR JSON, HL7 v2, or free text. */
export function scanAuto(input, opts = {}) {
  if (input && typeof input === 'object') return Object.assign({ kind: 'fhir' }, scanFhir(input, opts));
  const s = String(input == null ? '' : input);
  const t = s.replace(/^[\x0b\s]+/, '');
  if (t[0] === '{') {
    try { return Object.assign({ kind: 'fhir' }, scanFhir(s, opts)); } catch (_) { /* not JSON: fall through to text */ }
  }
  if (/^(MSH|BHS|FHS)[^\r\n\w]/.test(t)) return Object.assign({ kind: 'hl7v2' }, scanHl7v2(s, opts));
  return Object.assign({ kind: 'text' }, scan(s, opts));
}
