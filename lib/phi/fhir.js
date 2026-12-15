// FHIR R4 structural scan: locates identifiers by element path, then runs the free-text scan on narrative and notes.

import { citation } from './categories.js';
import { parseJsonWithPositions } from './jsonpos.js';
import { detectText, refParts, resolveOverlaps } from './text.js';
import { isValidDate, ageAt, zip3Info, zipIsIdentifying } from './validators.js';

const PERSON = new Set(['Patient', 'RelatedPerson', 'Person']);
const PERSON_KEYS = new Set(['name', 'telecom', 'address', 'photo', 'contact', 'extension', 'id']);
// Resources that describe providers, places or definitions rather than the individual. Not scanned.
const SKIP = new Set(['Practitioner', 'PractitionerRole', 'Organization', 'Location', 'HealthcareService', 'Endpoint', 'CapabilityStatement',
  'StructureDefinition', 'ValueSet', 'CodeSystem', 'ConceptMap', 'SearchParameter', 'OperationDefinition', 'ImplementationGuide', 'Medication', 'Substance', 'Questionnaire', 'PlanDefinition', 'ActivityDefinition', 'Library']);
const CLINICAL_DATE_KEYS = new Set(['birthDate', 'deceasedDateTime', 'effectiveDateTime', 'effectiveInstant', 'issued', 'onsetDateTime', 'abatementDateTime',
  'recordedDate', 'performedDateTime', 'authoredOn', 'occurrenceDateTime', 'dateAsserted', 'whenHandedOver', 'whenPrepared', 'valueDateTime', 'valueDate', 'collectedDateTime']);
const OTHER_DATE_KEY = /^(?:date|start|end|created|recorded|lastOccurrence|onsetDate|period)$|(?:Date|DateTime|Instant)$/;
const FREE_TEXT_KEYS = new Set(['div', 'valueString', 'valueMarkdown', 'comment', 'conclusion', 'description', 'note']);
const FHIR_DATE = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;
const SSN_SYS = /us-ssn|2\.16\.840\.1\.113883\.4\.1$/i;
const NPI_SYS = /us-npi|2\.16\.840\.1\.113883\.4\.6$/i;
const MBI_SYS = /us-mbi|medicare|medicaid/i;

// FHIR cardinality varies by element and by input quality, so every element read as a list goes through arr().
const arr = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const str = (x) => (typeof x === 'string' ? x : '');

/** Map a FHIR Identifier to a Safe Harbor category. */
export function classifyIdentifier(id, resourceType) {
  const t = isObj(id.type) ? id.type : {};
  const codes = arr(t.coding).map((c) => (isObj(c) ? String(c.code || '') : '').toUpperCase());
  const label = str(t.text);
  if (/\b(?:SSN|social security)\b/i.test(label)) codes.push('SS');
  else if (/\b(?:MRN|medical record)\b/i.test(label)) codes.push('MR');
  else if (/\b(?:member|subscriber|medicaid|medicare|beneficiary|MBI)\b/i.test(label)) codes.push('MB');
  else if (/\b(?:driver|passport|licen[cs]e)\b/i.test(label)) codes.push('DL');
  else if (/\baccount\b/i.test(label)) codes.push('AN');
  const sys = str(id.system);
  const has = (...c) => c.some((x) => codes.includes(x));
  if (has('SS', 'SB') || SSN_SYS.test(sys)) return ['ssn', 'G', 0.98];
  if (has('MR', 'PI', 'PT', 'PN', 'MRT') || /mrn|medical.?record/i.test(sys)) return ['mrn', 'H', 0.95];
  if (has('MB', 'MA', 'MC', 'SN', 'MCN') || MBI_SYS.test(sys) || /member|subscriber/i.test(sys)) return ['health_plan_id', 'I', 0.95];
  if (has('DL', 'PPN', 'DEA', 'LN', 'MD', 'CZ') || /driver|passport|licen[cs]e/i.test(sys)) return ['license_number', 'K', 0.95];
  if (has('AN', 'ACSN', 'FILL') || /account/i.test(sys)) return ['account_number', 'J', 0.9];
  if (has('NPI', 'PRN') || NPI_SYS.test(sys)) return ['npi', 'R', 0.8];
  if (has('VN') || /visit|encounter/i.test(sys)) return ['visit_number', 'R', 0.9];
  if (resourceType === 'Coverage') return ['health_plan_id', 'I', 0.9];
  if (resourceType === 'Account') return ['account_number', 'J', 0.9];
  if (resourceType === 'Device') return ['device_id', 'M', 0.9];
  if (PERSON.has(resourceType)) return ['identifier', 'R', 0.85];
  return ['identifier', 'R', 0.6];
}

/**
 * Scan a FHIR R4 resource or Bundle. Accepts a JSON string (findings then carry start/end offsets into it) or an
 * already-parsed object (start/end are null). Every finding carries `path` (FHIR style, e.g. Patient.name[0].family)
 * and `jsonPath` (location in the input, e.g. entry[0].resource.name[0].family).
 */
export function detectFhir(input, opts = {}) {
  let root, spans = null;
  if (typeof input === 'string') { const p = parseJsonWithPositions(input); root = p.value; spans = p.spans; } else root = input;
  const ref = refParts(opts.referenceDate);
  const out = [];

  const emit = (jp, fp, value, type, cat, conf, rule, extra) => {
    if (typeof value !== 'string' && typeof value !== 'number') return;
    if (value === '') return;
    const sp = spans && spans.get(jp);
    out.push(Object.assign({
      type, category: cat, start: sp ? sp.start : null, end: sp ? sp.end : null, match: String(value),
      confidence: conf, rule: `${rule} [${citation(cat)}]`, path: fp, jsonPath: jp,
    }, extra || {}));
  };

  const dateExtra = (v, isBirth) => {
    const m = FHIR_DATE.exec(v);
    if (!m) return null;
    const y = +m[1], mo = m[2] ? +m[2] : null, d = m[3] ? +m[3] : null;
    if (mo && d && !isValidDate(y, mo, d)) return null;
    const extra = { parts: { y, m: mo || undefined, d: d || undefined } };
    if (isBirth) {
      extra.dateRole = 'birth';
      if (ageAt({ y, m: mo || 12, d: d || 31 }, ref) > 89) extra.ageOver89 = true;
    }
    if (!mo && !extra.ageOver89) return null; // a year alone is permitted unless it indicates an age over 89
    return extra;
  };

  const textScan = (jp, fp, s) => {
    const sp = spans && spans.get(jp);
    for (const f of resolveOverlaps(detectText(s, opts))) {
      const mapped = !sp ? { start: null, end: null } : sp.raw ? { start: sp.start + f.start, end: sp.start + f.end } : { start: sp.map[f.start], end: sp.map[f.end] };
      out.push(Object.assign({}, f, mapped, { path: fp, jsonPath: jp, rule: f.rule.replace(' [', ' in free text [') }));
    }
  };

  const J = (a, b) => (typeof b === 'number' ? `${a}[${b}]` : (a ? `${a}.${b}` : b));

  const name = (n, jp, fp, conf) => {
    if (!isObj(n)) return;
    if (n.text) emit(J(jp, 'text'), J(fp, 'text'), n.text, 'name', 'A', conf, 'fhir-HumanName');
    if (n.family) emit(J(jp, 'family'), J(fp, 'family'), n.family, 'name', 'A', conf, 'fhir-HumanName');
    arr(n.given).forEach((g, i) => emit(J(J(jp, 'given'), i), J(J(fp, 'given'), i), g, 'name', 'A', conf, 'fhir-HumanName'));
  };
  const address = (a, jp, fp) => {
    if (!isObj(a)) return;
    if (a.text) emit(J(jp, 'text'), J(fp, 'text'), a.text, 'street_address', 'B', 0.95, 'fhir-Address');
    arr(a.line).forEach((l, i) => emit(J(J(jp, 'line'), i), J(J(fp, 'line'), i), l, 'street_address', 'B', 0.95, 'fhir-Address'));
    if (a.city) emit(J(jp, 'city'), J(fp, 'city'), a.city, 'city', 'B', 0.95, 'fhir-Address');
    if (a.district) emit(J(jp, 'district'), J(fp, 'district'), a.district, 'city', 'B', 0.95, 'fhir-Address');
    if (a.postalCode && (typeof a.postalCode === 'string' || typeof a.postalCode === 'number') && zipIsIdentifying(String(a.postalCode), opts.restrictedZip3)) emit(J(jp, 'postalCode'), J(fp, 'postalCode'), a.postalCode, 'zip', 'B', 0.95, 'fhir-Address', { zip3: zip3Info(String(a.postalCode), opts.restrictedZip3) });
  };
  const telecom = (t, jp, fp) => {
    if (!isObj(t) || !t.value) return;
    const sys = str(t.system) || 'other';
    const [type, cat] = sys === 'email' ? ['email', 'F'] : sys === 'fax' ? ['fax', 'E'] : sys === 'url' ? ['url', 'N'] : sys === 'other' ? ['identifier', 'R'] : ['phone', 'D'];
    emit(J(jp, 'value'), J(fp, 'value'), t.value, type, cat, 0.95, `fhir-ContactPoint-${sys}`);
  };
  const identifier = (id, jp, fp, rt) => {
    if (!isObj(id) || id.value == null) return;
    const [type, cat, conf] = classifyIdentifier(id, rt);
    emit(J(jp, 'value'), J(fp, 'value'), id.value, type, cat, conf, 'fhir-Identifier');
  };
  const attachment = (a, jp, fp, conf) => {
    if (!isObj(a)) return;
    const k = a.url ? 'url' : a.data ? 'data' : a.title ? 'title' : null;
    if (!k) return;
    emit(J(jp, k), J(fp, k), k === 'data' ? '[attachment data]' : a[k], 'image', 'Q', conf, 'fhir-Attachment-image');
  };

  // conf scales confidence for resources that are not about a person (Device.contact and similar).
  function contactPoint(t, jp, fp, conf) {
    const before = out.length;
    telecom(t, jp, fp);
    if (conf != null) for (let i = before; i < out.length; i++) out[i].confidence = Math.min(out[i].confidence, conf);
  }
  function addr(a, jp, fp, conf) {
    const before = out.length;
    address(a, jp, fp);
    if (conf != null) for (let i = before; i < out.length; i++) out[i].confidence = Math.min(out[i].confidence, conf);
  }

  function person(r, jp, fp) {
    arr(r.name).forEach((n, i) => name(n, `${J(jp, 'name')}[${i}]`, `${fp}.name[${i}]`, 0.95));
    arr(r.telecom).forEach((t, i) => telecom(t, `${J(jp, 'telecom')}[${i}]`, `${fp}.telecom[${i}]`));
    arr(r.address).forEach((a, i) => address(a, `${J(jp, 'address')}[${i}]`, `${fp}.address[${i}]`));
    // R4 Person.photo is a single Attachment, Patient.photo and RelatedPerson.photo are lists: accept both.
    const photos = arr(r.photo), photoIsList = Array.isArray(r.photo);
    photos.forEach((p, i) => attachment(p, photoIsList ? `${J(jp, 'photo')}[${i}]` : J(jp, 'photo'), photoIsList ? `${fp}.photo[${i}]` : `${fp}.photo`, 0.9));
    arr(r.contact).forEach((c, i) => {
      if (!isObj(c)) return;
      const cj = `${J(jp, 'contact')}[${i}]`, cf = `${fp}.contact[${i}]`;
      if (c.name) name(c.name, J(cj, 'name'), `${cf}.name`, 0.95);
      arr(c.telecom).forEach((t, k) => telecom(t, `${cj}.telecom[${k}]`, `${cf}.telecom[${k}]`));
      if (c.address) address(c.address, J(cj, 'address'), `${cf}.address`);
    });
    arr(r.extension).forEach((e, i) => {
      if (!isObj(e)) return;
      const ej = `${J(jp, 'extension')}[${i}]`, ef = `${fp}.extension[${i}]`;
      if (/patient-mothersMaidenName$/.test(str(e.url)) && typeof e.valueString === 'string') emit(`${ej}.valueString`, `${ef}.valueString`, e.valueString, 'name', 'A', 0.9, 'fhir-mothersMaidenName');
      if (/patient-birthPlace$/.test(str(e.url)) && e.valueAddress) address(e.valueAddress, `${ej}.valueAddress`, `${ef}.valueAddress`);
    });
    if (typeof r.id === 'string') emit(J(jp, 'id'), `${fp}.id`, r.id, 'resource_id', 'R', 0.45, 'fhir-person-resource-id'); // logical ids are server codes; opt in with minConfidence
  }

  // Generic walk for dates, free text, identifiers and attachments.
  function walk(node, jp, fp, rt, key) {
    if (node == null) return;
    if (Array.isArray(node)) { node.forEach((x, i) => walk(x, `${jp}[${i}]`, `${fp}[${i}]`, rt, key)); return; }
    if (typeof node === 'object') {
      if (key === 'identifier') { identifier(node, jp, fp, rt); return; }
      if (typeof node.resourceType === 'string' && key !== null) { visit(node, jp); return; }
      // ContactPoint and Address outside the person resources (Device.contact, valueContactPoint, nested telecom/address).
      if (key === 'telecom' || key === 'valueContactPoint' || (key === 'contact' && rt === 'Device' && 'value' in node)) { contactPoint(node, jp, fp, 0.7); return; }
      if (key === 'valueAddress' || (key === 'address' && !(typeof node.url === 'string'))) { addr(node, jp, fp, 0.7); return; }
      if (key === 'text' && typeof node.div === 'string') { textScan(J(jp, 'div'), `${fp}.div`, node.div); return; }
      if (key === 'note' && typeof node.text === 'string') { textScan(J(jp, 'text'), `${fp}.text`, node.text); return; }
      if (/^image\//i.test(str(node.contentType)) && (key === 'attachment' || key === 'content' || key === 'valueAttachment')) { attachment(node, jp, fp, 0.7); return; }
      for (const k of Object.keys(node)) {
        if (k === 'meta' || k === 'resourceType' || k === 'reference' || k === 'system' || k === 'url' || k === 'coding') continue;
        if (PERSON.has(rt) && fp === rt && PERSON_KEYS.has(k)) continue;
        walk(node[k], J(jp, k), `${fp}.${k}`, rt, k);
      }
      return;
    }
    if (typeof node !== 'string' || typeof key !== 'string') return;
    if (CLINICAL_DATE_KEYS.has(key) || OTHER_DATE_KEY.test(key || '')) {
      const extra = dateExtra(node, key === 'birthDate');
      if (extra) emit(jp, fp, node, 'date', 'C', CLINICAL_DATE_KEYS.has(key) ? 0.95 : 0.85, `fhir-date-${key}`, extra);
      return;
    }
    if (FREE_TEXT_KEYS.has(key)) textScan(jp, fp, node);
    else if (key === 'subscriberId') emit(jp, fp, node, 'health_plan_id', 'I', 0.95, 'fhir-Coverage-subscriberId');
    else if (rt === 'Device' && /^(?:serialNumber|deviceIdentifier|carrierHRF|carrierAIDC|distinctIdentifier)$/.test(key)) emit(jp, fp, node, 'device_id', 'M', 0.9, `fhir-Device-${key}`);
  }

  function visit(r, jp) {
    if (!isObj(r)) return;
    const rt = typeof r.resourceType === 'string' ? r.resourceType : undefined;
    if (rt === 'Bundle') { arr(r.entry).forEach((e, i) => isObj(e) && isObj(e.resource) && visit(e.resource, J(jp, `entry[${i}].resource`).replace(/^\./, ''))); return; }
    if (rt && SKIP.has(rt)) return;
    if (PERSON.has(rt)) person(r, jp, rt);
    walk(r, jp, rt, rt, null);
  }

  visit(root, '');
  return out;
}
