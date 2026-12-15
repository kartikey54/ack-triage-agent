// HL7 v2 structural scan. Field numbers follow HL7 v2.5.1 (PID, NK1, GT1, IN1, MRG, PV1, OBX, OBR, DG1, NTE).
// Offsets are into the raw message, so findings can be highlighted and redacted in place.

import { citation } from './categories.js';
import { detectText, refParts } from './text.js';
import { isValidDate, ageAt, zip3Info, zipIsIdentifying } from './validators.js';

// Data-type handlers decide which components carry the identifier.
//   CX: component 1 (ID); type is refined by component 5 (identifier type code, HL7 table 0203) in every CX field.
//   XPN: components 1-3 (family, given, middle). XAD: 1 street, 2 other designation, 3 city, 5 ZIP, 8 other geographic, 9 county.
//   XTN: 1 (legacy number), 4 email, 5-8 (country, area, local, extension). TS/DT: component 1.
//   XON: component 1 (organization name, used here for employers). DLN: component 1. ST/IS: whole field.
const R = (cat, type, dt, conf = 0.95, extra = {}) => Object.assign({ cat, type, dt, conf }, extra);
export const HL7_RULES = {
  PID: {
    2: R('H', 'mrn', 'CX'), 3: R('H', 'mrn', 'CX'), 4: R('H', 'mrn', 'CX'), 5: R('A', 'name', 'XPN'), 6: R('A', 'name', 'XPN'),
    7: R('C', 'date', 'TS', 0.95, { birth: true }), 9: R('A', 'name', 'XPN'), 11: R('B', 'address', 'XAD'), 12: R('B', 'city', 'ST', 0.9),
    13: R('D', 'phone', 'XTN'), 14: R('D', 'phone', 'XTN'), 18: R('J', 'account_number', 'CX'), 19: R('G', 'ssn', 'ST'),
    20: R('K', 'license_number', 'DLN'), 21: R('R', 'identifier', 'CX', 0.9), 23: R('B', 'city', 'ST', 0.8), 29: R('C', 'date', 'TS'),
  },
  NK1: {
    2: R('A', 'name', 'XPN'), 4: R('B', 'address', 'XAD'), 5: R('D', 'phone', 'XTN'), 6: R('D', 'phone', 'XTN'), 12: R('R', 'employee_id', 'CX', 0.85),
    13: R('A', 'name', 'XON', 0.7), 16: R('C', 'date', 'TS', 0.95, { birth: true }), 26: R('A', 'name', 'XPN'), 30: R('A', 'name', 'XPN'),
    31: R('D', 'phone', 'XTN'), 32: R('B', 'address', 'XAD'), 33: R('R', 'identifier', 'CX', 0.9), 37: R('G', 'ssn', 'ST'), 38: R('B', 'city', 'ST', 0.8),
  },
  GT1: {
    2: R('J', 'account_number', 'CX', 0.9), 3: R('A', 'name', 'XPN'), 4: R('A', 'name', 'XPN'), 5: R('B', 'address', 'XAD'), 6: R('D', 'phone', 'XTN'),
    7: R('D', 'phone', 'XTN'), 8: R('C', 'date', 'TS', 0.95, { birth: true }), 12: R('G', 'ssn', 'ST'), 16: R('A', 'name', 'XPN', 0.8),
    17: R('B', 'address', 'XAD'), 18: R('D', 'phone', 'XTN'), 19: R('R', 'employee_id', 'CX', 0.85), 21: R('A', 'name', 'XON', 0.7),
    24: R('C', 'date', 'TS'), 29: R('R', 'identifier', 'CX', 0.8), 42: R('A', 'name', 'XPN'), 45: R('A', 'name', 'XPN'), 46: R('D', 'phone', 'XTN'),
    51: R('A', 'name', 'XON', 0.7), 56: R('B', 'city', 'ST', 0.8),
  },
  IN1: {
    11: R('A', 'name', 'XON', 0.7), 16: R('A', 'name', 'XPN'), 18: R('C', 'date', 'TS', 0.95, { birth: true }), 19: R('B', 'address', 'XAD'),
    36: R('I', 'health_plan_id', 'ST'), 44: R('B', 'address', 'XAD'), 49: R('I', 'health_plan_id', 'CX'), 52: R('B', 'city', 'ST', 0.8),
  },
  MRG: { 1: R('H', 'mrn', 'CX'), 2: R('H', 'mrn', 'CX'), 3: R('J', 'account_number', 'CX'), 4: R('H', 'mrn', 'CX'), 5: R('R', 'visit_number', 'CX', 0.85), 6: R('R', 'visit_number', 'CX', 0.85), 7: R('A', 'name', 'XPN') },
  PV1: { 5: R('R', 'visit_number', 'CX', 0.8), 19: R('R', 'visit_number', 'CX', 0.85), 44: R('C', 'date', 'TS'), 45: R('C', 'date', 'TS'), 50: R('R', 'visit_number', 'CX', 0.85) },
  OBR: { 7: R('C', 'date', 'TS', 0.85), 8: R('C', 'date', 'TS', 0.85) },
  OBX: { 14: R('C', 'date', 'TS', 0.85) },
  DG1: { 5: R('C', 'date', 'TS', 0.85) },
};

// HL7 table 0203 identifier type codes mapped to Safe Harbor categories.
const CX_TYPES = {
  SS: ['ssn', 'G'], MR: ['mrn', 'H'], PI: ['mrn', 'H'], PT: ['mrn', 'H'], PN: ['mrn', 'H'], MB: ['health_plan_id', 'I'], MA: ['health_plan_id', 'I'],
  MC: ['health_plan_id', 'I'], SN: ['health_plan_id', 'I'], DL: ['license_number', 'K'], PPN: ['license_number', 'K'], AN: ['account_number', 'J'],
  VN: ['visit_number', 'R'], NPI: ['npi', 'R'], NI: ['identifier', 'R'],
};

const TEXT_TYPES = new Set(['TX', 'FT', 'ST']);

/** Split `s` (which starts at absolute offset `base`) on `sep`, keeping offsets. */
function splitPos(s, sep, base) {
  const out = [];
  let start = 0;
  for (let i = 0; i <= s.length; i++) {
    if (i === s.length || s[i] === sep) { out.push({ v: s.slice(start, i), start: base + start, end: base + i }); start = i + 1; }
  }
  return out;
}

/** Parse an HL7 v2 message into segments with absolute offsets. Accepts CR, LF or CRLF segment endings and MLLP framing. */
export function parseHl7(message) {
  const src = String(message == null ? '' : message);
  const segs = [];
  let enc = { field: '|', comp: '^', rep: '~', esc: '\\', sub: '&' };
  const re = /[^\r\n]+/g;
  let m;
  while ((m = re.exec(src))) {
    let line = m[0], off = m.index;
    const lead = /^[\x0b\s]+/.exec(line);
    if (lead) { line = line.slice(lead[0].length); off += lead[0].length; }
    line = line.replace(/[\x1c\s]+$/, '');
    if (!line) continue;
    const id = line.slice(0, 3);
    if (id === 'MSH' || id === 'BHS' || id === 'FHS') {
      const f = line[3] || '|', e = line.slice(4, 8);
      enc = { field: f, comp: e[0] || '^', rep: e[1] || '~', esc: e[2] || '\\', sub: e[3] || '&' };
    }
    const parts = splitPos(line, enc.field, off);
    // For MSH, field 1 is the separator itself, so field n is parts[n-1]; for other segments field n is parts[n].
    const fields = id === 'MSH' ? [parts[0], { v: enc.field, start: off + 3, end: off + 4 }].concat(parts.slice(1)) : parts;
    segs.push({ id, fields, start: off, line: segs.length + 1 });
  }
  return { segments: segs, enc, src };
}

/**
 * Scan an HL7 v2 message. Findings carry `field` (e.g. PID-5.1, PID-3[2].1), `segment`, `line` and offsets into the message.
 */
export function detectHl7(message, opts = {}) {
  const { segments, enc, src } = parseHl7(message);
  const ref = refParts(opts.referenceDate);
  const out = [];
  const emit = (seg, fieldNo, rep, comp, part, type, cat, conf, rule, extra) => {
    if (!part || !part.v || part.v === '""') return;
    const field = `${seg.id}-${fieldNo}${rep > 1 ? `[${rep}]` : ''}${comp ? `.${comp}` : ''}`;
    out.push(Object.assign({
      type, category: cat, start: part.start, end: part.end, match: src.slice(part.start, part.end), confidence: conf,
      rule: `hl7-${seg.id}-${fieldNo}${rule ? `-${rule}` : ''} [${citation(cat)}]`, field, segment: seg.id, line: seg.line,
    }, extra || {}));
  };
  const span = (a, b) => ({ v: src.slice(a.start, b.end), start: a.start, end: b.end });

  for (const seg of segments) {
    const rules = HL7_RULES[seg.id] || {};
    for (const [no, rule] of Object.entries(rules)) {
      const f = seg.fields[+no];
      if (!f || !f.v) continue;
      splitPos(f.v, enc.rep, f.start).forEach((r, ri) => {
        const rep = ri + 1;
        if (!r.v) return;
        const comps = splitPos(r.v, enc.comp, r.start);
        const C = (n) => comps[n - 1];
        const base = [seg, no, rep];
        switch (rule.dt) {
          case 'CX': {
            let { type } = rule, cat = rule.cat;
            const code = (C(5) && C(5).v || '').toUpperCase();
            if (CX_TYPES[code]) [type, cat] = CX_TYPES[code];
            emit(...base, 1, C(1), type, cat, rule.conf, `cx${code ? `-${code}` : ''}`);
            break;
          }
          case 'XPN': [1, 2, 3].forEach((n) => emit(...base, n, C(n), 'name', rule.cat, rule.conf)); break;
          case 'XON': case 'DLN': emit(...base, 1, C(1), rule.type, rule.cat, rule.conf); break;
          case 'XAD':
            emit(...base, 1, C(1), 'street_address', 'B', rule.conf);
            emit(...base, 2, C(2), 'street_address', 'B', rule.conf);
            emit(...base, 3, C(3), 'city', 'B', rule.conf);
            if (C(5) && C(5).v && zipIsIdentifying(C(5).v, opts.restrictedZip3)) emit(...base, 5, C(5), 'zip', 'B', rule.conf, null, { zip3: zip3Info(C(5).v, opts.restrictedZip3) });
            emit(...base, 8, C(8), 'city', 'B', rule.conf * 0.9);
            emit(...base, 9, C(9), 'city', 'B', rule.conf);
            break;
          case 'XTN': {
            const use = (C(2) && C(2).v || '').toUpperCase(), equip = (C(3) && C(3).v || '').toUpperCase();
            const isFax = equip === 'FX', isMail = equip === 'INTERNET' || equip === 'X.400' || use === 'NET';
            const [pt, pc] = isFax ? ['fax', 'E'] : ['phone', 'D'];
            if (C(1) && C(1).v && !(isMail && /@/.test(C(1).v))) emit(...base, 1, C(1), pt, pc, rule.conf);
            else if (C(1) && /@/.test(C(1).v)) emit(...base, 1, C(1), 'email', 'F', rule.conf);
            if (C(4) && C(4).v) emit(...base, 4, C(4), 'email', 'F', rule.conf);
            const nums = [5, 6, 7, 8].map(C).filter((c) => c && c.v);
            if (nums.length) emit(...base, nums.length === 1 ? [5, 6, 7, 8].find((n) => C(n) === nums[0]) : 0, span(nums[0], nums[nums.length - 1]), pt, pc, rule.conf);
            break;
          }
          case 'TS': {
            const c1 = C(1);
            const m = c1 && /^(\d{4})(\d{2})?(\d{2})?/.exec(c1.v);
            if (!m) break;
            const y = +m[1], mo = m[2] ? +m[2] : null, d = m[3] ? +m[3] : null;
            if (mo && d && !isValidDate(y, mo, d)) break;
            if (mo && (mo < 1 || mo > 12)) break;
            const extra = { parts: { y, m: mo || undefined, d: d || undefined } };
            if (rule.birth) { extra.dateRole = 'birth'; if (ageAt({ y, m: mo || 12, d: d || 31 }, ref) > 89) extra.ageOver89 = true; }
            if (!mo && !extra.ageOver89) break;
            emit(...base, comps.length > 1 ? 1 : 0, c1, 'date', 'C', rule.conf, null, extra);
            break;
          }
          default: emit(...base, 0, r, rule.type, rule.cat, rule.conf);
        }
      });
    }
    // Free text: OBX-5 when OBX-2 is TX, FT or ST, and NTE-3. Images in OBX-5 (ED with type IM, or RP pointers to images).
    const freeText = (f, fieldNo) => {
      if (!f || !f.v) return;
      for (const x of detectText(f.v, opts)) {
        out.push(Object.assign({}, x, { start: f.start + x.start, end: f.start + x.end, field: `${seg.id}-${fieldNo}`, segment: seg.id, line: seg.line, rule: x.rule.replace(' [', ' in free text [') }));
      }
    };
    if (seg.id === 'OBX') {
      const vt = (seg.fields[2] && seg.fields[2].v || '').toUpperCase();
      if (TEXT_TYPES.has(vt)) freeText(seg.fields[5], 5);
      const v5 = seg.fields[5];
      if (v5 && v5.v && (vt === 'ED' || vt === 'RP')) {
        const c = v5.v.split(enc.comp);
        if ((vt === 'ED' && /^IM(AGE)?$/i.test(c[1] || '')) || (vt === 'RP' && /^IM(AGE)?$/i.test(c[2] || ''))) {
          emit(seg, 5, 1, 0, v5, 'image', 'Q', 0.6, null);
        }
      }
    }
    if (seg.id === 'NTE') freeText(seg.fields[3], 3);
  }
  return out;
}
