import D from './dict.js';
/* HL7 v2 Inspector engine. Pure functions, no network, no storage.
   Works in the browser (window.HL7) and in Node (require). */
  

  // ---------- parsing ----------
  function normalize(raw) {
    const notes = [];
    let text = String(raw || '');
    if (/[\x0b\x1c]/.test(text)) { notes.push('mllp'); text = text.replace(/[\x0b\x1c]/g, ''); }
    const hasCR = /\r(?!\n)/.test(text), hasCRLF = /\r\n/.test(text), hasLF = /(^|[^\r])\n/.test(text);
    const ending = hasCRLF ? 'CRLF' : (hasLF && !hasCR ? 'LF' : (hasCR && !hasLF ? 'CR' : (hasCR || hasLF ? 'mixed' : 'none')));
    let lines = text.split(/\r\n|\r|\n/);
    const blank = lines.filter(l => !l.trim()).length;
    const trailingWs = lines.some(l => l.trim() && /[ \t]+$/.test(l));
    lines = lines.map(l => l.replace(/^[ \t]+|[ \t]+$/g, '')).filter(l => l.length);
    return { lines, ending, blank, trailingWs, notes };
  }

  function unescape(v, enc) {
    if (!v || v.indexOf(enc.esc) < 0) return v;
    const e = enc.esc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return v.replace(new RegExp(e + '(F|S|T|R|E|\\.br|X[0-9A-Fa-f]+|H|N)' + e, 'g'), (m, c) => {
      if (c === 'F') return enc.field; if (c === 'S') return enc.comp; if (c === 'T') return enc.sub;
      if (c === 'R') return enc.rep; if (c === 'E') return enc.esc; if (c === '.br') return '\n';
      if (c[0] === 'X') { try { return c.slice(1).match(/../g).map(h => String.fromCharCode(parseInt(h, 16))).join(''); } catch (_) { return m; } }
      return '';
    });
  }

  function parse(raw) {
    const n = normalize(raw);
    const out = { segments: [], enc: null, ending: n.ending, meta: n, error: null };
    if (!n.lines.length) { out.error = 'empty'; return out; }
    const first = n.lines[0];
    if (first.slice(0, 3) !== 'MSH' && first.slice(0, 3) !== 'FHS' && first.slice(0, 3) !== 'BHS') { out.error = 'nomsh'; }
    const mshLine = n.lines.find(l => l.slice(0, 3) === 'MSH') || first;
    const fs = mshLine.charAt(3) || '|';
    const ec = mshLine.slice(4, 8).split(fs)[0] || '^~\\&';
    const enc = { field: fs, comp: ec[0] || '^', rep: ec[1] || '~', esc: ec[2] || '\\', sub: ec[3] || '&', raw: ec };
    out.enc = enc;
    let offset = 0;
    n.lines.forEach((line, i) => {
      const id = line.slice(0, 3);
      const parts = line.split(enc.field);
      let fields; // fields[k] = value of SEG-k (1-based); fields[0] = id
      if (id === 'MSH' || id === 'FHS' || id === 'BHS') {
        fields = [id, enc.field, parts[1] || ''].concat(parts.slice(2));
      } else fields = parts;
      const seg = { id, line: i + 1, raw: line, fields: [] };
      for (let k = 1; k < fields.length; k++) {
        const value = fields[k];
        const isEnc = (id === 'MSH' || id === 'FHS' || id === 'BHS') && (k === 1 || k === 2);
        const reps = isEnc ? [value] : value.split(enc.rep);
        seg.fields[k] = {
          raw: value,
          reps: reps.map(r => isEnc ? [[r]] : r.split(enc.comp).map(c => c.split(enc.sub)))
        };
      }
      out.segments.push(seg);
      offset += line.length + 1;
    });
    return out;
  }

  // Accessors. path like 'PID-3.1' or 'PID-5'. Returns unescaped string of first repetition.
  function val(msg, segOrId, f, c, s, rep) {
    const seg = typeof segOrId === 'string' ? msg.segments.find(x => x.id === segOrId) : segOrId;
    if (!seg || !seg.fields[f]) return '';
    if (seg.id === 'MSH' && f <= 2) return seg.fields[f].raw;
    const r = seg.fields[f].reps[rep || 0]; if (!r) return '';
    if (!c) return unescape(seg.fields[f].reps.length && seg.fields[f].raw.split(msg.enc.rep)[rep || 0] || '', msg.enc);
    const comp = r[c - 1]; if (!comp) return '';
    return unescape(comp[(s || 1) - 1] || '', msg.enc);
  }
  function reps(seg, f) { return seg && seg.fields[f] ? seg.fields[f].reps : []; }
  function comp(msg, rep, c, s) { const x = rep && rep[c - 1]; return x ? unescape(x[(s || 1) - 1] || '', msg.enc) : ''; }
  function all(msg, id) { return msg.segments.filter(s => s.id === id); }

  function messageInfo(msg) {
    const t = val(msg, 'MSH', 9, 1), e = val(msg, 'MSH', 9, 2), st = val(msg, 'MSH', 9, 3);
    const key = t + (e ? '^' + e : '');
    return { type: t, event: e, structure: st, key, def: D.EVENTS[key] || D.EVENTS[t] || null, version: val(msg, 'MSH', 12, 1), control: val(msg, 'MSH', 10) };
  }

  // ---------- validation ----------
  const TS_RE = /^(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2}(\.\d{1,4})?)?([+-]\d{4})?$/;
  function checkTS(v) {
    const m = TS_RE.exec(v); if (!m) return false;
    if (m[2] && (+m[2] < 1 || +m[2] > 12)) return false;
    if (m[3] && (+m[3] < 1 || +m[3] > 31)) return false;
    if (m[4] && +m[4] > 23) return false; if (m[5] && +m[5] > 59) return false;
    if (m[6] && parseFloat(m[6]) >= 60) return false;
    return true;
  }
  const DT_RE = /^\d{4}(\d{2}(\d{2})?)?$/;
  const NM_RE = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;

  function validate(msg) {
    const issues = [];
    const add = (level, where, text, fix) => issues.push({ level, where, text, fix: fix || '' });
    const m = msg.meta;
    if (msg.error === 'empty') { add('error', '', 'Nothing to inspect yet.'); return issues; }
    if (msg.error === 'nomsh') add('error', 'line 1', 'The message does not start with MSH.', 'Every HL7 v2 message begins with an MSH segment. Check for a stray header, a BOM or leading text.');
    if (m.notes.includes('mllp')) add('info', 'framing', 'MLLP framing characters (0x0B, 0x1C) were found and ignored.', 'These wrap messages on the wire. Strip them before storing or comparing messages.');
    if (m.ending === 'LF' || m.ending === 'CRLF' || m.ending === 'mixed') add('warn', 'line endings', 'Segments are separated by ' + (m.ending === 'mixed' ? 'mixed line endings' : m.ending) + ', not a carriage return (CR).', 'The standard segment terminator is CR (0x0D). Many engines accept LF, but some receivers treat the whole message as one segment. Convert to CR before sending.');
    if (m.blank) add('info', 'whitespace', m.blank + ' blank line' + (m.blank > 1 ? 's were' : ' was') + ' skipped.', 'Blank lines are not valid segments and some parsers reject the message.');
    if (m.trailingWs) add('info', 'whitespace', 'Trailing spaces were found at the end of one or more segments.', 'Trailing spaces become part of the last field value and can break exact matching.');
    const enc = msg.enc;
    if (enc && enc.raw !== '^~\\&') add(enc.raw.length < 4 ? 'warn' : 'info', 'MSH-2', 'Non-default encoding characters "' + enc.raw + '".', 'Most systems expect ^~\\& . Non-default characters are legal but often mishandled.');

    const info = messageInfo(msg);
    if (!info.type) add('error', 'MSH-9', 'Message type (MSH-9) is empty.', 'Set MSH-9 to type^event^structure, for example ADT^A01^ADT_A01.');
    else if (!info.def) add('info', 'MSH-9', 'Message type ' + info.key + ' is not in this inspector\'s reference set, so structure checks are skipped.');
    if (info.type && info.event && !info.structure && ['2.5', '2.5.1', '2.6', '2.7', '2.7.1', '2.8', '2.8.1', '2.8.2'].includes(info.version)) add('info', 'MSH-9.3', 'Message structure (MSH-9.3) is empty.', 'From v2.5 on, receivers use MSH-9.3 to pick the parser. Expected ' + (info.def ? info.def.structure : 'a value such as ADT_A01') + '.');
    if (info.def && info.structure && info.structure !== info.def.structure) add('warn', 'MSH-9.3', 'Structure ' + info.structure + ' does not match the standard structure for ' + info.key + ' (' + info.def.structure + ').');
    if (info.version && !D.TABLES['0104'][info.version]) add('warn', 'MSH-12', 'Unknown HL7 version "' + info.version + '".');

    // structure: required segments present, in order
    if (info.def) {
      const ids = msg.segments.map(s => s.id);
      info.def.required.forEach(r => { if (!ids.includes(r)) add('error', r, 'Required segment ' + r + ' is missing for ' + info.key + '.', D.SEGMENTS[r] ? r + ' (' + D.SEGMENTS[r].name + ') is required in ' + info.def.structure + '.' : ''); });
    }

    const setIdCounters = {};
    msg.segments.forEach((seg, si) => {
      const def = D.SEGMENTS[seg.id];
      const where = seg.id + (countBefore(msg, si) ? ' #' + (countBefore(msg, si) + 1) : '');
      if (!/^[A-Z][A-Z0-9]{2}$/.test(seg.id)) { add('error', 'line ' + seg.line, 'Line ' + seg.line + ' does not start with a valid segment ID ("' + seg.id + '").', 'Segment IDs are three characters. A wrapped line or an unescaped line break inside a field usually causes this.'); return; }
      if (!def) { if (seg.id[0] === 'Z') add('info', seg.id, 'Custom Z-segment ' + seg.id + ' found.', 'Z-segments are site-specific. Document their fields in your interface spec; receivers that do not expect them may drop or reject them.'); return; }
      if (seg.id !== 'MSH' && seg.fields.length - 1 > def.fields.length) add('info', where, seg.id + ' has ' + (seg.fields.length - 1) + ' fields; v2.5.1 defines ' + def.fields.length + '.', 'Extra fields may come from a newer HL7 version or a local extension.');
      def.fields.forEach((fd, idx) => {
        const k = idx + 1; const f = seg.fields[k]; const raw = f ? f.raw : '';
        const pos = seg.id + '-' + k;
        if (fd[2] === 'R' && (!raw || raw === '""')) add('error', where + ' ' + pos, pos + ' ' + fd[0] + ' is required but empty.');
        if (!raw || raw === '""' || (seg.id === 'MSH' && k <= 2)) return;
        f.reps.forEach(r => {
          const first = unescape(r[0] && r[0][0] || '', msg.enc);
          if (!first) return;
          if (fd[1] === 'TS' && !checkTS(first)) add('error', where + ' ' + pos, pos + ' ' + fd[0] + ' "' + first + '" is not a valid HL7 timestamp.', 'Use YYYYMMDDHHMMSS with an optional fraction and offset, for example 20261114093000-0500. Dashes, colons and slashes are not allowed.');
          if (fd[1] === 'DT' && !DT_RE.test(first)) add('error', where + ' ' + pos, pos + ' ' + fd[0] + ' "' + first + '" is not a valid HL7 date.', 'Use YYYYMMDD.');
          if ((fd[1] === 'NM' || fd[1] === 'SI') && !NM_RE.test(first)) add('error', where + ' ' + pos, pos + ' ' + fd[0] + ' "' + first + '" is not numeric.');
          if (fd[3] && D.TABLES[fd[3]]) {
            const tv = fd[3] === '0005' || fd[3] === '0189' || /^(CE|CWE|CNE)$/.test(fd[1]) ? first : first;
            if (!(tv in D.TABLES[fd[3]])) add(D.LOOSE_TABLES[fd[3]] ? 'info' : 'warn', where + ' ' + pos, pos + ' value "' + tv + '" is not in HL7 table ' + fd[3] + ' (' + D.TABLE_NAMES[fd[3]] + ').', 'Allowed: ' + Object.keys(D.TABLES[fd[3]]).slice(0, 14).join(', ') + (Object.keys(D.TABLES[fd[3]]).length > 14 ? ', ...' : '') + '. Local codes need to be agreed in the interface spec.');
          }
        });
      });
      // Set ID sequencing
      if (def.fields[0] && /^Set ID/.test(def.fields[0][0]) && seg.fields[1] && seg.fields[1].raw) {
        const key = seg.id + ':' + parentKey(msg, si);
        const exp = (setIdCounters[key] || 0) + 1; setIdCounters[key] = +seg.fields[1].raw || exp;
        if (+seg.fields[1].raw !== exp) add('info', where, seg.id + '-1 Set ID is ' + seg.fields[1].raw + ', expected ' + exp + '.', 'Set IDs normally count 1, 2, 3 within their group.');
      }
      if (seg.id === 'OBX') obxChecks(msg, seg, where, add);
      if (seg.id === 'PID') {
        const ids = reps(seg, 3).filter(r => comp(msg, r, 1));
        ids.forEach(r => { if (!comp(msg, r, 4) && !comp(msg, r, 5)) add('warn', where + ' PID-3', 'Identifier "' + comp(msg, r, 1) + '" has no assigning authority (CX.4) or type code (CX.5).', 'Without them, receivers cannot tell an MRN from an account or enterprise ID. Use e.g. 12345^^^HOSP^MR.'); });
      }
    });
    if (info.control && /\s/.test(info.control)) add('warn', 'MSH-10', 'Message Control ID contains whitespace.');
    if (info.control && info.control.length > 20 && ['2.3', '2.3.1', '2.4', '2.5', '2.5.1'].includes(info.version)) add('info', 'MSH-10', 'Message Control ID is ' + info.control.length + ' characters; v' + info.version + ' allows 20.', 'Some receivers truncate it, which breaks ACK matching.');
    return issues;
  }
  function countBefore(msg, si) { const id = msg.segments[si].id; let n = 0; for (let i = 0; i < si; i++) if (msg.segments[i].id === id) n++; return n; }
  function parentKey(msg, si) {
    const id = msg.segments[si].id;
    const parents = { OBX: ['OBR', 'ORC', 'TXA', 'RXA', 'SPM'], NTE: ['OBR', 'OBX', 'ORC', 'PID', 'MSH'], SPM: ['OBR'], OBR: ['PID', 'MSH'] };
    const ps = parents[id]; if (!ps) return 'root';
    for (let i = si - 1; i >= 0; i--) { if (ps.includes(msg.segments[i].id)) return i; }
    return 'root';
  }
  function obxChecks(msg, seg, where, add) {
    const vt = val(msg, seg, 2), v5 = seg.fields[5] ? seg.fields[5].raw : '';
    if (v5 && !vt) add('error', where + ' OBX-2', 'OBX-5 has a value but OBX-2 Value Type is empty.', 'Receivers need OBX-2 to know how to read OBX-5 (NM, ST, CWE, TX, ED...).');
    if (vt === 'NM' && v5 && !NM_RE.test(unescape(v5, msg.enc))) add('error', where + ' OBX-5', 'OBX-2 says NM (numeric) but OBX-5 is "' + unescape(v5, msg.enc) + '".', 'Values like <0.5 or >100 must use SN (structured numeric): <^0.5. Text goes in ST or TX.');
    if (vt === 'NM' && v5 && !val(msg, seg, 6, 1)) add('warn', where + ' OBX-6', 'Numeric result without units (OBX-6).', 'Send units, ideally UCUM codes, so receivers can compare values.');
    const st = val(msg, seg, 11);
    if (vt === 'SN' && v5 && !/^(<|>|<=|>=|=|<>)?\^?[-+]?\d*\.?\d*(\^[-+:/.]?\^?\d*\.?\d*)?$/.test(unescape(v5, msg.enc).replace(/\^+$/, ''))) add('warn', where + ' OBX-5', 'OBX-5 "' + unescape(v5, msg.enc) + '" does not look like structured numeric.', 'SN is comparator^num1^separator^num2, for example <^0.5 or ^1^:^128.');
    const code = val(msg, seg, 3, 1), sys = val(msg, seg, 3, 3);
    if (code && !sys) add('info', where + ' OBX-3', 'Observation code "' + code + '" has no coding system (OBX-3.3).', 'Say LN for LOINC or L for a local code. Receivers that map to standard codes depend on it.');
    if (sys === 'LN' && code && !/^\d{1,7}-\d$/.test(code)) add('warn', where + ' OBX-3', '"' + code + '" is marked LOINC but is not in LOINC format (digits-check digit).');
  }

  // ---------- masking (synthetic replacement of identifiers) ----------
  const FAM = ['Ashford', 'Bellamy', 'Corwin', 'Dunmore', 'Everly', 'Fairbanks', 'Galloway', 'Hollis', 'Ingram', 'Jessup', 'Kendrick', 'Lowell'];
  const GIV = ['Alex', 'Blair', 'Cameron', 'Devon', 'Ellis', 'Finley', 'Gray', 'Hayden', 'Jules', 'Kai', 'Lane', 'Marlo'];
  const STREETS = ['Test Ave', 'Sample St', 'Synthetic Ln', 'Example Rd', 'Placeholder Way', 'Mock Ct'];
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mask(raw) {
    const msg = parse(raw); if (msg.error === 'empty') return '';
    const e = msg.enc; const C = e.comp;
    const pick = (arr, seed) => arr[hash(seed) % arr.length];
    const digits = (seed, n) => { let s = String(hash(seed)) + String(hash(seed + 'x')); return s.slice(0, n).padStart(n, '7'); };
    const name = (seed) => pick(FAM, seed + 'f') + C + pick(GIV, seed + 'g');
    const shiftDate = (v) => { if (!/^\d{8}/.test(v)) return v; const y = +v.slice(0, 4); return String(Math.max(1900, y - 1 - (hash(v) % 3))) + v.slice(4, 6) + '15' + v.slice(8); };
    const lines = msg.segments.map(seg => {
      const f = seg.fields.slice(); const isMSH = seg.id === 'MSH';
      const get = k => f[k] ? f[k].raw : '';
      const set = (k, v) => { f[k] = { raw: v }; };
      const repMap = (k, fn) => { const r = get(k); if (!r) return; set(k, r.split(e.rep).map((x, i) => x ? fn(x, i) : x).join(e.rep)); };
      const idMask = (x, i) => { const p = x.split(C); p[0] = 'X' + digits(p[0] + i, 7); return p.join(C); };
      const phone = () => '(555)555-' + digits(seg.raw, 4).slice(0, 4);
      const addr = (x) => { const p = x.split(C); p[0] = (100 + hash(x) % 899) + ' ' + pick(STREETS, x); if (p[1]) p[1] = ''; if (p[4]) p[4] = '00000'; return p.join(C); };
      const nm = (x) => { const p = x.split(C); const q = name(x).split(C); p[0] = q[0]; if (p.length > 1) p[1] = q[1]; if (p[2]) p[2] = ''; return p.join(C); };
      const xcn = (x) => { const p = x.split(C); if (p[1]) { const q = name(x).split(C); p[1] = q[0]; p[2] = q[1]; } return p.join(C); };
      if (seg.id === 'PID') { [2, 3, 4, 18, 21].forEach(k => repMap(k, idMask)); [5, 6, 9].forEach(k => repMap(k, nm)); repMap(7, x => shiftDate(x)); repMap(11, addr); [13, 14].forEach(k => repMap(k, () => phone())); [19, 20].forEach(k => get(k) && set(k, '')); [23].forEach(k => get(k) && set(k, '')); repMap(29, x => shiftDate(x)); }
      if (seg.id === 'NK1') { repMap(2, nm); repMap(4, addr); [5, 6].forEach(k => repMap(k, () => phone())); }
      if (seg.id === 'IN1') { repMap(16, nm); repMap(18, x => shiftDate(x)); repMap(19, addr); [2, 3].forEach(() => {}); }
      if (seg.id === 'GT1') { repMap(3, nm); repMap(5, addr); [6, 7].forEach(k => repMap(k, () => phone())); }
      if (seg.id === 'MRG') { [1, 2, 3, 4, 5, 6].forEach(k => repMap(k, idMask)); repMap(7, nm); }
      if (seg.id === 'PV1') { [19, 50].forEach(k => repMap(k, idMask)); }
      if (seg.id === 'PD1') { repMap(4, xcn); }
      ['PV1', 'ORC', 'OBR', 'OBX', 'TXA', 'SCH', 'AIP', 'RXA', 'DG1', 'EVN'].forEach(id => { if (seg.id === id) { const xcnFields = { PV1: [7, 8, 9, 17, 52], ORC: [10, 11, 12, 19], OBR: [10, 16, 28], OBX: [16, 25], TXA: [5, 9, 10, 11, 23], SCH: [12, 16, 20], AIP: [3], RXA: [10], DG1: [16], EVN: [5] }[id]; xcnFields.forEach(k => repMap(k, xcn)); } });
      if (isMSH) return seg.raw;
      return [seg.id].concat(f.slice(1).map(x => x ? x.raw : '')).join(e.field);
    });
    return lines.join('\r');
  }

  function fhirTime(ts) {
    const m = TS_RE.exec(ts || ''); if (!m) return undefined;
    let s = m[1]; if (m[2]) s += '-' + m[2]; if (m[3]) s += '-' + m[3];
    if (m[4]) { s += 'T' + m[4] + ':' + (m[5] || '00') + ':' + (m[6] ? m[6].padStart(2, '0') : '00'); s += m[8] ? m[8].slice(0, 3) + ':' + m[8].slice(3) : ''; }
    return s;
  }

  const api = { parse, validate, mask, messageInfo, val, unescape, checkTS, fhirTime };
  export default api;
