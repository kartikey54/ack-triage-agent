import H from './hl7.js';
/* HL7 v2 to FHIR R4 mapping engine: the single source of truth for the Inspector's FHIR tab, the mapping
   explorer and the generated segment-to-resource pages. Pure functions, no network, no storage.
   Follows the HL7 Version 2 to FHIR Implementation Guide (segment, data type and vocabulary maps) where it gives a
   mapping. Where it gives none, the choice is ours and is flagged. Every element it writes carries its source field
   and the transformation applied (links); every populated field it does not map is reported (flags).
   map(raw) -> { bundle, links: [{e, path, si, f, r, c, s, label, how}], flags: [{si, f, label, kind, text}], msg }
     e: entry index in bundle.entry; path: element path inside that resource (name[0].family)
     kind: ig (IG gives no target / uses an extension), own (our choice where the IG gives none), ambiguous, dropped, unmapped
   Browser: window.HL7FHIR. Node: require('./fhir.js'). */
  

  // ---------- vocabulary (IG concept maps; codes outside them are flagged) ----------
  const V2 = t => 'http://terminology.hl7.org/CodeSystem/v2-' + t;
  const V3 = n => 'http://terminology.hl7.org/CodeSystem/v3-' + n;
  const SYS = { LN: 'http://loinc.org', SCT: 'http://snomed.info/sct', NCIT: 'http://ncicb.nci.nih.gov/xml/owl/EVS/Thesaurus.owl', I10: 'http://hl7.org/fhir/sid/icd-10', I10C: 'http://hl7.org/fhir/sid/icd-10-cm', ICD10CM: 'http://hl7.org/fhir/sid/icd-10-cm', I9C: 'http://hl7.org/fhir/sid/icd-9-cm', CVX: 'http://hl7.org/fhir/sid/cvx', MVX: 'http://hl7.org/fhir/sid/mvx', RXNORM: 'http://www.nlm.nih.gov/research/umls/rxnorm', NDC: 'http://hl7.org/fhir/sid/ndc', UCUM: 'http://unitsofmeasure.org', CPT: 'http://www.ama-assn.org/go/cpt', C4: 'http://www.ama-assn.org/go/cpt', CDCREC: 'urn:oid:2.16.840.1.113883.6.238', HL70005: 'urn:oid:2.16.840.1.113883.6.238' };
  const GENDER = { F: 'female', M: 'male', O: 'other', U: 'unknown', A: 'other', N: 'other' };
  const NAME_USE = { D: 'usual', L: 'official', M: 'maiden', N: 'nickname', R: 'official', MSK: 'anonymous', NAV: 'temp', TEMP: 'temp', BAD: 'old' };
  const MARITAL = { A: [V3('MaritalStatus'), 'L'], D: [V3('MaritalStatus'), 'D'], M: [V3('MaritalStatus'), 'M'], S: [V3('MaritalStatus'), 'S'], W: [V3('MaritalStatus'), 'W'], C: [V3('MaritalStatus'), 'C'], G: [V3('MaritalStatus'), 'T'], P: [V3('MaritalStatus'), 'T'], R: [V3('MaritalStatus'), 'T'], E: [V3('MaritalStatus'), 'L'], N: [V3('MaritalStatus'), 'A'], I: [V3('MaritalStatus'), 'I'], B: [V3('MaritalStatus'), 'U'], U: [V3('NullFlavor'), 'UNK'], O: [V3('NullFlavor'), 'OTH'], T: [V3('NullFlavor'), 'NAVU'] };
  const CLASS = { E: ['EMER', 'emergency'], I: ['IMP', 'inpatient encounter'], O: ['AMB', 'ambulatory'], P: ['PRENC', 'pre-admission'] };
  const RELATION = { SEL: 'ONESELF', SPO: 'SPS', DOM: 'SIGOTHR', CHD: 'CHILD', GCH: 'GRNDCHILD', NCH: 'NCHILD', SCH: 'STPCHLD', FCH: 'CHLDFOST', PAR: 'PRN', MTH: 'MTH', FTH: 'FTH', GRP: 'GRPRN', EXF: 'EXT', SIB: 'SIB', BRO: 'BRO', SIS: 'SIS', FND: 'FRND' };
  const RELATION_V2 = { DEP: '0063', WRD: '0063', CGV: '0063', GRD: '0063', OAD: '0063', EME: '0063', ASC: '0063', OWN: '0063', TRA: '0063', MGR: '0063', NON: '0063', EMR: ['0131', 'E'], EMC: ['0131', 'C'], UNK: ['0131', 'U'], OTH: ['0131', 'O'] };
  const TEL_USE = { PRN: 'home', WPN: 'work', PRS: 'mobile' };
  const TEL_EQUIP = { PH: 'phone', FX: 'fax', MD: 'other', CP: 'phone', SAT: 'other', BP: 'pager', Internet: 'email', 'X.400': 'email', TDD: 'other', TTY: 'other' };
  const ADDR_USE = { BA: 'old', BI: 'billing', C: 'temp', B: 'work', H: 'home', O: 'work' };
  const ADDR_TYPE = { M: 'postal', SH: 'postal' };
  const OBS_STATUS = { A: 'amended', C: 'corrected', D: 'entered-in-error', F: 'final', P: 'preliminary', W: 'entered-in-error', X: 'cancelled' };
  const OBS_STATUS_OWN = { I: 'registered', O: 'registered', R: 'preliminary', S: 'preliminary', U: 'final', V: 'final', B: 'amended', N: 'unknown' };
  const DR_STATUS = { O: 'registered', I: 'registered', S: 'registered', P: 'preliminary', C: 'corrected', R: 'partial', F: 'final', X: 'cancelled' };
  const ORDER_STATUS = { CA: 'revoked', CM: 'completed', DC: 'revoked', ER: 'entered-in-error', HD: 'on-hold', IP: 'active', RP: 'revoked', SC: 'active' };
  const ORDER_CONTROL = { AF: 'active', CA: 'active', CR: 'revoked', DC: 'revoked', DF: 'revoked', DR: 'revoked', FU: 'completed', HD: 'active', HR: 'on-hold', NW: 'active', OC: 'revoked', OD: 'revoked', OH: 'on-hold', OK: 'active', PR: 'active', PY: 'active', RL: 'active', RO: 'active', RQ: 'active' };
  const MED_STATUS = { 'revoked': 'cancelled', 'active': 'active', 'completed': 'completed', 'on-hold': 'on-hold', 'entered-in-error': 'entered-in-error' };
  const ALLERGY_CAT = { DA: 'medication', FA: 'food', EA: 'environment', AA: 'biologic', PA: 'environment', LA: 'environment' };
  const ALLERGY_CRIT = { SV: 'high', MI: 'low' };
  const IMM_STATUS = { CP: 'completed', RE: 'not-done', NA: 'not-done', PA: 'completed' };
  const APPT_STATUS = { pending: 'pending', waitlist: 'waitlist', booked: 'booked', started: 'checked-in', complete: 'fulfilled', cancelled: 'cancelled', deleted: 'entered-in-error', noshow: 'noshow' };
  const PRIORITY = { S: 'stat', A: 'asap', R: 'routine' };
  const INTERP = 'L H LL HH N A AA < > POS NEG S R I B D U W IND E EX HX LX DET ND NR RR'.split(' ');
  const DIAG_ROLE = { A: 'AD' };
  const LAB_SECTIONS = 'BG BLB CH CP HM IMM LAB MB MCB MYC OSL PAR SP SR TX URN VR VUS'.split(' ');
  const EVENT_STATUS = { A03: 'finished', A11: 'cancelled', A13: 'in-progress' };
  const D0063 = { SEL: 'self', SPO: 'spouse', DOM: 'life partner', CHD: 'child', NCH: 'natural child', SCH: 'stepchild', FCH: 'foster child', MTH: 'mother', FTH: 'father', PAR: 'parent' };
  const DAR = { url: 'http://hl7.org/fhir/StructureDefinition/data-absent-reason', valueCode: 'unknown' };

  // ---------- small helpers ----------
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function uuid(seed) { const h = [hash(seed), hash(seed + '1'), hash(seed + '2'), hash(seed + '3')].map(x => x.toString(16).padStart(8, '0')).join(''); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-a' + h.slice(17, 20) + '-' + h.slice(20, 32); }
  const TS_RE = /^(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\.\d{1,4})?([+-]\d{4})?$/;
  function b64(s) { try { return typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, 'utf8').toString('base64'); } catch (_) { return ''; } }
  function clean(o) { Object.keys(o).forEach(k => { const v = o[k]; if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length) || (v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)) delete o[k]; }); return o; }

  function map(raw) {
    const msg = H.parse(raw);
    if (msg.error === 'empty') return null;
    const info = H.messageInfo(msg);
    const entries = [], links = [], flags = [], used = new Set(), flagged = new Set();
    const segs = msg.segments;
    // raw accessors
    const repsOf = (seg, f) => (seg && seg.fields[f] ? seg.fields[f].reps : []);
    const cv = (seg, f, r, c, s) => { const rep = repsOf(seg, f)[r || 0]; const x = rep && rep[(c || 1) - 1]; return x ? H.unescape(x[(s || 1) - 1] || '', msg.enc) : ''; };
    const fv = (seg, f) => (seg && seg.fields[f] ? H.unescape(seg.fields[f].raw, msg.enc) : '');
    const label = (seg, f, c, s, r) => seg.id + '-' + f + (c ? '.' + c : '') + (s ? '.' + s : '') + (r ? ' (repeat ' + (r + 1) + ')' : '');
    const S = (seg, f, r, c, s) => ({ seg, f, r: r || 0, c, s });
    // record provenance for element `path` of entry e
    function L(e, path, src, how) {
      if (e == null || !src) return;
      const si = segs.indexOf(src.seg);
      used.add(si + ':' + src.f);
      links.push({ e, path, si, f: src.f, r: src.r || 0, c: src.c || 0, s: src.s || 0, label: label(src.seg, src.f, src.c, src.s, src.r), how });
    }
    function flag(seg, f, kind, text) {
      const si = segs.indexOf(seg); const key = si + ':' + (f || 0) + ':' + text;
      if (flagged.has(key)) return; flagged.add(key);
      flags.push({ si, f: f || 0, label: f ? seg.id + '-' + f : seg.id, kind, text });
    }
    const add = (res, seed) => { const id = uuid(seed + '|' + entries.length + '|' + JSON.stringify(res).slice(0, 160)); res.id = id; entries.push({ fullUrl: 'urn:uuid:' + id, resource: res }); return entries.length - 1; };
    const refOf = e => ({ reference: entries[e].fullUrl });

    // ---------- data type converters: return { v, l: [[relPath, c, s, how]] } ----------
    function ts(seg, f, r, c, kind) {
      const v = c ? cv(seg, f, r, c) : cv(seg, f, r, 1);
      if (!v) return null;
      const m = TS_RE.exec(v);
      const lab = label(seg, f, c);
      if (!m || (m[2] && (+m[2] < 1 || +m[2] > 12)) || (m[3] && (+m[3] < 1 || +m[3] > 31))) { flag(seg, f, 'dropped', lab + ' "' + v + '" is not a valid HL7 timestamp (YYYYMMDDHHMMSS+ZZZZ), so it was left out.'); return null; }
      let d = m[1] + (m[2] ? '-' + m[2] : '') + (m[3] ? '-' + m[3] : '');
      if (kind === 'date' || !m[4]) {
        if (kind === 'instant') { flag(seg, f, 'dropped', lab + ' has no time; a FHIR instant needs date, time and time zone, so it was left out.'); return null; }
        return { v: d, how: m[4] ? 'date part of the timestamp kept (FHIR date has no time)' : 'reformatted ' + v + ' as ' + d };
      }
      if (!m[8]) {
        if (kind === 'instant') { flag(seg, f, 'dropped', lab + ' has a time but no time zone offset; a FHIR instant requires one, so it was left out. Agree the sender\'s zone and add it.'); return null; }
        flag(seg, f, 'ambiguous', lab + ' has a time but no time zone offset. FHIR requires a zone whenever a time is given, so only the date was kept.');
        return { v: d, how: 'time dropped: no time zone in the source' };
      }
      if (kind === 'instant' && !m[6]) { /* pad below and say so */ }
      const sec = m[6] || '00', padded = !m[5] || !m[6];
      d += 'T' + m[4] + ':' + (m[5] || '00') + ':' + sec + (m[7] || '') + m[8].slice(0, 3) + ':' + m[8].slice(3);
      return { v: d, how: 'reformatted ' + v + ' as ISO 8601' + (padded ? ' (missing minutes or seconds set to 00)' : '') };
    }
    function sysOf(seg, f, name, lab) {
      if (!name) return undefined;
      const u = name.toUpperCase();
      if (SYS[u]) {
        if (u === 'I10') flag(seg, f, 'ambiguous', lab + ' names coding system I10, which is ICD-10. Many senders use I10 for ICD-10-CM; confirm which before relying on the system URI.');
        return SYS[u];
      }
      const t = /^HL7(\d{4})$/.exec(u); if (t) return V2(t[1]);
      if (u === 'SNM') { flag(seg, f, 'ambiguous', lab + ' names SNM, the legacy SNOMED International system in table 0396, not SNOMED CT (SCT). The code is kept without a system; confirm with the sender whether it is really SNOMED CT.'); return undefined; }
      if (u === 'L' || /^99/.test(u)) { flag(seg, f, 'own', lab + ' names a local coding system ("' + name + '", table 0396 L or 99zzz). Local codes have no shared FHIR URI, so the code is kept without a system; agree a URI with the sender.'); return undefined; }
      flag(seg, f, 'own', lab + ' names coding system "' + name + '", which has no agreed FHIR URI. The code is kept without a system; agree a URI with the sender.');
      return undefined;
    }
    // CWE/CE -> CodeableConcept (IG CWE[CodeableConcept]); table: v2 table number when component 3 is empty
    function cc(seg, f, r, table, base) {
      const code = cv(seg, f, r, 1), text = cv(seg, f, r, 2), sys = cv(seg, f, r, 3);
      const alt = cv(seg, f, r, 4), altText = cv(seg, f, r, 5), altSys = cv(seg, f, r, 6), orig = cv(seg, f, r, 9);
      if (!code && !text && !orig) return null;
      const l = [], coding = [];
      if (code) {
        const system = sys ? sysOf(seg, f, sys, label(seg, f, 3)) : table ? V2(table) : undefined;
        const i = coding.length; coding.push(clean({ system, code, display: text || undefined }));
        l.push(['coding[' + i + '].code', 1, 0, 'copied']);
        if (text) l.push(['coding[' + i + '].display', 2, 0, 'copied']);
        if (system) l.push(['coding[' + i + '].system', sys ? 3 : 0, 0, sys ? 'coding system ' + sys + ' looked up as ' + system : 'v2 table ' + table + ' (component 3 empty)']);
      }
      if (alt) {
        const system = altSys ? sysOf(seg, f, altSys, label(seg, f, 6)) : undefined;
        const i = coding.length; coding.push(clean({ system, code: alt, display: altText || undefined }));
        l.push(['coding[' + i + '].code', 4, 0, 'alternate code copied']);
        if (system) l.push(['coding[' + i + '].system', 6, 0, 'coding system ' + altSys + ' looked up as ' + system]);
      }
      const v = clean({ coding, text: orig || (!code && text) || undefined });
      if (v.text) l.push(['text', orig ? 9 : 2, 0, 'copied']);
      return { v, l };
    }
    function put(e, path, piece, seg, f, r) { if (!piece) return; for (const [p, c, s, how] of piece.l) L(e, path + (p ? (p[0] === '[' ? '' : '.') + p : ''), S(seg, f, r, c, s), how); }
    function oidOf(seg, f, r, c) { // HD inside a field component: subcomponents 1 namespace, 2 universal id, 3 type
      const ns = cv(seg, f, r, c, 1), uid = cv(seg, f, r, c, 2), typ = cv(seg, f, r, c, 3);
      return { ns, sys: uid && /^(ISO)$/i.test(typ) ? 'urn:oid:' + uid : uid && /^UUID$/i.test(typ) ? 'urn:uuid:' + uid : uid && /^(URI|URL)$/i.test(typ) ? uid : '' };
    }
    function cx(seg, f, r, extraType) {
      const value = cv(seg, f, r, 1); if (!value) return null;
      const l = [['value', 1, 0, 'copied']];
      const v = { value };
      const typ = cv(seg, f, r, 5) || extraType;
      if (typ) { v.type = { coding: [{ system: V2('0203'), code: typ }] }; l.push(['type.coding[0].code', cv(seg, f, r, 5) ? 5 : 0, 0, cv(seg, f, r, 5) ? 'identifier type, v2 table 0203' : 'identifier type ' + typ + ' assigned by the field\'s meaning']); }
      const hd = oidOf(seg, f, r, 4);
      if (hd.sys) { v.system = hd.sys; l.push(['system', 4, 2, 'assigning authority universal ID used as the system URI']); }
      else if (hd.ns) { v.assigner = { display: hd.ns }; l.push(['assigner.display', 4, 1, 'assigning authority namespace kept as the assigner']); flag(seg, f, 'own', label(seg, f, 4) + ' gives the assigning authority "' + hd.ns + '" as a namespace only, so there is no identifier system URI. The IG then uses Identifier.assigner; agree a system URI with the sender.'); }
      return { v: clean(v), l };
    }
    function xpn(seg, f, r) {
      const fam = cv(seg, f, r, 1), g1 = cv(seg, f, r, 2), g2 = cv(seg, f, r, 3), suf = cv(seg, f, r, 4), pre = cv(seg, f, r, 5), deg = cv(seg, f, r, 6), typ = cv(seg, f, r, 7);
      if (!fam && !g1) return null;
      const v = {}, l = [];
      if (typ) { if (NAME_USE[typ]) { v.use = NAME_USE[typ]; l.push(['use', 7, 0, 'name type ' + typ + ' mapped to ' + v.use + ' (IG NameType map)']); } else flag(seg, f, 'ambiguous', label(seg, f, 7) + ' name type "' + typ + '" has no HumanName.use in the IG concept map, so use was left empty.'); }
      if (fam) { v.family = fam; l.push(['family', 1, 1, 'copied']); }
      const giv = [g1, g2].filter(Boolean); if (giv.length) { v.given = giv; if (g1) l.push(['given[0]', 2, 0, 'copied']); if (g2) l.push(['given[' + (g1 ? 1 : 0) + ']', 3, 0, 'second and further given names copied']); }
      if (pre) { v.prefix = [pre]; l.push(['prefix[0]', 5, 0, 'copied']); }
      const sx = [suf, deg].filter(Boolean); if (sx.length) { v.suffix = sx; if (suf) l.push(['suffix[0]', 4, 0, 'copied']); if (deg) l.push(['suffix[' + (suf ? 1 : 0) + ']', 6, 0, 'degree kept as a suffix (IG XPN.6)']); }
      return { v, l };
    }
    function xad(seg, f, r) {
      const v = {}, l = [];
      const l1 = cv(seg, f, r, 1, 1), l2 = cv(seg, f, r, 2);
      const line = [l1, l2].filter(Boolean); if (line.length) { v.line = line; if (l1) l.push(['line[0]', 1, 1, 'street address copied']); if (l2) l.push(['line[' + (l1 ? 1 : 0) + ']', 2, 0, 'other designation copied']); }
      [['city', 3], ['state', 4], ['postalCode', 5], ['country', 6], ['district', 9]].forEach(([k, c]) => { const x = cv(seg, f, r, c); if (x) { v[k] = x; l.push([k, c, 0, 'copied']); } });
      const typ = cv(seg, f, r, 7);
      if (typ) { if (ADDR_USE[typ]) { v.use = ADDR_USE[typ]; l.push(['use', 7, 0, 'address type ' + typ + ' mapped to use ' + v.use]); } else if (ADDR_TYPE[typ]) { v.type = ADDR_TYPE[typ]; l.push(['type', 7, 0, 'address type ' + typ + ' mapped to type ' + v.type]); } else flag(seg, f, 'ambiguous', label(seg, f, 7) + ' address type "' + typ + '" has no Address.use or type in the IG concept maps.'); }
      return Object.keys(v).length ? { v, l } : null;
    }
    function xtn(seg, f, r, defUse) {
      const use = cv(seg, f, r, 2), eq = cv(seg, f, r, 3), email = cv(seg, f, r, 4), cc_ = cv(seg, f, r, 5), area = cv(seg, f, r, 6), local = cv(seg, f, r, 7), ext = cv(seg, f, r, 8), num = cv(seg, f, r, 1), unf = cv(seg, f, r, 12);
      const v = {}, l = [];
      const isMail = eq === 'Internet' || eq === 'X.400' || (!eq && email && !num && !local);
      if (isMail) { if (!email) return null; v.system = 'email'; v.value = email; l.push(['value', 4, 0, 'communication address copied']); l.push(['system', eq ? 3 : 4, 0, eq ? 'equipment type ' + eq + ' mapped to email' : 'email assumed because only XTN.4 is valued (IG)']); }
      else {
        if (local) { v.value = (cc_ ? '+' + cc_ + ' ' : '') + (area ? area + ' ' : '') + local + (ext ? ' X' + ext : ''); l.push(['value', 7, 0, 'built from ' + [cc_ && 'country', area && 'area', 'local number', ext && 'extension'].filter(Boolean).join(', ') + ' (IG XTN map)']); }
        else if (unf) { v.value = unf; l.push(['value', 12, 0, 'unformatted number copied']); }
        else if (num) { v.value = num; l.push(['value', 1, 0, 'copied']); }
        else return null;
        if (eq && TEL_EQUIP[eq]) { v.system = TEL_EQUIP[eq]; l.push(['system', 3, 0, 'equipment type ' + eq + ' mapped to ' + v.system]); }
        else { v.system = 'phone'; l.push(['system', 0, 0, 'phone assumed: no equipment type in XTN.3']); if (eq) flag(seg, f, 'ambiguous', label(seg, f, 3) + ' equipment type "' + eq + '" is not in the IG map; phone assumed.'); }
      }
      if (eq === 'CP') { v.use = 'mobile'; l.push(['use', 3, 0, 'equipment type CP means a mobile phone']); }
      else if (use && TEL_USE[use]) { v.use = TEL_USE[use]; l.push(['use', 2, 0, 'use code ' + use + ' mapped to ' + v.use]); }
      else if (use) flag(seg, f, 'ambiguous', label(seg, f, 2) + ' use code "' + use + '" has no ContactPoint.use in the IG map, so use was left empty.');
      else if (defUse) { v.use = defUse; l.push(['use', 0, 0, defUse + ' assigned because ' + seg.id + '-' + f + ' is the ' + defUse + ' number field (IG)']); }
      return { v, l };
    }
    // XCN -> Practitioner resource (IG XCN[Practitioner]); one resource per distinct person in the message
    const pracs = {};
    function practitioner(seg, f, r) {
      const id = cv(seg, f, r, 1), fam = cv(seg, f, r, 2, 1), giv = cv(seg, f, r, 3), mid = cv(seg, f, r, 4), suf = cv(seg, f, r, 5), pre = cv(seg, f, r, 6);
      if (!id && !fam) return null;
      const key = id + '|' + fam + '|' + giv;
      let e = pracs[key];
      if (e == null) {
        const p = { resourceType: 'Practitioner' };
        if (id) { const hd = oidOf(seg, f, r, 9); p.identifier = [clean({ system: hd.sys || undefined, value: id, assigner: !hd.sys && hd.ns ? { display: hd.ns } : undefined })]; }
        if (fam || giv) p.name = [clean({ family: fam || undefined, given: [giv, mid].filter(Boolean), prefix: pre ? [pre] : undefined, suffix: suf ? [suf] : undefined })];
        e = pracs[key] = add(p, 'prac' + key);
      }
      const how = 'person fields of the XCN (IG XCN[Practitioner])';
      if (id) L(e, 'identifier[0].value', S(seg, f, r, 1), 'copied; ' + how);
      if (fam) L(e, 'name[0].family', S(seg, f, r, 2), 'copied');
      if (giv) L(e, 'name[0].given[0]', S(seg, f, r, 3), 'copied');
      if (mid) L(e, 'name[0].given[' + (giv ? 1 : 0) + ']', S(seg, f, r, 4), 'copied');
      if (pre) L(e, 'name[0].prefix[0]', S(seg, f, r, 6), 'copied');
      if (suf) L(e, 'name[0].suffix[0]', S(seg, f, r, 5), 'copied');
      return e;
    }
    const orgs = {};
    let senderE = null;
    function organization(seg, f, r, name, ident, how, srcName, srcId) {
      if (!name && !ident) return null;
      const key = (ident && ident.value) + '|' + name;
      let e = orgs[key];
      if (e == null) e = orgs[key] = add(clean({ resourceType: 'Organization', identifier: ident ? [ident] : undefined, name: name || undefined }), 'org' + key);
      if (name && srcName) L(e, 'name', srcName, how);
      if (ident && srcId) L(e, 'identifier[0].value', srcId, how);
      return e;
    }

    // ---------- message context ----------
    const msh = segs.find(s => s.id === 'MSH');
    let mhE = null, patE = null, encE = null;
    const patRef = () => (patE != null ? refOf(patE) : undefined);
    const encRef = () => (encE != null ? refOf(encE) : undefined);
    if (msh) mhE = add({ resourceType: 'MessageHeader' }, 'mh');

    // PID -> Patient
    const pid = segs.find(s => s.id === 'PID');
    if (pid) {
      const p = { resourceType: 'Patient' };
      patE = add(p, 'pat');
      const id = [];
      [2, 3, 4].forEach(f => repsOf(pid, f).forEach((_, r) => { const x = cx(pid, f, r); if (x) { put(patE, 'identifier[' + id.length + ']', x, pid, f, r); id.push(x.v); if (f !== 3) flag(pid, f, 'own', 'PID-' + f + ' is kept only for backward compatibility; its identifier was added to Patient.identifier (IG).'); } }));
      const ssn = fv(pid, 19);
      if (ssn) { L(patE, 'identifier[' + id.length + '].value', S(pid, 19), 'copied; identifier type SS and system http://hl7.org/fhir/sid/us-ssn assigned (IG)'); id.push({ type: { coding: [{ system: V2('0203'), code: 'SS' }] }, system: 'http://hl7.org/fhir/sid/us-ssn', value: ssn }); }
      if (id.length) p.identifier = id;
      const names = []; [5, 9].forEach(f => repsOf(pid, f).forEach((_, r) => { const n = xpn(pid, f, r); if (n) { put(patE, 'name[' + names.length + ']', n, pid, f, r); names.push(n.v); } }));
      if (names.length) p.name = names;
      const sex = fv(pid, 8);
      if (sex) { if (GENDER[sex]) { p.gender = GENDER[sex]; L(patE, 'gender', S(pid, 8), 'code ' + sex + ' mapped to ' + p.gender + ' (IG AdministrativeSex map' + (sex === 'A' || sex === 'N' ? '; A and N both become other' : '') + ')'); } else flag(pid, 8, 'dropped', 'PID-8 "' + sex + '" is not a table 0001 code, so gender was left out.'); }
      const bd = ts(pid, 7, 0, 1, 'date');
      if (bd) { p.birthDate = bd.v; L(patE, 'birthDate', S(pid, 7, 0, 1), bd.how); if (/^\d{9,}/.test(cv(pid, 7, 0, 1))) flag(pid, 7, 'ig', 'PID-7 carries a time of birth. The IG keeps it in the patient-birthTime extension on birthDate; this tool keeps the date only.'); }
      const addrs = []; repsOf(pid, 11).forEach((_, r) => { const a = xad(pid, 11, r); if (a) { put(patE, 'address[' + addrs.length + ']', a, pid, 11, r); addrs.push(a.v); } });
      if (addrs.length) p.address = addrs;
      const tels = []; [[13, 'home'], [14, 'work']].forEach(([f, u]) => repsOf(pid, f).forEach((_, r) => { const t = xtn(pid, f, r, u); if (t) { put(patE, 'telecom[' + tels.length + ']', t, pid, f, r); tels.push(t.v); } }));
      if (tels.length) p.telecom = tels;
      const lang = cc(pid, 15, 0, '0296'); if (lang) { p.communication = [{ language: lang.v }]; put(patE, 'communication[0].language', lang, pid, 15, 0); }
      const ms = cv(pid, 16, 0, 1);
      if (ms) { const m = MARITAL[ms]; if (m) { p.maritalStatus = { coding: [{ system: m[0], code: m[1] }] }; L(patE, 'maritalStatus.coding[0].code', S(pid, 16, 0, 1), 'v2 code ' + ms + ' translated to ' + m[1] + ' (IG MaritalStatus map; v2 and v3 codes differ, for example v2 A separated is v3 L)'); } else flag(pid, 16, 'dropped', 'PID-16 "' + ms + '" is not in the IG MaritalStatus map.'); }
      const mb = fv(pid, 24), bo = fv(pid, 25);
      if (bo && /^\d+$/.test(bo)) { p.multipleBirthInteger = +bo; L(patE, 'multipleBirthInteger', S(pid, 25), 'birth order copied as an integer'); }
      else if (mb === 'Y' || mb === 'N') { p.multipleBirthBoolean = mb === 'Y'; L(patE, 'multipleBirthBoolean', S(pid, 24), 'Y/N mapped to true/false'); }
      const dd = ts(pid, 29, 0, 1);
      if (dd) { p.deceasedDateTime = dd.v; L(patE, 'deceasedDateTime', S(pid, 29, 0, 1), dd.how); }
      else if (fv(pid, 30) === 'Y' || fv(pid, 30) === 'N') { p.deceasedBoolean = fv(pid, 30) === 'Y'; L(patE, 'deceasedBoolean', S(pid, 30), 'Y/N mapped to true/false (used only when PID-29 is empty)'); }
    }
    // PD1 adds to Patient
    const pd1 = segs.find(s => s.id === 'PD1');
    if (pd1 && patE != null) {
      const gp = [];
      repsOf(pd1, 3).forEach((_, r) => { const name = cv(pd1, 3, r, 1), idv = cv(pd1, 3, r, 10) || cv(pd1, 3, r, 3); const o = organization(pd1, 3, r, name, idv ? { value: idv } : null, 'primary facility (IG XON[Organization])', name ? S(pd1, 3, r, 1) : null, idv ? S(pd1, 3, r, cv(pd1, 3, r, 10) ? 10 : 3) : null); if (o != null) { L(patE, 'generalPractitioner[' + gp.length + ']', S(pd1, 3, r), 'reference to the primary facility Organization'); gp.push(refOf(o)); } });
      repsOf(pd1, 4).forEach((_, r) => { const pe = practitioner(pd1, 4, r); if (pe != null) { L(patE, 'generalPractitioner[' + gp.length + ']', S(pd1, 4, r), 'reference to the primary care Practitioner'); gp.push(refOf(pe)); } });
      if (gp.length) entries[patE].resource.generalPractitioner = gp;
    }
    // NK1 -> RelatedPerson
    segs.filter(s => s.id === 'NK1').forEach((nk, i) => {
      const rp = { resourceType: 'RelatedPerson', patient: patRef() };
      const e = add(rp, 'nk' + i);
      if (patE != null) L(e, 'patient', S(pid, 3), 'reference to the Patient from PID');
      const names = []; repsOf(nk, 2).forEach((_, r) => { const n = xpn(nk, 2, r); if (n) { put(e, 'name[' + names.length + ']', n, nk, 2, r); names.push(n.v); } });
      if (names.length) rp.name = names;
      const rel = [];
      const rc = cv(nk, 3, 0, 1);
      if (rc) { const c = relCoding(rc); const o = cc(nk, 3, 0, '0063'); if (c) { rel.push({ coding: [c].concat(o.v.coding || []), text: o.v.text }); L(e, 'relationship[0].coding[0].code', S(nk, 3, 0, 1), 'relationship ' + rc + ' translated to ' + c.code + ' (IG Relationship map)'); put(e, 'relationship[0]', { l: o.l.map(x => [x[0].replace(/^coding\[(\d+)\]/, (m, n) => 'coding[' + (+n + 1) + ']'), x[1], x[2], 'original v2 coding kept: ' + x[3]]) }, nk, 3, 0); } else { rel.push(o.v); put(e, 'relationship[0]', o, nk, 3, 0); } }
      const role = cv(nk, 7, 0, 1);
      if (role) { rel.push({ coding: [{ system: V2('0131'), code: role }] }); L(e, 'relationship[' + (rel.length - 1) + '].coding[0].code', S(nk, 7, 0, 1), 'contact role kept in v2 table 0131 (IG ContactRole map)'); }
      if (rel.length) rp.relationship = rel.map(clean);
      const tels = []; [[5, null], [6, 'work']].forEach(([f, u]) => repsOf(nk, f).forEach((_, r) => { const t = xtn(nk, f, r, u); if (t) { put(e, 'telecom[' + tels.length + ']', t, nk, f, r); tels.push(t.v); } }));
      if (tels.length) rp.telecom = tels;
      const addrs = []; repsOf(nk, 4).forEach((_, r) => { const a = xad(nk, 4, r); if (a) { put(e, 'address[' + addrs.length + ']', a, nk, 4, r); addrs.push(a.v); } });
      if (addrs.length) rp.address = addrs;
      const g = fv(nk, 15); if (GENDER[g]) { rp.gender = GENDER[g]; L(e, 'gender', S(nk, 15), 'code ' + g + ' mapped to ' + rp.gender); }
      const bd = ts(nk, 16, 0, 1, 'date'); if (bd) { rp.birthDate = bd.v; L(e, 'birthDate', S(nk, 16, 0, 1), bd.how); }
      const ps = ts(nk, 8, 0, 1), pe = ts(nk, 9, 0, 1);
      if (ps || pe) { rp.period = clean({ start: ps && ps.v, end: pe && pe.v }); if (ps) L(e, 'period.start', S(nk, 8), ps.how); if (pe) L(e, 'period.end', S(nk, 9), pe.how); }
      clean(rp);
    });
    function relCoding(code) {
      if (RELATION[code]) return { system: V3('RoleCode'), code: RELATION[code] };
      const x = RELATION_V2[code]; if (!x) return null;
      return Array.isArray(x) ? { system: V2(x[0]), code: x[1] } : { system: V2(x), code };
    }
    // PV1 (+PV2) -> Encounter
    const pv1 = segs.find(s => s.id === 'PV1');
    if (pv1 && (fv(pv1, 2) || fv(pv1, 19) || fv(pv1, 44))) {
      const pc = cv(pv1, 2, 0, 1);
      if (pc === 'N' && !fv(pv1, 19) && !fv(pv1, 44)) flag(pv1, 2, 'own', 'PV1-2 is N (not applicable) and there is no visit number or admit time, so no Encounter was created.');
      else {
        const en = { resourceType: 'Encounter' };
        encE = add(en, 'enc');
        const ev = info.event;
        if (fv(pv1, 45)) { en.status = 'finished'; L(encE, 'status', S(pv1, 45), 'discharge time present, so finished (IG)'); }
        else if (EVENT_STATUS[ev]) { en.status = EVENT_STATUS[ev]; L(encE, 'status', S(msh, 9, 0, 2), 'trigger event ' + ev + ' mapped to ' + en.status + ' (IG Event[EncounterStatus] map)'); }
        else {
          en.status = pc === 'P' ? 'planned' : pc === 'U' ? 'unknown' : 'in-progress';
          L(encE, 'status', S(pv1, 2, 0, 1), 'patient class ' + (pc || '(empty)') + ' gives ' + en.status + ' (IG PatientClass[EncounterStatus] map)');
          if (ev === 'A04' || ev === 'A05' || ev === 'A08') flag(pv1, 2, 'ambiguous', 'The IG also has a trigger-event map that gives ' + ({ A04: 'planned', A05: 'planned', A08: 'unknown' })[ev] + ' for ' + ev + '; this tool uses the PV1 patient-class map, which gives ' + en.status + '.');
        }
        if (CLASS[pc]) { en.class = { system: V3('ActCode'), code: CLASS[pc][0], display: CLASS[pc][1] }; L(encE, 'class.code', S(pv1, 2, 0, 1), 'patient class ' + pc + ' mapped to ' + CLASS[pc][0] + ' (IG PatientClass[EncounterClass] map)'); }
        else if (pc) { en.class = { system: V2('0004'), code: pc }; L(encE, 'class.code', S(pv1, 2, 0, 1), 'patient class ' + pc + ' kept in v2 table 0004 (the IG map has no v3 code for it)'); }
        else { en.class = { system: V3('ActCode'), code: 'AMB', display: 'ambulatory' }; flag(pv1, 2, 'own', 'PV1-2 (patient class) is empty, but Encounter.class is required; ambulatory was assumed.'); }
        const vn = cx(pv1, 19, 0, 'VN'); if (vn) { en.identifier = [vn.v]; put(encE, 'identifier[0]', vn, pv1, 19, 0); }
        if (patE != null) { en.subject = refOf(patE); L(encE, 'subject', S(pid, 3), 'reference to the Patient from PID'); }
        const at = cc(pv1, 4, 0, '0007'); if (at) { en.type = [at.v]; put(encE, 'type[0]', at, pv1, 4, 0); }
        const parts = [];
        [[7, 'ATND', 'attender'], [8, 'REF', 'referrer'], [9, 'CON', 'consultant'], [17, 'ADM', 'admitter']].forEach(([f, code, disp]) => repsOf(pv1, f).forEach((_, r) => { const pe = practitioner(pv1, f, r); if (pe != null) { L(encE, 'participant[' + parts.length + '].individual', S(pv1, f, r), 'reference to the Practitioner; type ' + code + ' (' + disp + ') assigned by the field (IG)'); parts.push({ type: [{ coding: [{ system: V3('ParticipationType'), code, display: disp }] }], individual: refOf(pe) }); } }));
        if (parts.length) en.participant = parts;
        const svc = cc(pv1, 10, 0, '0069'); if (svc) { en.serviceType = svc.v; put(encE, 'serviceType', svc, pv1, 10, 0); }
        const a = ts(pv1, 44, 0, 1), d = ts(pv1, 45, 0, 1);
        if (a || d) { en.period = clean({ start: a && a.v, end: d && d.v }); if (a) L(encE, 'period.start', S(pv1, 44, 0, 1), a.how); if (d) L(encE, 'period.end', S(pv1, 45, 0, 1), d.how); }
        const loc = location(pv1, 3, 0);
        if (loc != null) { en.location = [{ location: refOf(loc), status: pc === 'P' ? 'planned' : 'active' }]; L(encE, 'location[0].location', S(pv1, 3), 'reference to the Location built from the PL'); L(encE, 'location[0].status', S(pv1, 2, 0, 1), pc === 'P' ? 'planned, because the patient class is P (IG)' : 'active (IG)'); }
        const prior = location(pv1, 6, 0);
        if (prior != null) { en.location = (en.location || []).concat([{ location: refOf(prior), status: 'completed' }]); L(encE, 'location[' + (en.location.length - 1) + '].location', S(pv1, 6), 'prior location, status completed (IG)'); }
        const hosp = {};
        const src = cc(pv1, 14, 0, '0023'); if (src) { hosp.admitSource = src.v; put(encE, 'hospitalization.admitSource', src, pv1, 14, 0); }
        const dis = cc(pv1, 36, 0, '0112'); if (dis) { hosp.dischargeDisposition = dis.v; put(encE, 'hospitalization.dischargeDisposition', dis, pv1, 36, 0); }
        const pre = cx(pv1, 5, 0); if (pre) { hosp.preAdmissionIdentifier = pre.v; put(encE, 'hospitalization.preAdmissionIdentifier', pre, pv1, 5, 0); }
        if (Object.keys(hosp).length) en.hospitalization = hosp;
        const pv2 = segs.find(s => s.id === 'PV2');
        if (pv2) { const ar = cc(pv2, 3, 0); if (ar) { en.reasonCode = [ar.v]; put(encE, 'reasonCode[0]', ar, pv2, 3, 0); } }
      }
    }
    function location(seg, f, r) {
      const poc = cv(seg, f, r, 1), room = cv(seg, f, r, 2), bed = cv(seg, f, r, 3), fac = cv(seg, f, r, 4, 1);
      if (!poc && !room && !bed && !fac) return null;
      const name = [poc, room && 'room ' + room, bed && 'bed ' + bed].filter(Boolean).join(', ') || fac;
      const phys = bed ? ['bd', 'Bed'] : room ? ['ro', 'Room'] : poc ? ['wa', 'Ward'] : ['si', 'Site'];
      const e = add(clean({ resourceType: 'Location', name, description: fac && name !== fac ? 'at ' + fac : undefined, mode: 'instance', physicalType: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/location-physical-type', code: phys[0], display: phys[1] }] } }), 'loc' + f + name + fac);
      [[1, poc], [2, room], [3, bed]].forEach(([c, x]) => x && L(e, 'name', S(seg, f, r, c), 'location components joined into one name'));
      if (fac && name !== fac) L(e, 'description', S(seg, f, r, 4), 'facility kept in the description');
      L(e, 'physicalType.coding[0].code', S(seg, f, r, bed ? 3 : room ? 2 : poc ? 1 : 4), 'most specific level present (' + phys[1].toLowerCase() + ')');
      flag(seg, f, 'own', seg.id + '-' + f + ': the IG builds one Location per level (bed, room, point of care, facility) linked by partOf. This tool builds one Location for the most specific level and keeps the rest in its name and description.');
      return e;
    }
    // AL1 -> AllergyIntolerance
    segs.filter(s => s.id === 'AL1').forEach((al, i) => {
      const a = { resourceType: 'AllergyIntolerance', clinicalStatus: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical', code: 'active' }] } };
      const e = add(a, 'al' + i);
      L(e, 'clinicalStatus.coding[0].code', S(al, 1), 'active assigned (IG): AL1 has no status field');
      const t = cv(al, 2, 0, 1);
      if (t) { if (ALLERGY_CAT[t]) { a.category = [ALLERGY_CAT[t]]; L(e, 'category[0]', S(al, 2, 0, 1), 'allergen type ' + t + ' mapped to ' + ALLERGY_CAT[t] + ' (IG AllergenType map)'); } else flag(al, 2, 'ig', 'AL1-2 "' + t + '" (miscellaneous) has no AllergyIntolerance.category in the IG map.'); }
      const c = cc(al, 3, 0); if (c) { a.code = c.v; put(e, 'code', c, al, 3, 0); }
      if (patE != null) { a.patient = refOf(patE); L(e, 'patient', S(pid, 3), 'reference to the Patient from PID'); }
      const sv = cv(al, 4, 0, 1);
      if (sv) { if (ALLERGY_CRIT[sv]) { a.criticality = ALLERGY_CRIT[sv]; L(e, 'criticality', S(al, 4, 0, 1), 'severity ' + sv + ' mapped to criticality ' + a.criticality + ' (IG, when severity is used as criticality)'); flag(al, 4, 'ambiguous', 'AL1-4 is a reaction severity. The IG maps it to criticality only when the sender uses it that way; otherwise it belongs in reaction.severity.'); } else flag(al, 4, 'ig', 'AL1-4 "' + sv + '" has no criticality in the IG map (only SV and MI do); it was left out.'); }
      const rx = repsOf(al, 5).map((_, r) => cv(al, 5, r, 1)).filter(Boolean);
      if (rx.length) { a.reaction = [{ manifestation: rx.map(x => ({ text: x })) }]; rx.forEach((_, r) => L(e, 'reaction[0].manifestation[' + r + '].text', S(al, 5, r), 'reaction text copied (AL1-5 is a string, so no code)')); }
      const on = ts(al, 6, 0, 1); if (on) { a.onsetDateTime = on.v; L(e, 'onsetDateTime', S(al, 6, 0, 1), on.how + '; identification date used as onset (IG)'); }
    });
    // DG1 -> Condition (+ Encounter.diagnosis)
    segs.filter(s => s.id === 'DG1').forEach((dg, i) => {
      const c = { resourceType: 'Condition', category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/condition-category', code: 'encounter-diagnosis' }] }] };
      const e = add(c, 'dg' + i);
      L(e, 'category[0].coding[0].code', S(dg, 6), 'encounter-diagnosis assigned: DG1 diagnoses belong to the visit');
      const code = cc(dg, 3, 0); if (code) { c.code = code.v; put(e, 'code', code, dg, 3, 0); }
      const desc = fv(dg, 4); if (desc) { c.code = c.code || {}; if (!c.code.text) { c.code.text = desc; L(e, 'code.text', S(dg, 4), 'description copied'); } }
      if (patE != null) { c.subject = refOf(patE); L(e, 'subject', S(pid, 3), 'reference to the Patient from PID'); } else { c.subject = { display: 'patient not identified in message' }; flag(dg, 1, 'own', 'No PID in the message, but Condition.subject is required; a placeholder display was used.'); }
      if (encE != null) c.encounter = refOf(encE);
      const on = ts(dg, 5, 0, 1); if (on) { c.onsetDateTime = on.v; L(e, 'onsetDateTime', S(dg, 5, 0, 1), on.how + ' (IG maps the diagnosis date to onset)'); }
      const rec = ts(dg, 19, 0, 1); if (rec) { c.recordedDate = rec.v; L(e, 'recordedDate', S(dg, 19, 0, 1), rec.how); }
      repsOf(dg, 16).slice(0, 1).forEach((_, r) => { const pe = practitioner(dg, 16, r); if (pe != null) { c.asserter = refOf(pe); L(e, 'asserter', S(dg, 16, r), 'reference to the diagnosing Practitioner (first repetition; Condition.asserter holds one)'); } });
      if (encE != null) {
        const en = entries[encE].resource; const k = (en.diagnosis = en.diagnosis || []).length;
        const ty = cv(dg, 6, 0, 1), rank = fv(dg, 15);
        en.diagnosis.push(clean({ condition: refOf(e), use: DIAG_ROLE[ty] ? { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/diagnosis-role', code: DIAG_ROLE[ty] }] } : undefined, rank: /^\d+$/.test(rank) && +rank > 0 ? +rank : undefined }));
        L(encE, 'diagnosis[' + k + '].condition', S(dg, 1), 'reference to the Condition from this DG1');
        if (DIAG_ROLE[ty]) L(encE, 'diagnosis[' + k + '].use.coding[0].code', S(dg, 6, 0, 1), 'diagnosis type A mapped to AD (IG DiagnosisType map)');
        else if (ty) flag(dg, 6, 'ig', 'DG1-6 "' + ty + '" has no diagnosis-role code in the IG map (only A, admitting, does).');
        if (en.diagnosis[k].rank) L(encE, 'diagnosis[' + k + '].rank', S(dg, 15), 'priority copied as rank');
      }
    });
    // PR1 -> Procedure
    segs.filter(s => s.id === 'PR1').forEach((pr, i) => {
      const p = { resourceType: 'Procedure', status: 'completed' };
      const e = add(p, 'pr' + i);
      L(e, 'status', S(pr, 1), 'completed assumed');
      flag(pr, 1, 'ig', 'The IG says Procedure.status depends on the message context; PR1 has no status field. This tool assumes completed.');
      const code = cc(pr, 3, 0); if (code) { p.code = code.v; put(e, 'code', code, pr, 3, 0); }
      if (fv(pr, 4) && !(p.code && p.code.coding && p.code.coding[0].display)) { p.code = p.code || {}; p.code.text = fv(pr, 4); L(e, 'code.text', S(pr, 4), 'description copied'); }
      if (patE != null) { p.subject = refOf(patE); L(e, 'subject', S(pid, 3), 'reference to the Patient from PID'); } else p.subject = { display: 'patient not identified in message' };
      if (encE != null) p.encounter = refOf(encE);
      const at = ts(pr, 5, 0, 1); if (at) { p.performedDateTime = at.v; L(e, 'performedDateTime', S(pr, 5, 0, 1), at.how); }
      const cat = cc(pr, 6, 0, '0230'); if (cat) { p.category = cat.v; put(e, 'category', cat, pr, 6, 0); }
      const perf = [];
      [[8, '88189002', 'Anesthesiologist'], [11, '304292004', 'Surgeon'], [12, null, null]].forEach(([f, sct, disp]) => repsOf(pr, f).forEach((_, r) => { const pe = practitioner(pr, f, r); if (pe != null) { L(e, 'performer[' + perf.length + '].actor', S(pr, f, r), 'reference to the Practitioner' + (sct ? '; function SNOMED CT ' + sct + ' (' + disp + ') assigned (IG)' : '')); perf.push(clean({ function: sct ? { coding: [{ system: SYS.SCT, code: sct, display: disp }] } : undefined, actor: refOf(pe) })); } }));
      if (perf.length) p.performer = perf;
      const rc = cc(pr, 15, 0); if (rc) { p.reasonCode = [rc.v]; put(e, 'reasonCode[0]', rc, pr, 15, 0); }
      const pid19 = cv(pr, 19, 0, 1); if (pid19) { p.identifier = [{ value: pid19 }]; L(e, 'identifier[0].value', S(pr, 19, 0, 1), 'copied'); }
    });
    // GT1 -> Account (the IG publishes no GT1 map: every choice here is ours)
    const gt1s = segs.filter(s => s.id === 'GT1');
    if (gt1s.length) {
      const acc = { resourceType: 'Account', status: 'active' };
      const e = add(acc, 'acct');
      L(e, 'status', S(gt1s[0], 1), 'active assumed');
      flag(gt1s[0], 0, 'own', 'The v2-to-FHIR IG publishes no GT1 map. This tool follows common practice: an Account whose guarantor is the Patient (relationship SEL) or a RelatedPerson.');
      if (patE != null) { acc.subject = [refOf(patE)]; L(e, 'subject[0]', S(pid, 3), 'reference to the Patient from PID'); }
      if (pid && cv(pid, 18, 0, 1)) { const x = cx(pid, 18, 0); acc.identifier = [x.v]; put(e, 'identifier[0]', x, pid, 18, 0); }
      acc.guarantor = gt1s.map((g, gi) => {
        const rel = cv(g, 11, 0, 1);
        let party;
        if ((rel === 'SEL' || !rel) && patE != null) { party = refOf(patE); L(e, 'guarantor[' + gi + '].party', S(g, 11, 0, 1), rel ? 'relationship SEL: the guarantor is the Patient' : 'no relationship given: guarantor assumed to be the Patient'); if (!rel) flag(g, 11, 'own', 'GT1-11 is empty; the guarantor was assumed to be the patient.'); }
        else {
          const rp = { resourceType: 'RelatedPerson', patient: patRef() };
          const re = add(rp, 'gt' + gi);
          const n = xpn(g, 3, 0); if (n) { rp.name = [n.v]; put(re, 'name[0]', n, g, 3, 0); }
          const a = xad(g, 5, 0); if (a) { rp.address = [a.v]; put(re, 'address[0]', a, g, 5, 0); }
          const t = xtn(g, 6, 0, 'home'); if (t) { rp.telecom = [t.v]; put(re, 'telecom[0]', t, g, 6, 0); }
          const c = relCoding(rel); if (c) { rp.relationship = [{ coding: [c] }]; L(re, 'relationship[0].coding[0].code', S(g, 11, 0, 1), 'relationship ' + rel + ' translated with the IG Relationship map'); }
          const gn = cx(g, 2, 0); if (gn) { rp.identifier = [gn.v]; put(re, 'identifier[0]', gn, g, 2, 0); }
          clean(rp);
          party = refOf(re); L(e, 'guarantor[' + gi + '].party', S(g, 3), 'reference to the guarantor RelatedPerson');
        }
        const gd = clean({ party, onHold: fv(g, 22) === 'Y' ? true : fv(g, 22) === 'N' ? false : undefined });
        if (gd.onHold !== undefined) L(e, 'guarantor[' + gi + '].onHold', S(g, 22), 'billing hold Y/N mapped to true/false');
        const b = ts(g, 13, 0, 1, 'date'), en = ts(g, 14, 0, 1, 'date');
        if (b || en) { gd.period = clean({ start: b && b.v, end: en && en.v }); if (b) L(e, 'guarantor[' + gi + '].period.start', S(g, 13), b.how); if (en) L(e, 'guarantor[' + gi + '].period.end', S(g, 14), en.how); }
        if (fv(g, 15)) flag(g, 15, 'own', 'GT1-15 (priority) has no Account element; guarantors are listed in GT1 order instead.');
        if (fv(g, 2) && (rel === 'SEL' || !rel)) flag(g, 2, 'own', 'GT1-2 (guarantor number) has no Account element when the guarantor is the patient; it was left out.');
        return gd;
      });
    }
    // IN1 -> Coverage (+ payor Organization, subscriber)
    segs.filter(s => s.id === 'IN1').forEach((ins, i) => {
      const c = { resourceType: 'Coverage', status: 'active' };
      const e = add(c, 'in' + i);
      L(e, 'status', S(ins, 1), 'active assumed: IN1 has no coverage status');
      const plan = cv(ins, 2, 0, 1); if (plan) { c.identifier = [{ value: plan }]; L(e, 'identifier[0].value', S(ins, 2, 0, 1), 'plan ID used as an identifier (IG CWE[Identifier])'); }
      const ty = cc(ins, 15, 0, '0086'); if (ty) { c.type = ty.v; put(e, 'type', ty, ins, 15, 0); }
      const rel = cv(ins, 17, 0, 1);
      if (rel === 'SEL' || !fv(ins, 16)) { if (patE != null) { c.subscriber = refOf(patE); L(e, 'subscriber', S(ins, 17, 0, 1), rel === 'SEL' ? 'relationship SEL: the subscriber is the Patient (IG)' : 'reference to the Patient'); } }
      else {
        const rp = { resourceType: 'RelatedPerson', patient: patRef() }; const re = add(rp, 'ins' + i);
        const n = xpn(ins, 16, 0); if (n) { rp.name = [n.v]; put(re, 'name[0]', n, ins, 16, 0); }
        const b = ts(ins, 18, 0, 1, 'date'); if (b) { rp.birthDate = b.v; L(re, 'birthDate', S(ins, 18, 0, 1), b.how); }
        const a = xad(ins, 19, 0); if (a) { rp.address = [a.v]; put(re, 'address[0]', a, ins, 19, 0); }
        clean(rp);
        c.subscriber = refOf(re); L(e, 'subscriber', S(ins, 16), 'reference to the insured RelatedPerson (IG)');
      }
      if (rel) {
        // IN1-17 is the insured's relationship to the patient; Coverage.relationship is the patient's (beneficiary's)
        // relationship to the subscriber, so the direction is inverted: insured is the patient's parent -> patient is a child.
        const sr = { SEL: 'self', SPO: 'spouse', DOM: 'common', CHD: 'parent', NCH: 'parent', SCH: 'parent', FCH: 'parent', MTH: 'child', FTH: 'child', PAR: 'child' }[rel] || 'other';
        const rc = relCoding(rel);
        c.relationship = { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/subscriber-relationship', code: sr }].concat(rc ? [rc] : []) };
        L(e, 'relationship.coding[0].code', S(ins, 17, 0, 1), 'IN1-17 ' + rel + ' (the insured is the patient\'s ' + ((D0063[rel] || rel) + '').toLowerCase() + ') inverted to ' + sr + ' (the patient is the subscriber\'s ' + sr + '), because Coverage.relationship states the beneficiary\'s relationship to the subscriber; subscriber-relationship codes expected by the extensible R4 binding (our choice)');
        if (rc) { L(e, 'relationship.coding[1].code', S(ins, 17, 0, 1), 'relationship ' + rel + ' translated to ' + rc.code + ' (IG Relationship map), kept as a second coding'); flag(ins, 17, 'ambiguous', 'The IG translates IN1-17 with its v3 RoleCode map (ONESELF, SPS), but R4 binds Coverage.relationship (extensible) to the subscriber-relationship codes. This tool sends ' + sr + ' first, inverted to the beneficiary\'s point of view, and keeps the IG code as a second coding, which carries the v2 direction (the insured\'s relationship to the patient).'); }
      }
      if (patE != null) { c.beneficiary = refOf(patE); L(e, 'beneficiary', S(pid, 3), 'reference to the Patient from PID'); } else c.beneficiary = { display: 'patient not identified in message' };
      const sid = cv(ins, 49, 0, 1); if (sid) { c.subscriberId = sid; L(e, 'subscriberId', S(ins, 49, 0, 1), 'member ID copied'); flag(ins, 49, 'own', 'The IG keeps IN1-49 as an identifier in an extension; this tool uses Coverage.subscriberId, which R4 defines for the member ID.'); }
      const ps = ts(ins, 12, 0, 1, 'date'), pe = ts(ins, 13, 0, 1, 'date');
      if (ps || pe) { c.period = clean({ start: ps && ps.v, end: pe && pe.v }); if (ps) L(e, 'period.start', S(ins, 12), ps.how); if (pe) L(e, 'period.end', S(ins, 13), pe.how); }
      const pname = cv(ins, 4, 0, 1), pidv = cx(ins, 3, 0);
      const pe2 = organization(ins, 4, 0, pname, pidv && pidv.v, 'insurance company name (IG XON[Organization]); IN1-3 added as its identifier (our choice)', pname ? S(ins, 4, 0, 1) : null, pidv ? S(ins, 3, 0, 1) : null);
      if (pe2 != null) { c.payor = [refOf(pe2)]; L(e, 'payor[0]', S(ins, 4), 'reference to the insurance company Organization'); }
      else { c.payor = [{ display: 'payor not identified' }]; flag(ins, 3, 'own', 'No insurance company in IN1-3 or IN1-4, but Coverage.payor is required; a placeholder display was used.'); }
      const grp = fv(ins, 8);
      if (grp) { c.class = [clean({ type: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/coverage-class', code: 'group' }] }, value: grp, name: cv(ins, 9, 0, 1) || undefined })]; L(e, 'class[0].value', S(ins, 8), 'group number as a coverage class of type group (our choice: the IG does not map IN1-8)'); if (c.class[0].name) L(e, 'class[0].name', S(ins, 9, 0, 1), 'group name copied'); }
      c.order = i + 1; L(e, 'order', S(ins, 1), 'order of the IN1 segments taken as coverage order (an interface agreement, not a v2 rule)');
      if (fv(ins, 36)) flag(ins, 36, 'ig', 'IN1-36 (policy number) has no target in the IG Coverage map. Converters that need it usually add a second Coverage.identifier.');
    });

    // ---------- orders, results, documents, immunizations ----------
    const txa = segs.find(s => s.id === 'TXA');
    const isDoc = info.type === 'MDM' && txa;
    const docText = [];
    let group = null; // current ORC group: { orc, sr, obrE, drE, medE, immE, results }
    let lastE = null, lastSeg = null; // resource made from the previous segment, for NTE
    const drs = [];
    function srFor(orc, obr) {
      const sr = { resourceType: 'ServiceRequest' };
      const e = add(sr, 'sr' + segs.indexOf(obr || orc));
      const st = orc && fv(orc, 5), ctl = orc && fv(orc, 1);
      if (st && ORDER_STATUS[st]) { sr.status = ORDER_STATUS[st]; L(e, 'status', S(orc, 5), 'order status ' + st + ' mapped to ' + sr.status + ' (IG OrderStatus map)'); }
      else if (ctl && ORDER_CONTROL[ctl]) { sr.status = ORDER_CONTROL[ctl]; L(e, 'status', S(orc, 1), 'order control ' + ctl + ' mapped to ' + sr.status + ' (IG OrderControlCode map; used because ORC-5 is empty)'); }
      else { sr.status = 'unknown'; if (orc) flag(orc, 1, 'ig', 'Neither ORC-5 nor ORC-1 (' + (ctl || 'empty') + ') has a ServiceRequest status in the IG maps; status unknown.'); else flag(obr, 4, 'own', 'No ORC precedes this OBR, so the order status is unknown.'); }
      const ac = obr && fv(obr, 11);
      sr.intent = ac === 'G' ? 'reflex-order' : 'order';
      L(e, 'intent', ac ? S(obr, 11) : S(orc || obr, 1), ac === 'G' ? 'specimen action G (generated) mapped to reflex-order (IG)' : 'order assigned (IG)');
      const ids = [];
      [[2, 'PLAC'], [3, 'FILL']].forEach(([f, t]) => { const fromOrc = orc && cv(orc, f, 0, 1); const s = fromOrc ? orc : obr && cv(obr, f, 0, 1) ? obr : null; if (!s) return; L(e, 'identifier[' + ids.length + '].value', S(s, f, 0, 1), (t === 'PLAC' ? 'placer' : 'filler') + ' order number; type ' + t + ' assigned (IG; ' + (s === orc ? 'ORC' : 'OBR') + ' used)'); ids.push(clean({ type: { coding: [{ system: V2('0203'), code: t }] }, value: cv(s, f, 0, 1), assigner: cv(s, f, 0, 2) ? { display: cv(s, f, 0, 2) } : undefined })); });
      if (ids.length) sr.identifier = ids;
      if (obr) { const c = cc(obr, 4, 0); if (c) { sr.code = c.v; put(e, 'code', c, obr, 4, 0); } }
      if (patE != null) { sr.subject = refOf(patE); L(e, 'subject', S(pid, 3), 'reference to the Patient from PID'); } else { sr.subject = { display: 'patient not identified in message' }; flag(orc || obr, 0, 'own', 'No PID in the message, but ServiceRequest.subject is required; a placeholder display was used.'); }
      if (encE != null) sr.encounter = refOf(encE);
      const t9 = orc && ts(orc, 9, 0, 1);
      if (t9 && ctl === 'NW') { sr.authoredOn = t9.v; L(e, 'authoredOn', S(orc, 9, 0, 1), t9.how + ' (IG: ORC-9 is the authored time when ORC-1 is NW)'); }
      else if (t9) flag(orc, 9, 'ig', 'ORC-9 is the time of this order event, not of authoring, because ORC-1 is ' + (ctl || 'empty') + '. The IG keeps it in an extension; this tool leaves it out.');
      const req = orc && repsOf(orc, 12).length ? [orc, 12] : obr && repsOf(obr, 16).length ? [obr, 16] : null;
      if (req) { const pe = practitioner(req[0], req[1], 0); if (pe != null) { sr.requester = refOf(pe); L(e, 'requester', S(req[0], req[1]), 'reference to the ordering Practitioner'); } }
      const pr = obr && fv(obr, 5); if (pr && PRIORITY[pr]) { sr.priority = PRIORITY[pr]; L(e, 'priority', S(obr, 5), 'priority ' + pr + ' mapped to ' + sr.priority); }
      if (obr) { const rs = cc(obr, 31, 0); if (rs) { sr.reasonCode = [rs.v]; put(e, 'reasonCode[0]', rs, obr, 31, 0); } }
      return e;
    }
    function tq1Into(tq, e, isMed) {
      const r = entries[e].resource;
      const a = ts(tq, 7, 0, 1), b = ts(tq, 8, 0, 1), code = cc(tq, 3, 0, '0335');
      if (isMed) {
        const di = (r.dosageInstruction = r.dosageInstruction || [{}])[0];
        const t = di.timing = di.timing || {};
        if (code) { t.code = code.v; put(e, 'dosageInstruction[0].timing.code', code, tq, 3, 0); flag(tq, 3, 'own', 'TQ1-3 (repeat pattern) is kept as Timing.code. The IG converts the RPT into Timing.repeat frequency and period, which needs the sender\'s pattern table.'); }
        if (a || b) { t.repeat = { boundsPeriod: clean({ start: a && a.v, end: b && b.v }) }; if (a) L(e, 'dosageInstruction[0].timing.repeat.boundsPeriod.start', S(tq, 7, 0, 1), a.how); if (b) L(e, 'dosageInstruction[0].timing.repeat.boundsPeriod.end', S(tq, 8, 0, 1), b.how); }
      } else {
        if (a || b) { r.occurrenceTiming = { repeat: { boundsPeriod: clean({ start: a && a.v, end: b && b.v }) } }; if (a) L(e, 'occurrenceTiming.repeat.boundsPeriod.start', S(tq, 7, 0, 1), a.how + ' (IG)'); if (b) L(e, 'occurrenceTiming.repeat.boundsPeriod.end', S(tq, 8, 0, 1), b.how + ' (IG)'); }
        const p = cv(tq, 9, 0, 1); if (p && PRIORITY[p]) { r.priority = PRIORITY[p]; L(e, 'priority', S(tq, 9, 0, 1), 'priority ' + p + ' mapped to ' + r.priority + ' (IG ExtendedPriorityCodes)'); }
      }
    }
    function medFor(orc, rx) {
      const isE = rx.id === 'RXE';
      const P = isE ? { code: 2, min: 3, max: 4, units: 5, form: 6, disp: 10, dispU: 11, refills: 12, rxno: 15 } : { code: 1, min: 2, max: 3, units: 4, form: 5, disp: 11, dispU: 12, refills: 13 };
      const m = { resourceType: 'MedicationRequest' };
      const e = add(m, 'med' + segs.indexOf(rx));
      const st = orc && fv(orc, 5), ctl = orc && fv(orc, 1);
      const sr = st && ORDER_STATUS[st] ? [ORDER_STATUS[st], 5, 'order status ' + st] : ctl && ORDER_CONTROL[ctl] ? [ORDER_CONTROL[ctl], 1, 'order control ' + ctl] : null;
      if (sr) { m.status = MED_STATUS[sr[0]]; L(e, 'status', S(orc, sr[1]), sr[2] + ' mapped to ' + sr[0] + ' (IG), shown as ' + m.status + ' because MedicationRequest uses its own status codes'); }
      else { m.status = 'unknown'; flag(orc || rx, 1, 'own', 'No usable ORC-5 or ORC-1, so the MedicationRequest status is unknown.'); }
      m.intent = isE ? 'order' : 'original-order';
      L(e, 'intent', S(rx, P.code), isE ? 'order assigned (our choice: the IG publishes an RXO map, not an RXE map)' : 'original-order assigned (IG RXO map)');
      if (isE) flag(rx, 0, 'own', 'The IG publishes an RXO to MedicationRequest map but none for RXE. This tool applies the RXO map to the matching RXE fields (give code, amount, units, dispense amount, refills).');
      const c = cc(rx, P.code, 0); if (c) { m.medicationCodeableConcept = c.v; put(e, 'medicationCodeableConcept', c, rx, P.code, 0); flag(rx, P.code, 'own', rx.id + '-' + P.code + ' becomes medicationCodeableConcept. The IG builds a Medication resource (code, form, strength) and references it; this tool keeps the code inline.'); }
      if (patE != null) { m.subject = refOf(patE); L(e, 'subject', S(pid, 3), 'reference to the Patient from PID'); } else m.subject = { display: 'patient not identified in message' };
      if (encE != null) m.encounter = refOf(encE);
      if (orc) {
        const ids = []; [[2, 'PLAC'], [3, 'FILL']].forEach(([f, t]) => { const v = cv(orc, f, 0, 1); if (v) { L(e, 'identifier[' + ids.length + '].value', S(orc, f, 0, 1), 'order number; type ' + t); ids.push({ type: { coding: [{ system: V2('0203'), code: t }] }, value: v }); } });
        if (P.rxno && fv(rx, P.rxno)) { L(e, 'identifier[' + ids.length + '].value', S(rx, P.rxno), 'prescription number copied (our choice)'); ids.push({ value: fv(rx, P.rxno) }); }
        if (ids.length) m.identifier = ids;
        const pe = repsOf(orc, 12).length ? practitioner(orc, 12, 0) : null; if (pe != null) { m.requester = refOf(pe); L(e, 'requester', S(orc, 12), 'reference to the ordering Practitioner'); }
        const t9 = ts(orc, 9, 0, 1); if (t9 && ctl === 'NW') { m.authoredOn = t9.v; L(e, 'authoredOn', S(orc, 9, 0, 1), t9.how); }
      }
      const min = fv(rx, P.min), max = fv(rx, P.max), uc = cv(rx, P.units, 0, 1), ut = cv(rx, P.units, 0, 2), us = cv(rx, P.units, 0, 3);
      const q = v => clean({ value: +v, unit: ut || uc || undefined, system: uc && /^UCUM$/i.test(us) ? SYS.UCUM : undefined, code: uc && /^UCUM$/i.test(us) ? uc : undefined });
      if (/^-?\d+(\.\d+)?$/.test(min)) {
        const dr = { type: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/dose-rate-type', code: 'ordered' }] } };
        const base = 'dosageInstruction[0].doseAndRate[0].';
        if (/^-?\d+(\.\d+)?$/.test(max)) { dr.doseRange = { low: q(min), high: q(max) }; L(e, base + 'doseRange.low.value', S(rx, P.min), 'minimum amount (IG)'); L(e, base + 'doseRange.high.value', S(rx, P.max), 'maximum amount (IG)'); if (uc) L(e, base + 'doseRange.low.code', S(rx, P.units, 0, 1), 'units' + (us ? ', UCUM' : '')); }
        else { dr.doseQuantity = q(min); L(e, base + 'doseQuantity.value', S(rx, P.min), 'amount; a single value becomes a quantity, not a range'); if (uc) L(e, base + 'doseQuantity.code', S(rx, P.units, 0, 1), 'unit code' + (/^UCUM$/i.test(us) ? ' with system UCUM because component 3 says UCUM' : '')); if (ut || uc) L(e, base + 'doseQuantity.unit', S(rx, P.units, 0, ut ? 2 : 1), 'unit text'); }
        m.dosageInstruction = [{ doseAndRate: [dr] }];
        L(e, base + 'type.coding[0].code', S(rx, P.min), 'ordered assigned (IG)');
      }
      if (fv(rx, P.form)) flag(rx, P.form, 'ig', rx.id + '-' + P.form + ' (dosage form) maps to Medication.form in the IG; with the code kept inline it has no MedicationRequest element.');
      const d = fv(rx, P.disp), du = cv(rx, P.dispU, 0, 1), dus = cv(rx, P.dispU, 0, 3), ref = fv(rx, P.refills);
      const disp = {};
      if (/^\d+(\.\d+)?$/.test(d)) { disp.quantity = clean({ value: +d, unit: cv(rx, P.dispU, 0, 2) || du || undefined, system: du && /^UCUM$/i.test(dus) ? SYS.UCUM : undefined, code: du && /^UCUM$/i.test(dus) ? du : undefined }); L(e, 'dispenseRequest.quantity.value', S(rx, P.disp), 'dispense amount (IG)'); if (du) L(e, 'dispenseRequest.quantity.code', S(rx, P.dispU, 0, 1), 'dispense units (IG)'); }
      if (/^\d+$/.test(ref)) { disp.numberOfRepeatsAllowed = +ref; L(e, 'dispenseRequest.numberOfRepeatsAllowed', S(rx, P.refills), 'number of refills (IG)'); }
      if (Object.keys(disp).length) m.dispenseRequest = disp;
      return e;
    }
    function immFor(orc, rx, rxr) {
      const im = { resourceType: 'Immunization' };
      const e = add(im, 'imm' + segs.indexOf(rx));
      const cs = fv(rx, 20), act = fv(rx, 21);
      if (act === 'D') { im.status = 'entered-in-error'; L(e, 'status', S(rx, 21), 'action code D (delete) means entered-in-error (IG)'); }
      else if (cs) { im.status = IMM_STATUS[cs] || 'completed'; L(e, 'status', S(rx, 20), 'completion status ' + cs + ' mapped to ' + im.status + ' (IG CompletionStatus map)'); }
      else { im.status = 'completed'; L(e, 'status', S(rx, 1), 'completed assigned because RXA-20 is empty (IG)'); }
      const sr = cc(rx, 18, 0); if (sr) { im.statusReason = sr.v; put(e, 'statusReason', sr, rx, 18, 0); }
      const vc = cc(rx, 5, 0); if (vc) { im.vaccineCode = vc.v; put(e, 'vaccineCode', vc, rx, 5, 0); } else { im.vaccineCode = { text: 'not given in message' }; flag(rx, 5, 'own', 'RXA-5 is empty, but Immunization.vaccineCode is required.'); }
      if (patE != null) { im.patient = refOf(patE); L(e, 'patient', S(pid, 3), 'reference to the Patient from PID'); } else im.patient = { display: 'patient not identified in message' };
      const at = ts(rx, 3, 0, 1);
      if (at) { im.occurrenceDateTime = at.v; L(e, 'occurrenceDateTime', S(rx, 3, 0, 1), at.how); } else { im.occurrenceString = 'unknown'; flag(rx, 3, 'own', 'RXA-3 is not a usable timestamp, but an occurrence is required; occurrenceString unknown was used.'); }
      const rec = ts(rx, 22, 0, 1); if (rec && act === 'A') { im.recorded = rec.v; L(e, 'recorded', S(rx, 22, 0, 1), rec.how + ' (IG: only when RXA-21 is A)'); }
      const note = cv(rx, 9, 0, 1);
      if (note === '00') { im.primarySource = true; L(e, 'primarySource', S(rx, 9, 0, 1), '00 (new record) means the sender gave the dose: true (our choice; common registry practice)'); }
      else if (/^0[1-8]$/.test(note)) { im.primarySource = false; L(e, 'primarySource', S(rx, 9, 0, 1), note + ' (historical) means the dose was not given by the sender: false (our choice)'); const ro = cc(rx, 9, 0); im.reportOrigin = ro.v; put(e, 'reportOrigin', ro, rx, 9, 0); }
      const amt = fv(rx, 6);
      if (amt === '999') flag(rx, 6, 'own', 'RXA-6 is 999 (amount unknown), so doseQuantity was left out.');
      else if (/^\d+(\.\d+)?$/.test(amt)) {
        const uc = cv(rx, 7, 0, 1), ut = cv(rx, 7, 0, 2), us = cv(rx, 7, 0, 3);
        im.doseQuantity = clean({ value: +amt, unit: ut || uc || undefined, system: uc && us ? sysOf(rx, 7, us, 'RXA-7.3') : undefined, code: uc && us ? uc : undefined });
        L(e, 'doseQuantity.value', S(rx, 6), 'amount copied as a number');
        if (im.doseQuantity.code) L(e, 'doseQuantity.code', S(rx, 7, 0, 1), 'unit code (IG CWE[Quantity])');
        if (im.doseQuantity.system) L(e, 'doseQuantity.system', S(rx, 7, 0, 3), 'coding system ' + us + ' looked up as ' + im.doseQuantity.system);
      }
      const perf = []; repsOf(rx, 10).forEach((_, r) => { const pe = practitioner(rx, 10, r); if (pe != null) { L(e, 'performer[' + perf.length + '].actor', S(rx, 10, r), 'reference to the administering Practitioner; function AP assigned (IG)'); perf.push({ function: { coding: [{ system: V2('0443'), code: 'AP' }] }, actor: refOf(pe) }); } });
      if (perf.length) im.performer = perf;
      if (fv(rx, 15)) { im.lotNumber = cv(rx, 15, 0, 1); L(e, 'lotNumber', S(rx, 15), 'copied'); }
      const ex = ts(rx, 16, 0, 1, 'date'); if (ex) { im.expirationDate = ex.v; L(e, 'expirationDate', S(rx, 16, 0, 1), ex.how); }
      const mvx = cv(rx, 17, 0, 1), mname = cv(rx, 17, 0, 2), msys = cv(rx, 17, 0, 3);
      if (mvx || mname) { const oe = organization(rx, 17, 0, mname, mvx ? clean({ system: msys ? SYS[msys.toUpperCase()] : undefined, value: mvx }) : null, 'manufacturer (IG CWE[Organization])', mname ? S(rx, 17, 0, 2) : null, mvx ? S(rx, 17, 0, 1) : null); im.manufacturer = refOf(oe); L(e, 'manufacturer', S(rx, 17), 'reference to the manufacturer Organization'); }
      const rs = cc(rx, 19, 0); if (rs) { im.reasonCode = [rs.v]; put(e, 'reasonCode[0]', rs, rx, 19, 0); }
      if (rxr) { const rt = cc(rxr, 1, 0, '0162'); if (rt) { im.route = rt.v; put(e, 'route', rt, rxr, 1, 0); } const st = cc(rxr, 2, 0, '0163'); if (st) { im.site = st.v; put(e, 'site', st, rxr, 2, 0); } }
      if (orc && cv(orc, 3, 0, 1)) { im.identifier = [{ type: { coding: [{ system: V2('0203'), code: 'FILL' }] }, value: cv(orc, 3, 0, 1) }]; L(e, 'identifier[0].value', S(orc, 3, 0, 1), 'filler order number; type FILL (IG ORC[Immunization])'); }
      return e;
    }
    function obsFor(seg, si) {
      const o = { resourceType: 'Observation' };
      const e = add(o, 'obx' + si);
      const vt = fv(seg, 2), st = fv(seg, 11);
      if (OBS_STATUS[st]) { o.status = OBS_STATUS[st]; L(e, 'status', S(seg, 11), 'result status ' + st + ' mapped to ' + o.status + ' (IG)'); }
      else if (OBS_STATUS_OWN[st]) { o.status = OBS_STATUS_OWN[st]; L(e, 'status', S(seg, 11), 'result status ' + st + ' mapped to ' + o.status + ' (our choice)'); flag(seg, 11, 'ig', 'OBX-11 "' + st + '" has no Observation.status in the IG map; ' + o.status + ' is the closest R4 code.'); }
      else { o.status = 'unknown'; flag(seg, 11, 'dropped', 'OBX-11 is ' + (st ? '"' + st + '", not a table 0085 code' : 'empty, although required') + '; status unknown.'); }
      if (group && group.obr && LAB_SECTIONS.includes(fv(group.obr, 24))) { o.category = [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'laboratory' }] }]; L(e, 'category[0].coding[0].code', S(group.obr, 24), 'laboratory, because OBR-24 is a laboratory section (our choice; v2.5.1 has no OBX-29)'); }
      const c = cc(seg, 3, 0); if (c) { o.code = c.v; put(e, 'code', c, seg, 3, 0); } else { o.code = { text: 'not given' }; flag(seg, 3, 'dropped', 'OBX-3 is empty, but Observation.code is required.'); }
      if (patE != null) { o.subject = refOf(patE); L(e, 'subject', S(pid, 3), 'reference to the Patient from PID'); }
      if (encE != null) o.encounter = refOf(encE);
      const v5 = fv(seg, 5);
      const uc = cv(seg, 6, 0, 1), ut = cv(seg, 6, 0, 2), us = cv(seg, 6, 0, 3);
      const qty = v => clean({ value: v, unit: ut || uc || undefined, system: uc && us ? sysOf(seg, 6, us, 'OBX-6.3') : undefined, code: uc && us ? uc : undefined });
      const unitLinks = p => { if (uc && us) { L(e, p + '.code', S(seg, 6, 0, 1), 'unit code (IG CWE[Quantity])'); L(e, p + '.system', S(seg, 6, 0, 3), 'unit system ' + us); } if (ut || uc) L(e, p + '.unit', S(seg, 6, 0, ut ? 2 : 1), 'unit text'); };
      if (v5) {
        if (vt === 'NM') { if (/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(v5.trim())) { o.valueQuantity = qty(parseFloat(v5)); L(e, 'valueQuantity.value', S(seg, 5), 'NM read as a number (IG)'); unitLinks('valueQuantity'); } else { o.valueString = v5; L(e, 'valueString', S(seg, 5), 'kept as text'); flag(seg, 5, 'ambiguous', 'OBX-5 "' + v5 + '" is not a valid NM number. It was kept as valueString; send SN for values such as <40.'); } }
        else if (vt === 'SN') {
          const c1 = cv(seg, 5, 0, 1), n1 = cv(seg, 5, 0, 2), sep = cv(seg, 5, 0, 3), n2 = cv(seg, 5, 0, 4);
          if ((sep === ':' || sep === '/') && n1 && n2) { o.valueRatio = { numerator: { value: +n1 }, denominator: { value: +n2 } }; L(e, 'valueRatio.numerator.value', S(seg, 5, 0, 2), 'SN with ' + sep + ' read as a ratio (IG)'); L(e, 'valueRatio.denominator.value', S(seg, 5, 0, 4), 'SN second number'); }
          else if (sep === '-' && n1 && n2) { o.valueRange = { low: qty(+n1), high: qty(+n2) }; L(e, 'valueRange.low.value', S(seg, 5, 0, 2), 'SN with - read as a range (IG)'); L(e, 'valueRange.high.value', S(seg, 5, 0, 4), 'SN second number'); }
          else if (n1 && !sep) { o.valueQuantity = qty(+n1); if (['<', '<=', '>', '>='].includes(c1)) { o.valueQuantity.comparator = c1; L(e, 'valueQuantity.comparator', S(seg, 5, 0, 1), 'comparator copied (IG)'); } L(e, 'valueQuantity.value', S(seg, 5, 0, 2), 'SN number read as a quantity (IG)'); unitLinks('valueQuantity'); }
          else { o.valueString = [c1, n1, sep, n2].filter(Boolean).join(' '); L(e, 'valueString', S(seg, 5), 'SN components joined as text (IG fallback)'); }
        }
        else if (/^(CE|CWE|CNE|IS|CF)$/.test(vt)) { const x = cc(seg, 5, 0); if (x) { o.valueCodeableConcept = x.v; put(e, 'valueCodeableConcept', x, seg, 5, 0); } }
        else if (/^(DT|DTM|TS)$/.test(vt)) { const d = ts(seg, 5, 0, 1); if (d) { o.valueDateTime = d.v; L(e, 'valueDateTime', S(seg, 5, 0, 1), d.how); } }
        else if (vt === 'TM') { const m = /^(\d{2})(\d{2})?(\d{2})?/.exec(v5); if (m) { o.valueTime = m[1] + ':' + (m[2] || '00') + ':' + (m[3] || '00'); L(e, 'valueTime', S(seg, 5), 'reformatted as hh:mm:ss'); } }
        else if (vt === 'ED' || vt === 'RP') flag(seg, 5, 'ig', 'OBX-5 of type ' + vt + ' is an attachment. The IG carries it in an extension (or a DocumentReference); this tool does not decode attachments.');
        else { o.valueString = v5; L(e, 'valueString', S(seg, 5), (vt || 'untyped') + ' text copied, escape sequences decoded'); }
      }
      if (st === 'N' && !Object.keys(o).some(k => /^value/.test(k))) { o.dataAbsentReason = { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/data-absent-reason', code: 'not-asked' }] }; L(e, 'dataAbsentReason.coding[0].code', S(seg, 11), 'status N (not asked) mapped to not-asked (IG)'); }
      const rr = fv(seg, 7);
      if (rr) {
        const m = /^\s*([-+]?\d*\.?\d+)\s*-\s*([-+]?\d*\.?\d+)\s*$/.exec(rr), lt = /^\s*<=?\s*([-+]?\d*\.?\d+)\s*$/.exec(rr), gt = /^\s*>=?\s*([-+]?\d*\.?\d+)\s*$/.exec(rr);
        const r0 = { text: rr }; L(e, 'referenceRange[0].text', S(seg, 7), 'copied (IG)');
        const sq = v => { const x = qty(v); delete x.comparator; return x; };
        if (m) { r0.low = sq(+m[1]); r0.high = sq(+m[2]); L(e, 'referenceRange[0].low.value', S(seg, 7), 'parsed from "' + rr + '"'); L(e, 'referenceRange[0].high.value', S(seg, 7), 'parsed from "' + rr + '"'); }
        else if (gt) { r0.low = sq(+gt[1]); L(e, 'referenceRange[0].low.value', S(seg, 7), 'parsed from "' + rr + '"'); }
        else if (lt) { r0.high = sq(+lt[1]); L(e, 'referenceRange[0].high.value', S(seg, 7), 'parsed from "' + rr + '"'); }
        o.referenceRange = [r0];
      }
      const fl = repsOf(seg, 8).map((_, r) => cv(seg, 8, r, 1)).filter(Boolean);
      if (fl.length) { const ok = fl.filter(x => INTERP.includes(x)); if (ok.length) { o.interpretation = ok.map(x => ({ coding: [{ system: V3('ObservationInterpretation'), code: x }] })); ok.forEach((x, k) => L(e, 'interpretation[' + k + '].coding[0].code', S(seg, 8, fl.indexOf(x)), 'flag ' + x + ' mapped to the same v3 code (IG InterpretationCodes)')); } fl.filter(x => !INTERP.includes(x)).forEach(x => flag(seg, 8, 'dropped', 'OBX-8 "' + x + '" is not in the IG interpretation map.')); }
      const eff = ts(seg, 14, 0, 1);
      if (eff) { o.effectiveDateTime = eff.v; L(e, 'effectiveDateTime', S(seg, 14, 0, 1), eff.how + ' (IG)'); }
      else if (group && group.obr) { const oe = ts(group.obr, 7, 0, 1); if (oe) { o.effectiveDateTime = oe.v; L(e, 'effectiveDateTime', S(group.obr, 7, 0, 1), oe.how + '; taken from OBR-7 because OBX-14 is empty (our choice)'); } }
      if (group && group.obr) { const is = ts(group.obr, 22, 0, 1, 'instant'); if (is) { o.issued = is.v; L(e, 'issued', S(group.obr, 22, 0, 1), is.how + '; report time from OBR-22 (our choice)'); } }
      const pe = repsOf(seg, 16).length ? practitioner(seg, 16, 0) : null; if (pe != null) { o.performer = [refOf(pe)]; L(e, 'performer[0]', S(seg, 16), 'responsible observer'); flag(seg, 16, 'own', 'The IG wraps the responsible observer in a PractitionerRole; this tool references the Practitioner directly.'); }
      const me = cc(seg, 17, 0); if (me) { o.method = me.v; put(e, 'method', me, seg, 17, 0); }
      if (fv(seg, 4)) flag(seg, 4, 'ig', 'OBX-4 (sub-ID) groups related observations. The IG turns groups into Observation.hasMember or partOf links; this tool does not, so check grouped results by hand.');
      return e;
    }

    segs.forEach((seg, si) => {
      const id = seg.id;
      if (id === 'ORC') { group = { orc: seg, sr: null, obr: null, drE: null }; lastE = null; lastSeg = seg; return; }
      if (id === 'OBR') {
        if (group && group.obr) group = { orc: null };
        group = group || { orc: null }; group.obr = seg;
        group.srE = srFor(group.orc, seg);
        if (group.orc) segs.slice(segs.indexOf(group.orc) + 1, si).filter(s => s.id === 'TQ1').forEach(tq => tq1Into(tq, group.srE, false));
        if (info.type === 'ORU' || fv(seg, 25) || fv(seg, 22)) {
          const dr = { resourceType: 'DiagnosticReport' }; const e = add(dr, 'dr' + si);
          group.drE = e; drs.push({ e, obr: seg, results: [] });
          const rs = fv(seg, 25);
          if (DR_STATUS[rs]) { dr.status = DR_STATUS[rs]; L(e, 'status', S(seg, 25), 'result status ' + rs + ' mapped to ' + dr.status + ' (IG ResultStatus map)'); }
          else if (rs === 'A') { dr.status = 'partial'; L(e, 'status', S(seg, 25), 'A (some results) mapped to partial (our choice)'); flag(seg, 25, 'ig', 'OBR-25 A has no target in the IG ResultStatus map; partial is the closest R4 code.'); }
          else { dr.status = 'unknown'; flag(seg, 25, rs ? 'ig' : 'dropped', rs ? 'OBR-25 "' + rs + '" has no target in the IG ResultStatus map; status unknown.' : 'OBR-25 is empty, but DiagnosticReport.status is required; status unknown.'); }
          const c = cc(seg, 4, 0); if (c) { dr.code = c.v; put(e, 'code', c, seg, 4, 0); } else dr.code = { text: 'not given' };
          const cat = fv(seg, 24); if (cat) { dr.category = [{ coding: [{ system: V2('0074'), code: cat }] }]; L(e, 'category[0].coding[0].code', S(seg, 24), 'diagnostic service section kept in v2 table 0074 (IG)'); }
          if (patE != null) { dr.subject = refOf(patE); L(e, 'subject', S(pid, 3), 'reference to the Patient from PID'); }
          if (encE != null) dr.encounter = refOf(encE);
          const t7 = ts(seg, 7, 0, 1), t8 = ts(seg, 8, 0, 1);
          if (t7 && t8) { dr.effectivePeriod = { start: t7.v, end: t8.v }; L(e, 'effectivePeriod.start', S(seg, 7, 0, 1), t7.how + ' (IG: a period because OBR-8 is valued)'); L(e, 'effectivePeriod.end', S(seg, 8, 0, 1), t8.how); }
          else if (t7) { dr.effectiveDateTime = t7.v; L(e, 'effectiveDateTime', S(seg, 7, 0, 1), t7.how + ' (IG)'); }
          const is = ts(seg, 22, 0, 1, 'instant'); if (is) { dr.issued = is.v; L(e, 'issued', S(seg, 22, 0, 1), is.how + ' (IG)'); }
          const drIds = [];
          [[2, 'PLAC', 'placer'], [3, 'FILL', 'filler']].forEach(([f, t, w]) => { const fromOrc = group.orc && cv(group.orc, f, 0, 1); const src = fromOrc ? group.orc : cv(seg, f, 0, 1) ? seg : null; if (!src) return; L(e, 'identifier[' + drIds.length + '].value', S(src, f, 0, 1), w + ' order number; type ' + t + ' (IG; ' + (fromOrc ? 'ORC' : 'OBR') + ' used)'); drIds.push({ type: { coding: [{ system: V2('0203'), code: t }] }, value: cv(src, f, 0, 1) }); });
          if (drIds.length) dr.identifier = drIds;
          dr.basedOn = [refOf(group.srE)]; L(e, 'basedOn[0]', S(seg, 2), 'reference to the ServiceRequest for this order');
        }
        lastE = group.srE; lastSeg = seg; return;
      }
      if (id === 'TQ1') { if (group && group.srE != null && !group.medE) tq1Into(seg, group.srE, false); else if (group && group.medE != null) tq1Into(seg, group.medE, true); return; }
      if (id === 'RXE' || id === 'RXO') { group = group || { orc: null }; group.medE = medFor(group.orc, seg); lastE = group.medE; lastSeg = seg; const tq = group.orc && segs.slice(segs.indexOf(group.orc) + 1, si).find(s => s.id === 'TQ1'); if (tq) tq1Into(tq, group.medE, true); return; }
      if (id === 'RXR') { if (group && group.medE != null) { const rt = cc(seg, 1, 0, '0162'); if (rt) { const di = (entries[group.medE].resource.dosageInstruction = entries[group.medE].resource.dosageInstruction || [{}])[0]; di.route = rt.v; put(group.medE, 'dosageInstruction[0].route', rt, seg, 1, 0); } } return; }
      if (id === 'RXA') { const nx = segs[si + 1]; group = group || { orc: null }; group.immE = immFor(group.orc, seg, nx && nx.id === 'RXR' ? nx : null); lastE = group.immE; lastSeg = seg; return; }
      if (id === 'SPM') {
        const sp = { resourceType: 'Specimen' }; const e = add(sp, 'spm' + si);
        const ids = [];
        [[1, 'placer'], [2, 'filler']].forEach(([c, w]) => { const v = cv(seg, 2, 0, c, 1); if (v) { L(e, 'identifier[' + ids.length + '].value', S(seg, 2, 0, c, 1), w + ' assigned specimen ID (IG EIP)'); ids.push({ type: { coding: [{ system: V2('0203'), code: c === 1 ? 'PLAC' : 'FILL' }] }, value: v }); } });
        if (ids.length) sp.identifier = ids;
        const t = cc(seg, 4, 0, '0487'); if (t) { sp.type = t.v; put(e, 'type', t, seg, 4, 0); }
        if (patE != null) { sp.subject = refOf(patE); L(e, 'subject', S(pid, 3), 'reference to the Patient from PID'); }
        const col = {};
        const c17 = ts(seg, 17, 0, 1), e17 = ts(seg, 17, 0, 2);
        if (c17 && e17) { col.collectedPeriod = { start: c17.v, end: e17.v }; L(e, 'collection.collectedPeriod.start', S(seg, 17, 0, 1), c17.how + ' (IG: a period because SPM-17.2 is valued)'); L(e, 'collection.collectedPeriod.end', S(seg, 17, 0, 2), e17.how); }
        else if (c17) { col.collectedDateTime = c17.v; L(e, 'collection.collectedDateTime', S(seg, 17, 0, 1), c17.how + ' (IG)'); }
        const mth = cc(seg, 7, 0, '0488'); if (mth) { col.method = mth.v; put(e, 'collection.method', mth, seg, 7, 0); }
        const site = cc(seg, 8, 0); if (site) { col.bodySite = site.v; put(e, 'collection.bodySite', site, seg, 8, 0); }
        const amt = cv(seg, 12, 0, 1); if (/^\d+(\.\d+)?$/.test(amt)) { const uc = cv(seg, 12, 0, 2, 1), ucum = /^UCUM$/i.test(cv(seg, 12, 0, 2, 3)); col.quantity = clean({ value: +amt, unit: cv(seg, 12, 0, 2, 2) || uc || undefined, system: uc && ucum ? SYS.UCUM : undefined, code: uc && ucum ? uc : undefined }); L(e, 'collection.quantity.value', S(seg, 12, 0, 1), 'amount copied (IG CQ[Quantity])'); if (uc) L(e, 'collection.quantity.unit', S(seg, 12, 0, 2), 'units copied'); if (ucum) L(e, 'collection.quantity.code', S(seg, 12, 0, 2, 1), 'UCUM unit code, because the units name UCUM'); }
        if (Object.keys(col).length) sp.collection = col;
        const rec = ts(seg, 18, 0, 1); if (rec) { sp.receivedTime = rec.v; L(e, 'receivedTime', S(seg, 18, 0, 1), rec.how + ' (IG)'); }
        const av = fv(seg, 20); if (av === 'Y' || av === 'N') { sp.status = av === 'Y' ? 'available' : 'unavailable'; L(e, 'status', S(seg, 20), 'availability ' + av + ' mapped to ' + sp.status + ' (IG)'); }
        const cnd = repsOf(seg, 24).map((_, r) => cc(seg, 24, r, '0493')).filter(Boolean); if (cnd.length) { sp.condition = cnd.map(x => x.v); cnd.forEach((x, k) => put(e, 'condition[' + k + ']', x, seg, 24, k)); }
        const dsc = fv(seg, 14); if (dsc) { sp.note = [{ text: dsc }]; L(e, 'note[0].text', S(seg, 14), 'description copied as a note (IG)'); }
        const ct = cc(seg, 27, 0); if (ct) { sp.container = [{ type: ct.v }]; put(e, 'container[0].type', ct, seg, 27, 0); }
        if (group && group.srE != null) { const sr = entries[group.srE].resource; (sr.specimen = sr.specimen || []).push(refOf(e)); L(group.srE, 'specimen[' + (sr.specimen.length - 1) + ']', S(seg, 2), 'reference to the Specimen in this order group (our choice)'); }
        if (group && group.drE != null) { const dr = entries[group.drE].resource; (dr.specimen = dr.specimen || []).push(refOf(e)); }
        lastE = e; lastSeg = seg; return;
      }
      if (id === 'OBX') {
        if (isDoc && /^(TX|FT|ST)$/.test(fv(seg, 2))) { docText.push({ seg, text: fv(seg, 5) }); return; }
        const e = obsFor(seg, si);
        if (group && group.drE != null) { const d = drs.find(x => x.e === group.drE); d.results.push({ e, seg }); }
        if (group && group.immE != null) { entries[e].resource.partOf = [refOf(group.immE)]; L(e, 'partOf[0]', S(seg, 1), 'reference to the Immunization from the RXA this OBX follows (our choice)'); }
        lastE = e; lastSeg = seg; return;
      }
      if (id === 'NTE') {
        const text = repsOf(seg, 3).map((_, r) => cv(seg, 3, r)).join('\n');
        if (!text) return;
        const target = lastE != null ? entries[lastE].resource : null;
        const ok = target && ['Observation', 'ServiceRequest', 'Specimen'].includes(target.resourceType);
        if (ok) { const n = (target.note = target.note || []); n.push({ text }); L(lastE, 'note[' + (n.length - 1) + '].text', S(seg, 3), 'comment on the ' + lastSeg.id + ' before it, kept as an Annotation (IG NTE map); repetitions joined with line breaks'); }
        else flag(seg, 3, 'own', 'This NTE follows ' + (lastSeg ? lastSeg.id : 'nothing') + ', whose resource has no note element in R4' + (lastSeg && lastSeg.id === 'OBR' ? ' (DiagnosticReport gains one only in R5)' : '') + '; the comment was not mapped.');
        return;
      }
      if (/^(PID|PD1|PV1|PV2|NK1|AL1|DG1|PR1|GT1|IN1|MSH|EVN|SCH|AIS|AIL|AIP|RGS|TXA)$/.test(id)) { lastE = null; lastSeg = seg; return; }
      lastE = null; lastSeg = seg;
    });
    drs.forEach(d => { if (d.results.length) { entries[d.e].resource.result = d.results.map(x => refOf(x.e)); d.results.forEach((x, k) => L(d.e, 'result[' + k + ']', S(x.seg, 3), 'reference to the Observation from this OBX (IG)')); } });

    // SCH (+AIS, AIL, AIP) -> Appointment
    const sch = segs.find(s => s.id === 'SCH');
    if (sch) {
      const ap = { resourceType: 'Appointment' }; const e = add(ap, 'appt');
      const ais = segs.find(s => s.id === 'AIS'), ail = segs.find(s => s.id === 'AIL'), aip = segs.find(s => s.id === 'AIP');
      const evMap = { S15: 'cancelled', S17: 'entered-in-error', S26: 'noshow' };
      const fsc = cv(sch, 25, 0, 1);
      if (evMap[info.event]) { ap.status = evMap[info.event]; L(e, 'status', S(msh, 9, 0, 2), 'trigger event ' + info.event + ' mapped to ' + ap.status + ' (our choice)'); if (fsc && APPT_STATUS[fsc.toLowerCase()] !== ap.status) flag(sch, 25, 'ambiguous', 'SCH-25 says ' + fsc + ' but the trigger event ' + info.event + ' says ' + ap.status + '; the trigger event was used.'); }
      else if (fsc && APPT_STATUS[fsc.toLowerCase()]) { ap.status = APPT_STATUS[fsc.toLowerCase()]; L(e, 'status', S(sch, 25, 0, 1), 'filler status ' + fsc + ' mapped to ' + ap.status + ' (IG FillerStatusCodes map)'); }
      else if (fsc) { ap.status = 'booked'; flag(sch, 25, 'ig', 'SCH-25 "' + fsc + '" has no Appointment.status in the IG map; booked assumed.'); }
      else { ap.status = 'booked'; L(e, 'status', S(msh, 9, 0, 2), 'booked assumed for ' + (info.key || 'this message') + ' (SCH-25 is empty)'); }
      const ids = []; [1, 2].forEach(f => { const v = cv(sch, f, 0, 1); if (v) { L(e, 'identifier[' + ids.length + '].value', S(sch, f, 0, 1), (f === 1 ? 'placer' : 'filler') + ' appointment ID (IG)'); ids.push(clean({ type: { coding: [{ system: V2('0203'), code: f === 1 ? 'PLAC' : 'FILL' }] }, value: v, assigner: cv(sch, f, 0, 2) ? { display: cv(sch, f, 0, 2) } : undefined })); } });
      if (ids.length) ap.identifier = ids;
      const rs = cc(sch, 7, 0); if (rs) { ap.reasonCode = [rs.v]; put(e, 'reasonCode[0]', rs, sch, 7, 0); if (cv(sch, 7, 0, 3) !== 'HL70276') flag(sch, 7, 'ambiguous', 'The IG maps SCH-7 by its code system (table 0276 to reasonCode, table 0277 to appointmentType). These codes are from ' + (cv(sch, 7, 0, 3) || 'no named system') + ', so reasonCode was used.'); }
      const at = cc(sch, 8, 0, '0277'); if (at) { ap.appointmentType = at.v; put(e, 'appointmentType', at, sch, 8, 0); }
      if (ais) { const sv = cc(ais, 3, 0); if (sv) { ap.serviceType = [sv.v]; put(e, 'serviceType[0]', sv, ais, 3, 0); } }
      const st = (ais && ts(ais, 4, 0, 1, 'instant') && [ais, 4]) || (ail && ts(ail, 6, 0, 1, 'instant') && [ail, 6]) || (aip && ts(aip, 6, 0, 1, 'instant') && [aip, 6]) || (cv(sch, 11, 0, 4) && [sch, 11]);
      const durSrc = ais && /^\d+$/.test(fv(ais, 7)) ? [ais, 7] : /^\d+$/.test(fv(sch, 9)) ? [sch, 9] : null;
      if (durSrc) { ap.minutesDuration = +fv(durSrc[0], durSrc[1]); L(e, 'minutesDuration', S(durSrc[0], durSrc[1]), 'duration copied' + (fv(durSrc[0], durSrc[1] + 1) ? ' (units ' + cv(durSrc[0], durSrc[1] + 1, 0, 1) + ')' : '')); const un = cv(durSrc[0], durSrc[1] + 1, 0, 1); if (un && !/^min/i.test(un)) flag(durSrc[0], durSrc[1] + 1, 'ambiguous', 'Duration units are ' + un + ', not minutes; check minutesDuration.'); }
      if (st) {
        const t = st[1] === 11 && st[0] === sch ? ts(sch, 11, 0, 4, 'instant') : ts(st[0], st[1], 0, 1, 'instant');
        if (t) {
          ap.start = t.v; L(e, 'start', st[1] === 11 && st[0] === sch ? S(sch, 11, 0, 4) : S(st[0], st[1], 0, 1), t.how + (st[0] === sch ? ' (IG SCH-11)' : ' (our choice: the guide maps ' + st[0].id + ' times to participant.period)'));
          const end = cv(sch, 11, 0, 5) ? ts(sch, 11, 0, 5, 'instant') : null;
          if (end) { ap.end = end.v; L(e, 'end', S(sch, 11, 0, 5), end.how + ' (end of SCH-11)'); }
          else if (ap.minutesDuration) { const m = /([+-]\d\d:\d\d|Z)$/.exec(t.v); const d = new Date(new Date(t.v).getTime() + ap.minutesDuration * 60000); const off = m[1] === 'Z' ? 0 : (m[1][0] === '-' ? -1 : 1) * (+m[1].slice(1, 3) * 60 + +m[1].slice(4)); const loc = new Date(d.getTime() + off * 60000).toISOString().slice(0, 19); ap.end = loc + m[1]; L(e, 'end', S(durSrc[0], durSrc[1]), 'start plus the duration, in the same time zone'); }
        }
      }
      const parts = [];
      if (patE != null) { L(e, 'participant[' + parts.length + '].actor', S(pid, 3), 'reference to the Patient; status accepted assumed'); parts.push({ actor: refOf(patE), status: 'accepted' }); }
      if (aip) repsOf(aip, 3).slice(0, 1).forEach((_, r) => { const pe = practitioner(aip, 3, r); if (pe != null) { const ty = cc(aip, 4, 0); L(e, 'participant[' + parts.length + '].actor', S(aip, 3, r), 'reference to the Practitioner (IG)'); if (ty) put(e, 'participant[' + parts.length + '].type[0]', ty, aip, 4, 0); parts.push(clean({ type: ty ? [ty.v] : undefined, actor: refOf(pe), status: partStatus(aip, 12, e, parts.length) })); } });
      if (ail) { const le = location(ail, 3, 0); if (le != null) { L(e, 'participant[' + parts.length + '].actor', S(ail, 3), 'reference to the Location (IG)'); parts.push({ actor: refOf(le), status: partStatus(ail, 12, e, parts.length) }); } }
      [[16, 'filler contact'], [20, 'entered by']].forEach(([f, txt]) => { if (!repsOf(sch, f).length) return; const pe = practitioner(sch, f, 0); if (pe != null && !parts.some(p => p.actor.reference === refOf(pe).reference)) { L(e, 'participant[' + parts.length + '].actor', S(sch, f), 'reference to the Practitioner, type "' + txt + '" (IG lists SCH-12, SCH-16 and SCH-20 as participants)'); parts.push({ type: [{ text: txt }], actor: refOf(pe), status: 'accepted' }); } else if (pe != null) flag(sch, f, 'own', 'SCH-' + f + ' names a person who is already a participant, so no second participant was added.'); });
      ap.participant = parts.length ? parts : [{ status: 'needs-action', type: [{ text: 'unknown' }] }];
      function partStatus(seg, f, e2, k) { const x = cv(seg, f, 0, 1).toLowerCase(); const m = { booked: 'accepted', complete: 'accepted', started: 'accepted', pending: 'tentative', waitlist: 'tentative', cancelled: 'declined', deleted: 'declined', noshow: 'declined' }[x]; if (m) { L(e2, 'participant[' + k + '].status', S(seg, f, 0, 1), 'filler status ' + cv(seg, f, 0, 1) + ' mapped to ' + m + ' (our choice)'); return m; } return 'accepted'; }
    }
    // TXA (+ OBX text) -> DocumentReference
    if (txa) {
      const d = { resourceType: 'DocumentReference' }; const e = add(d, 'doc');
      const avail = fv(txa, 19);
      if (info.event === 'T11') { d.status = 'entered-in-error'; L(e, 'status', S(msh, 9, 0, 2), 'T11 (document cancel) mapped to entered-in-error (our choice)'); }
      else if (!avail || avail === 'AV') { d.status = 'current'; L(e, 'status', avail ? S(txa, 19) : S(txa, 12), avail ? 'AV mapped to current (IG)' : 'current assumed: TXA-19 is empty'); }
      else {
        d.status = { CA: 'entered-in-error', OB: 'superseded' }[avail] || 'current';
        d._status = { extension: [{ url: 'http://hl7.org/fhir/StructureDefinition/alternate-codes', valueCodeableConcept: { coding: [{ system: V2('0273'), code: avail }] } }] };
        L(e, 'status', S(txa, 19), 'availability ' + avail + ' mapped to ' + d.status + ' (our choice: the IG sets a status only for AV)');
        L(e, '_status', S(txa, 19), 'the v2 availability code kept in the alternate-codes extension (IG)');
        flag(txa, 19, 'own', 'TXA-19 is ' + avail + '. The IG gives a status only for AV and keeps the v2 value in the alternate-codes extension; DocumentReference.status is required, so this tool maps CA (deleted) to entered-in-error, OB (obsolete) to superseded and UN to current.');
      }
      const ds = fv(txa, 17), dsm = { AU: 'final', LA: 'final', DO: 'final', DI: 'preliminary', IP: 'preliminary', IN: 'preliminary', PA: 'preliminary' }[ds];
      if (dsm) { d.docStatus = dsm; L(e, 'docStatus', S(txa, 17), 'completion status ' + ds + ' mapped to ' + dsm + ' (our choice: the IG copies TXA-17 without a concept map)'); }
      const ty = cc(txa, 2, 0, '0270'); if (ty) { d.type = ty.v; put(e, 'type', ty, txa, 2, 0); }
      if (patE != null) { d.subject = refOf(patE); L(e, 'subject', S(pid, 3), 'reference to the Patient from PID'); }
      const dt = ts(txa, 6, 0, 1, 'instant'); if (dt) { d.date = dt.v; L(e, 'date', S(txa, 6, 0, 1), dt.how + ' (IG)'); }
      const au = []; repsOf(txa, 9).forEach((_, r) => { const pe = practitioner(txa, 9, r); if (pe != null) { L(e, 'author[' + au.length + ']', S(txa, 9, r), 'reference to the originator Practitioner (IG)'); au.push(refOf(pe)); } });
      if (!au.length && repsOf(txa, 5).length) { const pe = practitioner(txa, 5, 0); if (pe != null) { L(e, 'author[0]', S(txa, 5), 'primary activity provider used as author because TXA-9 is empty (our choice)'); au.push(refOf(pe)); } }
      if (au.length) d.author = au;
      if (repsOf(txa, 10).length) { const pe = practitioner(txa, 10, 0); if (pe != null) { d.authenticator = refOf(pe); L(e, 'authenticator', S(txa, 10), 'reference to the authenticator Practitioner (IG)'); } }
      const mid = cv(txa, 12, 0, 1); if (mid) { d.masterIdentifier = clean({ value: mid, assigner: cv(txa, 12, 0, 2) ? { display: cv(txa, 12, 0, 2) } : undefined }); L(e, 'masterIdentifier.value', S(txa, 12, 0, 1), 'unique document number (IG)'); }
      const fn = fv(txa, 16); if (fn) { d.identifier = [{ value: fn }]; L(e, 'identifier[0].value', S(txa, 16), 'file name kept as an identifier (IG)'); }
      const pres = fv(txa, 3);
      const att = {};
      if (docText.length) { att.contentType = 'text/plain'; att.data = b64(docText.map(x => x.text).join('\n')); docText.forEach(x => L(e, 'content[0].attachment.data', S(x.seg, 5), 'OBX text joined with line breaks and base64 encoded')); L(e, 'content[0].attachment.contentType', pres ? S(txa, 3) : S(docText[0].seg, 2), 'text/plain for TX, FT or ST content (our choice: the guide uses application/text for TX and text/hl7v2 for FT; text/plain is the registered type, and FT formatting is decoded first)'); }
      else { att.title = 'Content not included in this message'; flag(txa, 12, 'own', 'This message carries no document text, but DocumentReference.content is required; an attachment with a title only was used.'); }
      d.content = [{ attachment: att }];
      if (encE != null) d.context = { encounter: [refOf(encE)] };
    }
    // EVN -> Provenance
    const evn = segs.find(s => s.id === 'EVN');
    if (evn) {
      const rec = ts(evn, 2, 0, 1, 'instant');
      if (rec) {
        const p = { resourceType: 'Provenance', target: [] }; const e = add(p, 'prov');
        p.recorded = rec.v; L(e, 'recorded', S(evn, 2, 0, 1), rec.how + ' (IG)');
        const occ = ts(evn, 6, 0, 1); if (occ) { p.occurredDateTime = occ.v; L(e, 'occurredDateTime', S(evn, 6, 0, 1), occ.how + ' (IG)'); }
        const rsn = cc(evn, 4, 0, '0062'); if (rsn) { p.reason = [rsn.v]; put(e, 'reason[0]', rsn, evn, 4, 0); }
        const ev = info.event || fv(evn, 1);
        if (ev) { p.activity = { coding: [{ system: V2('0003'), code: ev, display: info.def ? info.def.title : undefined }].map(clean) }; L(e, 'activity.coding[0].code', info.event ? S(msh, 9, 0, 2) : S(evn, 1), 'trigger event in v2 table 0003 (IG)'); }
        const op = repsOf(evn, 5).length ? practitioner(evn, 5, 0) : null;
        if (op != null) { p.agent = [{ who: refOf(op) }]; L(e, 'agent[0].who', S(evn, 5), 'reference to the operator Practitioner (IG)'); }
        else if (orgs && msh) { const oe = senderOrg(); if (oe != null) { p.agent = [{ who: refOf(oe) }]; L(e, 'agent[0].who', S(msh, 4), 'sending facility used as the agent because EVN-5 is empty (our choice: Provenance.agent is required)'); } }
        if (!p.agent) p.agent = [{ who: { display: 'not identified in message' } }];
        p.target = entries.filter((x, i) => i !== e && i !== mhE && /^(Patient|Encounter|DocumentReference|ServiceRequest|Immunization)$/.test(x.resource.resourceType)).map(x => ({ reference: x.fullUrl }));
        if (!p.target.length) p.target = [{ reference: entries[mhE != null ? mhE : e].fullUrl }];
        L(e, 'target', S(evn, 2), 'references to the resources this event created or changed (our choice of which)');
      }
    }
    // MSH -> MessageHeader and Bundle header
    function senderOrg() { if (senderE != null) return senderE; const ns = cv(msh, 4, 0, 1), uid = cv(msh, 4, 0, 2), typ = cv(msh, 4, 0, 3); if (!ns && !uid) return null; const ident = uid && /^ISO$/i.test(typ) ? { system: 'urn:ietf:rfc:3986', value: 'urn:oid:' + uid } : { value: ns }; senderE = organization(msh, 4, 0, '', ident, 'sending facility (IG HD[Organization])', null, S(msh, 4, 0, uid && /^ISO$/i.test(typ) ? 2 : 1)); return senderE; }
    const bundle = { resourceType: 'Bundle', meta: { tag: [{ system: 'urn:wardline:hl7-to-fhir', code: 'preview', display: 'Preview mapping from ' + (info.key || 'HL7 v2') + '. Review before production use.' }] }, type: msh ? 'message' : 'collection' };
    const hdr = [];
    if (msh) {
      const mh = entries[mhE].resource;
      const ev = cv(msh, 9, 0, 2), mt = cv(msh, 9, 0, 1);
      mh.eventCoding = clean({ system: ev ? V2('0003') : V2('0076'), code: ev || mt || 'unknown', display: [mt, ev, cv(msh, 9, 0, 3)].filter(Boolean).join('^') || undefined });
      L(mhE, 'eventCoding.code', S(msh, 9, 0, ev ? 2 : 1), ev ? 'trigger event in v2 table 0003 (IG MSG[Coding])' : 'message type used: there is no trigger event');
      L(mhE, 'eventCoding.display', S(msh, 9), 'message type, event and structure joined (IG)');
      const src = { name: cv(msh, 3, 0, 1) || undefined };
      const sh = oidOf(msh, 3, 0, 0);
      const uid3 = cv(msh, 3, 0, 2), typ3 = cv(msh, 3, 0, 3);
      if (uid3 && /^(ISO|UUID|DNS|URI)$/i.test(typ3)) { src.endpoint = (/^URI$/i.test(typ3) ? '' : 'urn:' + typ3.toLowerCase().replace('iso', 'oid') + ':') + uid3; L(mhE, 'source.endpoint', S(msh, 3, 0, 2), 'universal ID used as the endpoint (IG HD[MessageHeader.source-endpoint])'); }
      else { src._endpoint = { extension: [DAR] }; L(mhE, 'source._endpoint', S(msh, 3), 'no network address in MSH-3 or MSH-24: endpoint marked data-absent-reason unknown (IG)'); }
      if (src.name) L(mhE, 'source.name', S(msh, 3, 0, 1), 'namespace ID copied (IG)');
      mh.source = clean(src);
      const so = senderOrg(); if (so != null) { mh.sender = refOf(so); L(mhE, 'sender', S(msh, 4), 'reference to the sending facility Organization (IG)'); }
      if (fv(msh, 5) || fv(msh, 6)) {
        const dest = { name: cv(msh, 5, 0, 1) || undefined, _endpoint: { extension: [DAR] } };
        if (dest.name) L(mhE, 'destination[0].name', S(msh, 5, 0, 1), 'receiving application namespace copied (IG)');
        L(mhE, 'destination[0]._endpoint', S(msh, 5), 'no network address in MSH-5 or MSH-25: endpoint marked data-absent-reason unknown (IG)');
        const rn = cv(msh, 6, 0, 1); if (rn) { const re = organization(msh, 6, 0, '', { value: rn }, 'receiving facility (IG HD[Organization])', null, S(msh, 6, 0, 1)); dest.receiver = refOf(re); L(mhE, 'destination[0].receiver', S(msh, 6), 'reference to the receiving facility Organization (IG)'); }
        mh.destination = [clean(dest)];
      }
      const focus = entries.filter(x => /^(Patient|Encounter|DiagnosticReport|Immunization|Appointment|DocumentReference|MedicationRequest|ServiceRequest)$/.test(x.resource.resourceType)).slice(0, 6).map(x => ({ reference: x.fullUrl }));
      if (focus.length) mh.focus = focus;
      const ctl = fv(msh, 10); if (ctl) { bundle.identifier = { value: ctl }; hdr.push(['identifier.value', S(msh, 10), 'message control ID (IG MSH[Bundle]); the IG leaves the system to the implementer']); }
      const t = ts(msh, 7, 0, 1, 'instant'); if (t) { bundle.timestamp = t.v; hdr.push(['timestamp', S(msh, 7, 0, 1), t.how + ' (IG)']); }
      hdr.push(['type', S(msh, 9), 'message, because the source is a v2 message with an MSH (IG)']);
      if (fv(msh, 11) && fv(msh, 11) !== 'P') flag(msh, 11, 'ambiguous', 'MSH-11 is ' + fv(msh, 11) + ' (not production). Treat this bundle as test data.');
    }
    bundle.entry = entries.map(x => ({ fullUrl: x.fullUrl, resource: Object.assign({ resourceType: x.resource.resourceType, id: x.resource.id }, clean(x.resource)) }));
    bundle.entry.forEach(x => { if (x.resource.resourceType === 'RelatedPerson' && !x.resource.patient) x.resource.patient = { display: 'patient not identified in message' }; });
    hdr.forEach(([p, src, how]) => L(-1, p, src, how));

    // ---------- populated fields nobody mapped ----------
    const HANDLED = 'MSH EVN PID PD1 NK1 PV1 PV2 AL1 DG1 PR1 GT1 IN1 ORC OBR OBX NTE SPM RXA RXR RXE RXO TQ1 SCH AIS AIL AIP TXA'.split(' ');
    segs.forEach((seg, si) => {
      if (!HANDLED.includes(seg.id)) { flag(seg, 0, 'unmapped', seg.id + ' is not mapped by this tool' + (NOTE[seg.id] ? ': ' + NOTE[seg.id] : '.')); return; }
      for (let f = 1; f < seg.fields.length; f++) {
        if (!seg.fields[f] || !seg.fields[f].raw || seg.fields[f].raw === '""') continue;
        if (seg.id === 'MSH' && f <= 2) continue;
        if (seg.id === 'OBX' && f === 2) continue;
        if (used.has(si + ':' + f) || flags.some(x => x.si === si && x.f === f)) continue;
        if (isDoc && seg.id === 'OBX') continue;
        const k = seg.id + '-' + f;
        flag(seg, f, SPEC_FLAG[k] ? SPEC_FLAG[k][0] : 'unmapped', SPEC_FLAG[k] ? k + ': ' + SPEC_FLAG[k][1] : k + ' is populated but not mapped by this tool.');
      }
    });
    flags.sort((a, b) => a.si - b.si || a.f - b.f);
    return { bundle, links, flags, msg, info };
  }

  // Notes for populated fields the engine leaves out on purpose (shown as flags).
  const SPEC_FLAG = {
    'PID-1': ['ig', 'set ID orders PID segments in the message; it has no FHIR target (IG).'],
    'PID-10': ['ig', 'race has no element in base FHIR R4; national profiles carry it in an extension (IG leaves it to local requirements).'],
    'PID-22': ['ig', 'ethnic group has no element in base FHIR R4; national profiles carry it in an extension.'],
    'PID-6': ['ig', 'mother\'s maiden name goes in the patient-mothersMaidenName extension in the IG; not added here.'],
    'PID-17': ['ig', 'religion goes in the patient-religion extension in the IG; not added here.'],
    'PID-18': ['ig', 'patient account number maps to Account.identifier in the IG\'s PID[Account] map; this tool builds an Account only when GT1 is present.'],
    'PID-23': ['ig', 'birth place goes in the patient-birthPlace extension in the IG; not added here.'],
    'PID-33': ['ig', 'last update date has no target in the IG Patient map.'],
    'PD1-11': ['ig', 'publicity code has no Patient element in the IG map.'], 'PD1-12': ['ig', 'protection indicator is left for security labels in the IG (not yet mapped).'], 'PD1-13': ['ig', 'no target in the IG map.'], 'PD1-16': ['ig', 'immunization registry status has no target in the IG Patient map.'], 'PD1-17': ['ig', 'no target in the IG map.'], 'PD1-18': ['ig', 'no target in the IG map.'],
    'NK1-1': ['ig', 'set ID has no FHIR target.'],
    'PV1-1': ['ig', 'set ID has no FHIR target.'], 'PV1-18': ['ig', 'patient type has no target in the IG Encounter map.'], 'PV1-20': ['ig', 'financial class belongs to Account or Coverage, not Encounter.'], 'PV1-39': ['ig', 'servicing facility has no target in the IG Encounter map.'],
    'AL1-1': ['ig', 'set ID has no FHIR target.'], 'DG1-1': ['ig', 'set ID has no FHIR target.'], 'DG1-2': ['ig', 'coding method is backward compatible and redundant with DG1-3.3.'], 'PR1-1': ['ig', 'set ID has no FHIR target.'], 'PR1-2': ['ig', 'coding method is backward compatible and redundant with PR1-3.3.'],
    'GT1-1': ['own', 'set ID has no FHIR target.'], 'GT1-3': ['own', 'guarantor name is already the Patient\'s name when the relationship is SEL.'], 'GT1-5': ['own', 'address is already the Patient\'s when the relationship is SEL.'], 'GT1-6': ['own', 'phone is already the Patient\'s when the relationship is SEL.'], 'GT1-8': ['own', 'birth date is already the Patient\'s when the relationship is SEL.'], 'GT1-9': ['own', 'sex is already the Patient\'s when the relationship is SEL.'],
    'IN1-9': ['ig', 'group name has no target in the IG map.'], 'IN1-16': ['own', 'insured name is the Patient\'s when the relationship is SEL.'], 'IN1-18': ['own', 'insured birth date is the Patient\'s when the relationship is SEL.'],
    'ORC-1': ['ig', 'order control is the action of this message; the IG uses it for status only when ORC-5 is empty, and otherwise records it in an extension.'],
    'ORC-4': ['ig', 'placer group number becomes ServiceRequest.requisition in the IG; not added here.'],
    'OBR-1': ['ig', 'set ID has no FHIR target.'], 'OBR-2': ['own', 'placer number is taken from ORC-2 when both are present (IG).'], 'OBR-3': ['own', 'filler number is taken from ORC-3 when both are present (IG).'], 'OBR-16': ['own', 'ordering provider is taken from ORC-12 when both are present (IG).'], 'OBR-7': ['own', 'observation (collection) time. In a result it becomes the DiagnosticReport time; in an order it has no ServiceRequest element (SPM-17 carries the collection time).'], 'SPM-1': ['ig', 'set ID has no FHIR target.'],
    'OBX-1': ['ig', 'set ID has no FHIR target.'], 'OBX-15': ['ig', 'producer ID becomes a performer Organization in the IG; not added here.'], 'OBX-19': ['ig', 'analysis time goes in the observation-analysis-date-time extension in the IG; not added here.'],
    'NTE-1': ['ig', 'set ID has no FHIR target.'], 'TQ1-1': ['ig', 'set ID has no FHIR target.'], 'RXA-21': ['ig', 'action code A (add) or U (update) has no element; only D changes the status (to entered-in-error).'], 'NTE-2': ['ig', 'source of comment has no target in the IG note map.'],
    'RXA-1': ['ig', 'sub-ID counters have no FHIR target.'], 'RXA-2': ['ig', 'sub-ID counters have no FHIR target.'], 'RXA-4': ['ig', 'end of administration has no target in the IG Immunization map.'], 'RXA-11': ['ig', 'administered-at location becomes Immunization.location in the IG (RXA-27 in later versions); not added here.'],
    'SCH-6': ['ig', 'event reason has no target in the IG Appointment map.'], 'SCH-9': ['own', 'duration is taken from AIS-7 when present.'], 'SCH-10': ['ig', 'units of SCH-9; used only to check minutes.'], 'SCH-11': ['own', 'start and end are taken from the resource segments when they carry them.'],
    'AIS-1': ['ig', 'set ID has no FHIR target.'], 'AIS-2': ['ig', 'segment action code has no FHIR target.'], 'AIS-8': ['ig', 'units of AIS-7.'], 'AIS-10': ['own', 'filler status is taken from SCH-25 for the whole appointment.'], 'AIL-1': ['ig', 'set ID has no FHIR target.'], 'AIL-2': ['ig', 'segment action code has no FHIR target.'], 'AIP-1': ['ig', 'set ID has no FHIR target.'], 'AIP-2': ['ig', 'segment action code has no FHIR target.'],
    'AIL-6': ['own', 'start is taken from AIS-4 when present.'], 'AIP-6': ['own', 'start is taken from AIS-4 when present.'], 'AIL-9': ['own', 'durations are set once on the Appointment.'], 'AIP-9': ['own', 'durations are set once on the Appointment.'], 'AIL-10': ['ig', 'units of AIL-9.'], 'AIP-10': ['ig', 'units of AIP-9.'],
    'TXA-1': ['ig', 'set ID has no FHIR target.'], 'TXA-4': ['ig', 'activity time has no target in the IG map.'], 'TXA-5': ['own', 'used as the author only when TXA-9 is empty.'], 'TXA-7': ['ig', 'transcription time has no target in the IG map.'],
    'EVN-1': ['ig', 'backward compatible; the trigger event comes from MSH-9.2.'],
    'MSH-7': ['own', 'used as Bundle.timestamp when it has seconds and a time zone.'], 'MSH-11': ['ig', 'processing ID has no element in the IG MessageHeader map.'], 'MSH-12': ['ig', 'the v2 version has no FHIR target.'], 'MSH-15': ['ig', 'acknowledgment modes have no FHIR target.'], 'MSH-16': ['ig', 'acknowledgment modes have no FHIR target.'], 'MSH-21': ['ig', 'message profile has no target in the IG MessageHeader map.']
  };
  const NOTE = { BTS: 'batch trailers count messages and have no FHIR resource.', FTS: 'file trailers count batches and have no FHIR resource.', MRG: 'merges change Patient.link and identifiers on existing resources rather than creating new ones.', ROL: 'the IG maps ROL to Encounter participants or PractitionerRole; not covered here.', FT1: 'charges map to ChargeItem, which this tool does not build.', IN2: 'IN2 extends IN1 with fields that mostly have no Coverage element.', RXC: 'components belong to a Medication resource, which this tool does not build.', QPD: 'queries have no FHIR resource equivalent in a message bundle.', RCP: 'query response control has no FHIR resource.', BHS: 'batch headers frame messages and have no FHIR resource.', FHS: 'file headers frame batches and have no FHIR resource.', RGS: 'resource groups have no FHIR counterpart; their members become Appointment participants.', MSA: 'acknowledgments map to MessageHeader.response in a response message.', ERR: 'errors map to an OperationOutcome in a response message.' };

  // Mapping tables for the explorer and the reference pages: [field, FHIR element, how, basis]. basis: ig | own | ext | none
  const SPEC = {
    'PID>Patient': [
      ['PID-3', 'Patient.identifier', 'CX to Identifier: CX.1 value, CX.5 type (table 0203), CX.4 system when it holds an OID, otherwise assigner', 'ig'],
      ['PID-2, PID-4', 'Patient.identifier', 'same as PID-3; both are kept only for backward compatibility', 'ig'],
      ['PID-5', 'Patient.name', 'XPN to HumanName: XPN.1 family, XPN.2 and XPN.3 given, XPN.4 suffix, XPN.5 prefix, XPN.7 use through the NameType map (L official, D usual, M maiden)', 'ig'],
      ['PID-7', 'Patient.birthDate', 'timestamp to FHIR date (YYYY-MM-DD); a time of birth goes in the patient-birthTime extension', 'ig'],
      ['PID-8', 'Patient.gender', 'table 0001 through the AdministrativeSex map: F female, M male, O other, U unknown, A and N other', 'ig'],
      ['PID-10', '(extension)', 'race has no base R4 element; national profiles use an extension', 'ext'],
      ['PID-11', 'Patient.address', 'XAD to Address: XAD.1 and XAD.2 lines, XAD.3 city, XAD.4 state, XAD.5 postalCode, XAD.6 country, XAD.7 use or type', 'ig'],
      ['PID-13', 'Patient.telecom', 'XTN to ContactPoint; use home when XTN.2 is empty; email when XTN.3 is Internet', 'ig'],
      ['PID-14', 'Patient.telecom', 'XTN to ContactPoint; use work when XTN.2 is empty', 'ig'],
      ['PID-15', 'Patient.communication.language', 'CWE to CodeableConcept', 'ig'],
      ['PID-16', 'Patient.maritalStatus', 'translated through the MaritalStatus map to v3 codes (v2 A separated becomes v3 L)', 'ig'],
      ['PID-18', 'Account.identifier', 'mapped by the IG\'s separate PID[Account] map', 'ig'],
      ['PID-19', 'Patient.identifier', 'type SS, system http://hl7.org/fhir/sid/us-ssn', 'ig'],
      ['PID-22', '(extension)', 'ethnic group has no base R4 element', 'ext'],
      ['PID-24, PID-25', 'Patient.multipleBirth[x]', 'boolean from PID-24 only when PID-25 (birth order) is empty; otherwise the integer', 'ig'],
      ['PID-29', 'Patient.deceasedDateTime', 'timestamp to dateTime', 'ig'],
      ['PID-30', 'Patient.deceasedBoolean', 'Y true, N false; only when PID-29 is empty', 'ig']],
    'PD1>Patient': [
      ['PD1-3', 'Patient.generalPractitioner', 'XON to a referenced Organization (XON.1 name, XON.10 identifier)', 'ig'],
      ['PD1-4', 'Patient.generalPractitioner', 'XCN to a referenced Practitioner', 'ig'],
      ['PD1-6', '(extension)', 'handicap goes in the patient-disability extension', 'ext'],
      ['PD1-14', '(extension)', 'place of worship goes in an extension', 'ext'],
      ['PD1-1, PD1-2, PD1-7, PD1-8, PD1-11, PD1-12, PD1-16', '(none)', 'no Patient element in the IG map', 'none']],
    'NK1>RelatedPerson': [
      ['NK1-2', 'RelatedPerson.name', 'XPN to HumanName', 'ig'],
      ['NK1-3', 'RelatedPerson.relationship', 'table 0063 through the Relationship map (SPO to SPS, MTH to MTH, CHD to CHILD in v3 RoleCode)', 'ig'],
      ['NK1-4', 'RelatedPerson.address', 'XAD to Address', 'ig'],
      ['NK1-5', 'RelatedPerson.telecom', 'XTN to ContactPoint; use from XTN.2', 'ig'],
      ['NK1-6', 'RelatedPerson.telecom', 'XTN to ContactPoint, use work', 'ig'],
      ['NK1-7', 'RelatedPerson.relationship', 'contact role kept in v2 table 0131 (ContactRole map)', 'ig'],
      ['NK1-8, NK1-9', 'RelatedPerson.period', 'start and end dates', 'ig'],
      ['NK1-15', 'RelatedPerson.gender', 'AdministrativeSex map', 'ig'],
      ['NK1-16', 'RelatedPerson.birthDate', 'timestamp to date', 'ig'],
      ['(PID)', 'RelatedPerson.patient', 'reference to the Patient made from PID', 'ig']],
    'PV1>Encounter': [
      ['PV1-2', 'Encounter.class', 'PatientClass map: E EMER, I IMP, O AMB, P PRENC; others keep the v2 0004 code', 'ig'],
      ['PV1-2', 'Encounter.status', 'P planned, U unknown, others in-progress (when PV1-45 is empty)', 'ig'],
      ['PV1-3', 'Encounter.location', 'PL to Location; status active (planned when PV1-2 is P)', 'ig'],
      ['PV1-4', 'Encounter.type', 'admission type, table 0007', 'ig'],
      ['PV1-5', 'Encounter.hospitalization.preAdmissionIdentifier', 'CX to Identifier', 'ig'],
      ['PV1-6', 'Encounter.location', 'prior location, status completed', 'ig'],
      ['PV1-7, PV1-8, PV1-9, PV1-17', 'Encounter.participant', 'XCN to Practitioner with type ATND, REF, CON and ADM', 'ig'],
      ['PV1-10', 'Encounter.serviceType', 'hospital service, table 0069', 'ig'],
      ['PV1-14', 'Encounter.hospitalization.admitSource', 'CWE to CodeableConcept', 'ig'],
      ['PV1-19', 'Encounter.identifier', 'CX to Identifier, type VN', 'ig'],
      ['PV1-36', 'Encounter.hospitalization.dischargeDisposition', 'table 0112 code kept', 'ig'],
      ['PV1-44', 'Encounter.period.start', 'timestamp to dateTime', 'ig'],
      ['PV1-45', 'Encounter.period.end and status', 'discharge time; also sets status finished', 'ig'],
      ['MSH-9.2', 'Encounter.status', 'trigger-event map: A03 finished, A11 cancelled, A13 in-progress', 'ig'],
      ['PV2-3', 'Encounter.reasonCode', 'admit reason (IG PV2 map)', 'ig']],
    'OBX>Observation': [
      ['OBX-2', 'Observation.value[x] type', 'decides the type: NM valueQuantity, CWE valueCodeableConcept, ST/TX/FT valueString, SN quantity, ratio or range, DT/DTM valueDateTime, TM valueTime', 'ig'],
      ['OBX-3', 'Observation.code', 'CWE to CodeableConcept', 'ig'],
      ['OBX-4', '(extension)', 'sub-ID kept in a sub-identifier extension in the guide; grouping into hasMember or partOf is local practice and not applied by this tool', 'ext'],
      ['OBX-5', 'Observation.value[x]', 'as decided by OBX-2', 'ig'],
      ['OBX-6', 'value.unit, code, system', 'CWE to Quantity unit (UCUM when OBX-6.3 says so)', 'ig'],
      ['OBX-7', 'Observation.referenceRange', 'text always; low and high when the range parses', 'ig'],
      ['OBX-8', 'Observation.interpretation', 'v3 ObservationInterpretation (same codes)', 'ig'],
      ['OBX-11', 'Observation.status', 'C corrected, D and W entered-in-error, F final, P preliminary, X cancelled, A amended; N adds dataAbsentReason not-asked', 'ig'],
      ['OBX-14', 'Observation.effectiveDateTime', 'timestamp to dateTime', 'ig'],
      ['OBX-16', 'Observation.performer', 'responsible observer (IG via PractitionerRole)', 'ig'],
      ['OBX-17', 'Observation.method', 'CWE to CodeableConcept', 'ig'],
      ['OBX-19', '(extension)', 'analysis time: observation-analysis-date-time extension', 'ext'],
      ['NTE-3', 'Observation.note', 'comment after the OBX', 'ig']],
    'OBR>DiagnosticReport': [
      ['OBR-2, OBR-3', 'DiagnosticReport.identifier', 'placer and filler numbers (types PLAC, FILL) when ORC-2 and ORC-3 are empty', 'ig'],
      ['OBR-4', 'DiagnosticReport.code', 'CWE to CodeableConcept', 'ig'],
      ['OBR-7', 'DiagnosticReport.effective[x]', 'dateTime, or period start when OBR-8 is valued', 'ig'],
      ['OBR-8', 'DiagnosticReport.effectivePeriod.end', 'timestamp to dateTime', 'ig'],
      ['OBR-22', 'DiagnosticReport.issued', 'needs seconds and a time zone (instant)', 'ig'],
      ['OBR-24', 'DiagnosticReport.category', 'diagnostic service section, table 0074', 'ig'],
      ['OBR-25', 'DiagnosticReport.status', 'O, I and S registered, P preliminary, R partial, C corrected, F final, X cancelled; A has no target', 'ig'],
      ['OBR-32', 'DiagnosticReport.resultsInterpreter', 'NDL to PractitionerRole; not built by this tool', 'ig'],
      ['(OBX)', 'DiagnosticReport.result', 'references to the Observations in the group', 'ig']],
    'OBR>ServiceRequest': [
      ['OBR-2, OBR-3', 'ServiceRequest.identifier', 'types PLAC and FILL, when ORC-2 and ORC-3 are empty', 'ig'],
      ['OBR-4', 'ServiceRequest.code', 'CWE to CodeableConcept', 'ig'],
      ['OBR-5', 'ServiceRequest.priority', 'S stat, A asap, R routine', 'ig'],
      ['OBR-11', 'ServiceRequest.intent', 'G reflex-order, otherwise order', 'ig'],
      ['OBR-16', 'ServiceRequest.requester', 'XCN to Practitioner when ORC-12 is empty', 'ig'],
      ['OBR-27', 'ServiceRequest.occurrence[x]', 'TQ timing when no TQ1 or ORC-7', 'ig'],
      ['OBR-31', 'ServiceRequest.reasonCode', 'CWE to CodeableConcept', 'ig'],
      ['NTE-3', 'ServiceRequest.note', 'comment after the OBR', 'ig']],
    'ORC>ServiceRequest': [
      ['ORC-1', 'ServiceRequest.status', 'OrderControlCode map, only when ORC-5 is empty (NW active, CA active, DC revoked, OC revoked)', 'ig'],
      ['ORC-2', 'ServiceRequest.identifier', 'placer order number, type PLAC', 'ig'],
      ['ORC-3', 'ServiceRequest.identifier', 'filler order number, type FILL', 'ig'],
      ['ORC-4', 'ServiceRequest.requisition', 'placer group number, type PGN', 'ig'],
      ['ORC-5', 'ServiceRequest.status', 'OrderStatus map: CM completed, IP and SC active, CA, DC and RP revoked, HD on-hold, ER entered-in-error', 'ig'],
      ['ORC-9', 'ServiceRequest.authoredOn', 'only when ORC-1 is NW; otherwise an extension', 'ig'],
      ['ORC-12', 'ServiceRequest.requester', 'XCN to Practitioner (the guide routes it through PractitionerRole.practitioner; this tool references the Practitioner directly)', 'ig'],
      ['ORC-21', 'requester organization', 'XON to Organization via PractitionerRole', 'ig'],
      ['(always)', 'ServiceRequest.intent', 'order', 'ig']],
    'AL1>AllergyIntolerance': [
      ['AL1-2', 'AllergyIntolerance.category', 'DA medication, FA food, EA, PA and LA environment, AA biologic; MA and MC have no target', 'ig'],
      ['AL1-3', 'AllergyIntolerance.code', 'CWE to CodeableConcept', 'ig'],
      ['AL1-4', 'AllergyIntolerance.criticality', 'SV high, MI low when severity is used as criticality; otherwise reaction.severity', 'ig'],
      ['AL1-5', 'AllergyIntolerance.reaction.manifestation.text', 'one text per repetition', 'ig'],
      ['AL1-6', 'AllergyIntolerance.onsetDateTime', 'identification date', 'ig'],
      ['(always)', 'AllergyIntolerance.clinicalStatus', 'active assigned', 'ig']],
    'DG1>Condition': [
      ['DG1-3', 'Condition.code', 'CWE to CodeableConcept', 'ig'],
      ['DG1-4', 'Condition.code.text', 'description, when the code has none', 'ig'],
      ['DG1-5', 'Condition.onsetDateTime', 'diagnosis date and time', 'ig'],
      ['DG1-6', 'Encounter.diagnosis.use', 'A becomes AD (admission diagnosis); W and F have no target', 'ig'],
      ['DG1-15', 'Encounter.diagnosis.rank', 'priority (IG DG1[Encounter] map)', 'ig'],
      ['DG1-16', 'Condition.asserter', 'XCN to Practitioner', 'ig'],
      ['DG1-19', 'Condition.recordedDate', 'attestation time', 'ig'],
      ['DG1-21', 'Condition.verificationStatus', 'D becomes entered-in-error', 'ig'],
      ['(always)', 'Condition.category', 'encounter-diagnosis', 'own']],
    'IN1>Coverage': [
      ['IN1-2', 'Coverage.identifier', 'plan ID as an identifier', 'ig'],
      ['IN1-4', 'Coverage.payor', 'XON to a referenced Organization (insurance company name)', 'ig'],
      ['IN1-3', 'payor Organization.identifier', 'insurance company ID added to the payor Organization; the guide gives IN1-3 no target', 'own'],
      ['IN1-8', 'Coverage.class (group)', 'group number; the IG gives no target', 'own'],
      ['IN1-12, IN1-13', 'Coverage.period', 'plan effective and expiration dates', 'ig'],
      ['IN1-15', 'Coverage.type', 'plan type', 'ig'],
      ['IN1-16', 'Coverage.subscriber', 'RelatedPerson, or the Patient when IN1-17 is SEL', 'ig'],
      ['IN1-17', 'Coverage.relationship (first coding)', 'inverted, because IN1-17 is the insured\'s relationship to the patient and the R4 codes give the patient\'s relationship to the subscriber: SEL self, SPO spouse, CHD parent, MTH, FTH and PAR child, others other; subscriber-relationship codes expected by the extensible R4 binding', 'own'],
      ['IN1-17', 'Coverage.relationship (second coding)', 'IG Relationship map to v3 RoleCode (SEL to ONESELF), as published; it keeps the v2 direction', 'ig'],
      ['IN1-36', '(none)', 'policy number has no target in the IG map', 'none'],
      ['IN1-49', 'Coverage.subscriberId', 'member ID; the IG uses an identifier extension', 'own'],
      ['IN1-1', 'Coverage.order', 'position of the IN1 segment taken as coverage order (an interface agreement, not a v2 rule)', 'own'],
      ['(always)', 'Coverage.status, beneficiary', 'active assumed; the Patient', 'own']],
    'GT1>Account': [
      ['GT1-3', 'RelatedPerson.name', 'guarantor name, when the guarantor is not the patient', 'own'],
      ['GT1-5, GT1-6', 'RelatedPerson.address, telecom', 'when the guarantor is not the patient', 'own'],
      ['GT1-11', 'Account.guarantor.party', 'SEL: the Patient; otherwise a RelatedPerson', 'own'],
      ['GT1-13, GT1-14', 'Account.guarantor.period', 'begin and end dates', 'own'],
      ['GT1-15', '(order)', 'priority has no element; guarantor order is used', 'own'],
      ['GT1-22', 'Account.guarantor.onHold', 'billing hold Y/N', 'own'],
      ['PID-18', 'Account.identifier', 'patient account number (IG PID[Account])', 'ig']],
    'PR1>Procedure': [
      ['PR1-3', 'Procedure.code', 'CNE to CodeableConcept', 'ig'],
      ['PR1-4', 'Procedure.code.text', 'description, when PR1-3 has no text', 'ig'],
      ['PR1-5', 'Procedure.performedDateTime', 'performed time (a period when PR1-7 minutes are given)', 'ig'],
      ['PR1-6', 'Procedure.category', 'functional type', 'ig'],
      ['PR1-8', 'Procedure.performer', 'function SNOMED CT 88189002 anesthesiologist', 'ig'],
      ['PR1-11', 'Procedure.performer', 'function SNOMED CT 304292004 surgeon', 'ig'],
      ['PR1-12', 'Procedure.performer', 'practitioner without a function', 'ig'],
      ['PR1-15', 'Procedure.reasonCode', 'associated diagnosis', 'ig'],
      ['PR1-19', 'Procedure.identifier', 'procedure identifier', 'ig'],
      ['(always)', 'Procedure.status', 'from the message context; completed assumed here', 'own']],
    'RXA>Immunization': [
      ['RXA-3', 'Immunization.occurrenceDateTime', 'administration time', 'ig'],
      ['RXA-5', 'Immunization.vaccineCode', 'CVX code to CodeableConcept', 'ig'],
      ['RXA-6, RXA-7', 'Immunization.doseQuantity', 'amount and units; an amount of 999 means unknown (immunization guide convention, not the v2-to-FHIR guide) and is left out', 'ig'],
      ['RXA-9', 'primarySource, reportOrigin', '00 true, 01 to 08 false with the origin code', 'own'],
      ['RXA-10', 'Immunization.performer', 'Practitioner with function AP', 'ig'],
      ['RXA-15', 'Immunization.lotNumber', 'copied', 'ig'],
      ['RXA-16', 'Immunization.expirationDate', 'timestamp to date', 'ig'],
      ['RXA-17', 'Immunization.manufacturer', 'MVX code to Organization', 'ig'],
      ['RXA-18', 'Immunization.statusReason', 'refusal reason', 'ig'],
      ['RXA-19', 'Immunization.reasonCode', 'indication', 'ig'],
      ['RXA-20', 'Immunization.status', 'CP and PA completed, RE and NA not-done, empty completed', 'ig'],
      ['RXA-21', 'Immunization.status', 'D entered-in-error', 'ig'],
      ['RXA-22', 'Immunization.recorded', 'when RXA-21 is A', 'ig'],
      ['RXR-1, RXR-2', 'Immunization.route, site', 'route table 0162, site table 0163', 'ig']],
    'RXE>MedicationRequest': [
      ['RXE-2', 'MedicationRequest.medicationCodeableConcept', 'give code; the IG\'s RXO map builds a Medication resource', 'own'],
      ['RXE-3, RXE-4', 'dosageInstruction.doseAndRate.dose[x]', 'a quantity, or a range when RXE-4 is valued', 'own'],
      ['RXE-5', 'dose unit, code, system', 'give units (UCUM when component 3 says so)', 'own'],
      ['RXE-6', '(none)', 'dosage form is dropped because the medication is kept inline; a contained Medication would keep it in Medication.form', 'own'],
      ['RXE-10, RXE-11', 'dispenseRequest.quantity', 'dispense amount and units', 'own'],
      ['RXE-12', 'dispenseRequest.numberOfRepeatsAllowed', 'number of refills', 'own'],
      ['RXE-15', 'MedicationRequest.identifier', 'prescription number', 'own'],
      ['ORC-1, ORC-5', 'MedicationRequest.status', 'order status mapped as for ServiceRequest', 'own'],
      ['TQ1-3, TQ1-7, TQ1-8', 'dosageInstruction.timing', 'repeat pattern and bounds', 'own'],
      ['RXR-1', 'dosageInstruction.route', 'route', 'ig']],
    'SCH>Appointment': [
      ['SCH-1, SCH-2', 'Appointment.identifier', 'placer and filler appointment IDs', 'ig'],
      ['SCH-7', 'Appointment.reasonCode', 'appointment reason (table 0276)', 'ig'],
      ['SCH-8', 'Appointment.appointmentType', 'appointment type (table 0277)', 'ig'],
      ['SCH-9', 'Appointment.minutesDuration', 'when SCH-10 is minutes', 'ig'],
      ['SCH-11', 'Appointment.start, end', 'TQ components 4 and 5', 'ig'],
      ['SCH-12, SCH-16, SCH-20', 'Appointment.participant', 'Practitioners with their roles', 'ig'],
      ['SCH-25', 'Appointment.status', 'Booked booked, Complete fulfilled, Noshow noshow, Started checked-in, Cancelled cancelled, Deleted entered-in-error', 'ig'],
      ['AIS-3', 'Appointment.serviceType', 'service', 'ig'],
      ['AIS-4, AIS-7', 'Appointment.start, minutesDuration', 'service start and duration, used for the whole appointment (the guide maps them to participant.period start and end)', 'own'],
      ['AIL-3', 'Appointment.participant', 'Location', 'ig'],
      ['AIP-3, AIP-4', 'Appointment.participant', 'Practitioner and type', 'ig']],
    'TXA>DocumentReference': [
      ['TXA-2', 'DocumentReference.type', 'document type, table 0270', 'ig'],
      ['TXA-3', 'content.attachment.contentType', 'text/plain; the guide uses application/text for TX and text/hl7v2 for FT, and text/plain is the registered type', 'own'],
      ['TXA-6', 'DocumentReference.date', 'origination time (an instant)', 'ig'],
      ['TXA-9', 'DocumentReference.author', 'originator Practitioner', 'ig'],
      ['TXA-5', 'DocumentReference.author', 'primary activity provider, used only when TXA-9 is empty', 'own'],
      ['TXA-10', 'DocumentReference.authenticator', 'authenticator Practitioner', 'ig'],
      ['TXA-12', 'DocumentReference.masterIdentifier', 'unique document number', 'ig'],
      ['TXA-16', 'DocumentReference.identifier', 'file name', 'ig'],
      ['TXA-17', 'DocumentReference.docStatus', 'AU and LA final, DI, IP and others preliminary', 'own'],
      ['TXA-18', 'DocumentReference.securityLabel', 'confidentiality status', 'ig'],
      ['TXA-19', 'DocumentReference.status', 'AV current (IG)', 'ig'],
      ['TXA-19', 'DocumentReference.status', 'CA entered-in-error, OB superseded, UN current, each with the v2 value in the alternate-codes extension; the guide gives no status for them', 'own'],
      ['OBX-5', 'content.attachment.data', 'TX lines joined and base64 encoded', 'ig']],
    'MSH>MessageHeader': [
      ['MSH-3', 'MessageHeader.source', 'namespace to name; universal ID to endpoint, or data-absent-reason', 'ig'],
      ['MSH-4', 'MessageHeader.sender', 'Organization from the HD', 'ig'],
      ['MSH-5', 'MessageHeader.destination.name', 'receiving application (simplified: the guide uses name only when MSH-25 is valued, otherwise the endpoint, plus destination.target as a Device)', 'ig'],
      ['MSH-6', 'MessageHeader.destination.receiver', 'Organization from the HD', 'ig'],
      ['MSH-7', 'Bundle.timestamp', 'needs seconds and a time zone', 'ig'],
      ['MSH-9', 'MessageHeader.eventCoding', 'MSH-9.2 code in table 0003; display joins the three parts', 'ig'],
      ['MSH-10', 'Bundle.identifier.value', 'message control ID', 'ig'],
      ['MSH-19', 'MessageHeader.language', 'principal language', 'ig'],
      ['(always)', 'Bundle.type', 'message, with the MessageHeader first', 'ig']],
    'EVN>Provenance': [
      ['EVN-2', 'Provenance.recorded', 'recorded time (an instant: seconds and time zone)', 'ig'],
      ['EVN-4', 'Provenance.reason', 'event reason, table 0062', 'ig'],
      ['EVN-5', 'Provenance.agent.who', 'operator Practitioner', 'ig'],
      ['EVN-6', 'Provenance.occurredDateTime', 'when the event happened', 'ig'],
      ['EVN-7', 'Provenance.location', 'event facility as a Location', 'ig'],
      ['MSH-9.2', 'Provenance.activity', 'trigger event', 'ig'],
      ['(always)', 'Provenance.target', 'the resources the event created or changed', 'own']],
    'SPM>Specimen': [
      ['SPM-2', 'Specimen.identifier', 'placer and filler assigned IDs', 'ig'],
      ['SPM-4', 'Specimen.type', 'specimen type', 'ig'],
      ['SPM-6', 'Specimen.container.additive', 'additives', 'ig'],
      ['SPM-7', 'Specimen.collection.method', 'collection method', 'ig'],
      ['SPM-8', 'Specimen.collection.bodySite', 'source site', 'ig'],
      ['SPM-12', 'Specimen.collection.quantity', 'CQ to Quantity', 'ig'],
      ['SPM-14', 'Specimen.note', 'description', 'ig'],
      ['SPM-17', 'Specimen.collection.collected[x]', 'dateTime, or a period when the end is valued', 'ig'],
      ['SPM-18', 'Specimen.receivedTime', 'received time', 'ig'],
      ['SPM-20', 'Specimen.status', 'Y available, N unavailable', 'ig'],
      ['SPM-24', 'Specimen.condition', 'specimen condition', 'ig'],
      ['SPM-27', 'Specimen.container.type', 'container type', 'ig']],
    'NTE>Annotation': [
      ['NTE-3', 'note.text', 'comment, on the resource made from the segment before the NTE', 'ig'],
      ['NTE-5', 'note.authorReference', 'entered by (v2.6 and later)', 'ig'],
      ['NTE-6', 'note.time', 'entered time (v2.6 and later)', 'ig'],
      ['NTE-2', '(none)', 'source of comment has no target', 'none'],
      ['NTE-4', '(none)', 'comment type has no target in the note maps', 'none']]
  };

  const api = { map, toBundle: raw => { const r = map(raw); return r ? r.bundle : null; }, SPEC };
  export default api;
