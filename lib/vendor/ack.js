import D from './dict.js';
import H from './hl7.js';
/* HL7 v2 ACK builder engine. Pure functions, no network, no storage.
   Works in the browser (window.HL7ACK) and in Node (loaded with the Inspector's dict.js and hl7.js).
   The rules follow HL7 v2.5.1 chapter 2, cited by section: 2.9.2 (original acknowledgment mode),
   2.9.3 (enhanced acknowledgment mode), 2.14.1 (ACK, general acknowledgment), 2.15.5 (ERR), 2.15.8 (MSA),
   2.15.9.15 and 2.15.9.16 (MSH-15 and MSH-16, table 0155). Explanations are our own words. */
  

  // HL7 table 0357 (v2.5.1): how each code is used. The code values and descriptions themselves come from
  // dict.js (D.TABLES['0357']), the one copy the reference pages also show.
  //   group: success | error (content errors, 1xx) | reject (2xx). ack: the MSA-1 an original-mode or
  //   application acknowledgment normally carries with it; commit: the accept-level code, where the standard names one.
  const CODES = {
    '0': { group: 'success', ack: 'AA', commit: 'CA', sev: 'I' },
    '100': { group: 'error', ack: 'AE', sev: 'E' },
    '101': { group: 'error', ack: 'AE', sev: 'E' },
    '102': { group: 'error', ack: 'AE', sev: 'E' },
    '103': { group: 'error', ack: 'AE', sev: 'E' },
    '200': { group: 'reject', ack: 'AR', commit: 'CR', sev: 'E' },
    '201': { group: 'reject', ack: 'AR', commit: 'CR', sev: 'E' },
    '202': { group: 'reject', ack: 'AR', commit: 'CR', sev: 'E' },
    '203': { group: 'reject', ack: 'AR', commit: 'CR', sev: 'E' },
    // Table 0357 labels 204 and 205 "Rejection", but section 2.9.2.2 keeps AR for failures unrelated to the
    // content (system down, internal error). An unknown or duplicate key is about the content, so AE is the
    // usual choice. Partners differ; the pages say so.
    '204': { group: 'reject', ack: 'AE', sev: 'E' },
    '205': { group: 'reject', ack: 'AE', sev: 'E' },
    '206': { group: 'reject', ack: 'AR', sev: 'E' },
    '207': { group: 'reject', ack: 'AR', sev: 'E' }
  };
  const ACCEPT = { AA: 1, CA: 1 };
  const COMMIT = { CA: 1, CE: 1, CR: 1 };
  // Trigger events whose application-level response is a message of its own rather than the general ACK.
  const RESPONSES = { 'OML^O21': 'ORL^O22', 'ORM^O01': 'ORR^O02', 'RDE^O11': 'RRE^O12', 'QBP^Q22': 'RSP^K22', 'MFN^M03': 'MFK^M03' };

  const codeText = c => (D.TABLES['0357'] || {})[c] || '';
  function verLt(v, ref) {
    if (!v) return false;
    const a = String(v).split('.').map(Number), b = ref.split('.').map(Number);
    for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i] || 0, y = b[i] || 0; if (x !== y) return x < y; }
    return false;
  }
  // Escape text for an HL7 field with the message's own delimiters (v2.5.1 section 2.7.4).
  function escapeText(s, enc) {
    const e = enc.esc;
    let out = '';
    for (const ch of String(s == null ? '' : s).replace(/[\r\n]+/g, ' ')) {
      if (ch === e) out += e + 'E' + e; else if (ch === enc.field) out += e + 'F' + e; else if (ch === enc.comp) out += e + 'S' + e;
      else if (ch === enc.rep) out += e + 'R' + e; else if (ch === enc.sub) out += e + 'T' + e; else out += ch;
    }
    return out;
  }
  const trimEnd = a => { const x = a.slice(); while (x.length && (x[x.length - 1] === '' || x[x.length - 1] == null)) x.pop(); return x; };
  const pad = (n, w) => String(n).padStart(w || 2, '0');
  function nowTS(d) {
    d = d || new Date();
    const off = -d.getTimezoneOffset(), sign = off >= 0 ? '+' : '-', a = Math.abs(off);
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds()) + sign + pad(Math.floor(a / 60)) + pad(a % 60);
  }

  // ERR-2 Error Location (ERL): Segment ID ^ Segment Sequence ^ Field Position ^ Field Repetition ^ Component ^ Sub-Component.
  // Accepts "PID^1^11^^9" (any of ^ | . - as separators in what a person types) or an array.
  function parseLoc(x) {
    if (Array.isArray(x)) return trimEnd(x.map(v => (v == null ? '' : String(v))));
    const s = String(x || '').trim(); if (!s) return [];
    return trimEnd(s.split(/[\^|.\-]/).map(v => v.trim()));
  }
  const locText = loc => { const [seg, seq, f, r, c, sc] = loc; let t = seg || ''; if (f) t += '-' + f; if (r && r !== '1') t += '[' + r + ']'; if (c) t += '.' + c; if (sc) t += '.' + sc; if (seq && seq !== '1') t += ' (' + seg + ' #' + seq + ')'; return t; };

  // ---------- checks: what a v2.5.1 receiver could report, with table 0357 codes and exact locations ----------
  const TS_RE = /^(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2}(\.\d{1,4})?)?([+-]\d{4})?$/;
  const DT_RE = /^\d{4}(\d{2}(\d{2})?)?$/;
  const NM_RE = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;
  function findings(msg) {
    const out = [];
    const add = (code, loc, why) => out.length < 40 && out.push({ code, text: codeText(code), loc, at: locText(loc), sev: CODES[code] ? CODES[code].sev : 'E', why });
    const msh = msg.segments.find(s => s.id === 'MSH');
    if (!msh) return out;
    const raw = k => (msh.fields[k] ? msh.fields[k].raw : '');
    const first = k => H.val(msg, msh, k, 1);
    if (!raw(9)) add('101', ['MSH', '1', '9'], 'MSH-9 Message Type is empty, so the receiver cannot tell what the message is.');
    if (!raw(10)) add('101', ['MSH', '1', '10'], 'MSH-10 Message Control ID is empty. MSA-2 must echo it, so the sender cannot match this acknowledgment to its message.');
    if (!raw(11)) add('101', ['MSH', '1', '11'], 'MSH-11 Processing ID is empty.');
    else if (!(first(11) in D.TABLES['0103'])) add('202', ['MSH', '1', '11'], 'MSH-11 Processing ID "' + first(11) + '" is not in table 0103 (D, P or T). Receivers reject a processing ID they do not handle.');
    if (!raw(12)) add('101', ['MSH', '1', '12'], 'MSH-12 Version ID is empty.');
    else if (!(first(12) in D.TABLES['0104'])) add('203', ['MSH', '1', '12'], 'MSH-12 Version ID "' + first(12) + '" is not a published HL7 v2 version.');
    const info = H.messageInfo(msg);
    if (info.def) {
      const ids = msg.segments.map(s => s.id);
      info.def.required.forEach((r, i, arr) => { if (!ids.includes(r) && arr.indexOf(r) === i) add('100', [r], 'Segment ' + r + ' is required in ' + info.def.structure + ' but is missing.'); });
    }
    const seen = {};
    msg.segments.forEach(seg => {
      const seq = String(seen[seg.id] = (seen[seg.id] || 0) + 1);
      const def = D.SEGMENTS[seg.id]; if (!def) return;
      def.fields.forEach((fd, idx) => {
        const k = idx + 1;
        if (seg.id === 'MSH' && (k <= 2 || (k >= 9 && k <= 12))) return; // separators, and the fields checked above
        const f = seg.fields[k], v = f ? f.raw : '';
        if (fd[2] === 'R' && (!v || v === '""')) { add('101', [seg.id, seq, String(k)], seg.id + '-' + k + ' ' + fd[0] + ' is required but empty.'); return; }
        if (!v || v === '""') return;
        f.reps.forEach((r, ri) => {
          const val = H.unescape(r[0] && r[0][0] || '', msg.enc); if (!val) return;
          const loc = [seg.id, seq, String(k)].concat(f.reps.length > 1 ? [String(ri + 1)] : []);
          if ((fd[1] === 'TS' && !TS_RE.test(val)) || (fd[1] === 'DT' && !DT_RE.test(val)) || ((fd[1] === 'NM' || fd[1] === 'SI') && !NM_RE.test(val))) add('102', loc, seg.id + '-' + k + ' ' + fd[0] + ' "' + val + '" is not a valid ' + fd[1] + ' value.');
          else if ((fd[1] === 'ID' || fd[1] === 'IS') && fd[3] && D.TABLES[fd[3]] && !D.LOOSE_TABLES[fd[3]] && !(val in D.TABLES[fd[3]])) add('103', loc, seg.id + '-' + k + ' value "' + val + '" is not in table ' + fd[3] + ' (' + D.TABLE_NAMES[fd[3]] + ').');
        });
      });
    });
    return out;
  }

  // ---------- build an acknowledgment ----------
  // o: { outcome: 'auto'|'AA'|'AE'|'AR'|'CA'|'CE'|'CR', level: 'auto'|'commit'|'application', errors: [{ code, loc, sev }],
  //      auto: true (use the checks), controlId, now, msh9Form: 'auto'|'full'|'type-event'|'type', msh9Value,
  //      errForm: 'auto'|'v25'|'both'|'legacy', err3Form: 'cwe'|'code', msa3: bool, msa3Text, expectedSeq }
  function build(raw, o) {
    o = o || {};
    const msg = H.parse(raw);
    if (msg.error === 'empty') return { error: 'empty' };
    const msh = msg.segments.find(s => s.id === 'MSH');
    if (!msh) return { error: 'nomsh' };
    const enc = msg.enc;
    const f = k => (msh.fields[k] ? msh.fields[k].raw : '');
    const c = (k, n) => H.val(msg, msh, k, n || 1);
    const info = { type: c(9, 1), event: c(9, 2), structure: c(9, 3), control: f(10), processing: c(11), version: c(12), accept: c(15), app: c(16), seq: c(13) };
    info.key = info.type + (info.event ? '^' + info.event : '');
    const enhanced = !!(info.accept || info.app);
    const level = !enhanced ? 'application' : (o.level === 'commit' || o.level === 'application') ? o.level : (info.accept && info.accept !== 'NE' ? 'commit' : 'application');
    const found = o.auto === false ? [] : findings(msg);
    const relevant = level === 'commit' ? found.filter(x => CODES[x.code] && CODES[x.code].commit === 'CR') : found;
    const autoCode = level === 'commit' ? (relevant.length ? 'CR' : 'CA')
      : relevant.some(x => CODES[x.code] && CODES[x.code].ack === 'AR') ? 'AR' : relevant.length ? 'AE' : 'AA';
    const code = o.outcome && o.outcome !== 'auto' ? o.outcome : autoCode;
    const notes = [];
    const note = (level, text) => notes.push({ level, text });
    if (!(code in D.TABLES['0008'])) return { error: 'code' };

    // ERR entries: the person's own, else the checks (none on an accept).
    let errs = Array.isArray(o.errors) && o.errors.length ? o.errors.map(e => ({ code: String(e.code), loc: parseLoc(e.loc), sev: e.sev || (CODES[e.code] ? CODES[e.code].sev : 'E'), why: e.why || '' }))
      : ACCEPT[code] ? [] : relevant.map(x => ({ code: x.code, loc: x.loc, sev: x.sev, why: x.why }));
    errs.forEach(e => { e.text = codeText(e.code); e.at = locText(e.loc); });
    if (errs.length > 20) { note('info', errs.length + ' problems were found; the acknowledgment carries the first 20. Real receivers often stop at the first.'); errs = errs.slice(0, 20); }

    // MSH-9: v2.5.1 section 2.14.1, ACK^<trigger event of the message being acknowledged>^ACK.
    const form = o.msh9Form && o.msh9Form !== 'auto' ? o.msh9Form : 'full';
    const msh9 = o.msh9Value != null ? o.msh9Value : !info.event || form === 'type' ? 'ACK' : form === 'type-event' ? 'ACK' + enc.comp + info.event : ['ACK', info.event, 'ACK'].join(enc.comp);
    const control = o.controlId || ('ACK' + String(o.now || nowTS()).replace(/\D/g, '').slice(2, 14));
    const m = [];
    m[3] = f(5); m[4] = f(6); m[5] = f(3); m[6] = f(4); m[7] = o.now || nowTS(); m[9] = msh9; m[10] = control; m[11] = f(11); m[12] = f(12);
    if (f(18)) m[18] = f(18);
    const mshLine = 'MSH' + enc.field + enc.raw + enc.field + trimEnd(m.slice(3).map(x => x || '')).join(enc.field);

    // MSA: MSA-1 code, MSA-2 the original MSH-10, MSA-3 only on request (deprecated as of v2.4), MSA-4 for the sequence number protocol.
    const msa3 = o.msa3Text != null ? escapeText(o.msa3Text, enc) : o.msa3 && errs[0] ? escapeText(errs[0].text || errs[0].code, enc) : '';
    const msaLine = trimEnd(['MSA', code, info.control, msa3, o.expectedSeq != null && o.expectedSeq !== '' ? String(o.expectedSeq) : '']).join(enc.field);

    // ERR: v2.5 and later use ERR-2, ERR-3 and ERR-4, one ERR segment per error. Before v2.5, ERR had a single
    // repeating field ERR-1 (segment^sequence^field^code) in one ERR segment.
    const errForm = o.errForm && o.errForm !== 'auto' ? o.errForm : verLt(info.version, '2.5') ? 'legacy' : 'v25';
    const cwe = e => o.err3Form === 'code' || !e.text ? e.code : [e.code, escapeText(e.text, enc), 'HL70357'].join(enc.comp);
    const erl = e => trimEnd(e.loc).join(enc.comp);
    const eld = (e, full) => trimEnd([e.loc[0] || '', e.loc[1] || '', e.loc[2] || '']).concat([full && e.text ? [e.code, escapeText(e.text, enc), 'HL70357'].join(enc.sub) : e.code]).join(enc.comp);
    let errLines = [];
    if (errs.length && errForm === 'legacy') errLines = ['ERR' + enc.field + errs.map(e => eld(e, false)).join(enc.rep)];
    else if (errs.length) errLines = errs.map(e => trimEnd(['ERR', errForm === 'both' ? eld(e, true) : '', erl(e), cwe(e), e.code === '0' ? 'I' : e.sev]).join(enc.field));
    const segments = [mshLine, msaLine].concat(errLines);

    // ---- notes: where this acknowledgment sits in the protocol ----
    const mode = enhanced ? 'enhanced' : 'original';
    if (msg.segments.filter(s => s.id === 'MSH').length > 1 || msg.segments.some(s => s.id === 'BHS' || s.id === 'FHS')) note('warn', 'This is a batch or file of several messages. The acknowledgment here answers the first message only. Batches follow the batch protocol (v2.5.1 section 2.10.3.3): a response batch that acknowledges every message, one that carries only the messages in error, or no protocol acknowledgment at all, chosen per interface.');
    if (!info.control) note('error', 'The message has no MSH-10, so MSA-2 is empty and the sender cannot match this acknowledgment to anything.');
    if (!enhanced && COMMIT[code]) note('warn', code + ' is a commit (accept-level) code. MSH-15 and MSH-16 are empty, so this exchange uses original mode, where MSA-1 is AA, AE or AR (v2.5.1 table 0008).');
    if (enhanced && level === 'commit' && !COMMIT[code]) note('warn', 'This is an accept acknowledgment in enhanced mode, which uses CA, CE or CR. ' + code + ' belongs to the application acknowledgment.');
    if (enhanced && level === 'application' && COMMIT[code]) note('warn', 'This is an application acknowledgment, which uses AA, AE or AR. ' + code + ' belongs to the accept (commit) acknowledgment.');
    if (enhanced) {
      const ok = !!ACCEPT[code];
      const wants = cond => ({ AL: true, NE: false, ER: !ok, SU: ok })[cond];
      const cond = level === 'commit' ? info.accept : info.app, field = level === 'commit' ? 'MSH-15' : 'MSH-16';
      if (cond && wants(cond) === false) note('warn', field + ' is ' + cond + ' (' + ((D.TABLES['0155'] || {})[cond] || 'unknown') + '), so the sender does not expect this ' + (level === 'commit' ? 'accept' : 'application') + ' acknowledgment. Many receivers send one anyway; check the interface agreement.');
      if (!cond) note('info', field + ' is empty. The standard calls MSH-15 and MSH-16 required in enhanced mode, so an empty one has no defined meaning; receivers usually treat it as NE. Agree it with the sender.');
      if (level === 'commit') note('info', 'An accept acknowledgment says the message is safely stored, not that it was processed. Its own MSH-15 and MSH-16 are left empty (v2.5.1 section 2.9.3.2).');
      if (level === 'application' && RESPONSES[info.key]) note('info', 'For ' + info.key + ' the application acknowledgment is normally a ' + RESPONSES[info.key] + ' message. The general ACK built here fits when that message is not used, or when an error stops processing (v2.5.1 section 2.14.1).');
    } else if (RESPONSES[info.key]) note('info', 'For ' + info.key + ' the response defined by the standard is ' + RESPONSES[info.key] + '. The general ACK built here is used when an error stops processing, or when both sides agreed to use it (v2.5.1 section 2.14.1).');
    if (errs.some(e => e.code && !(e.code in D.TABLES['0357']))) note('warn', 'ERR-3 takes codes from HL7 table 0357 only. Put a local error code in ERR-5 Application Error Code instead.');
    if (errForm === 'legacy' && errs.length) note('info', 'The message declares v' + info.version + '. Before v2.5 ERR had a single repeating field, ERR-1 (segment ^ sequence ^ field ^ code), so the errors are written there.');
    if (code === 'AE' && !errs.length) note('warn', 'An AE without an ERR segment tells the sender something is wrong but not what. Add the error code and its location.');
    if (code === 'AR' && !errs.length) note('info', 'AR without an ERR segment is legal. Say why in ERR-3 (200 to 207) so the sender knows whether a resend can work.');
    if (verLt(info.version, '2.4') && info.event && o.msh9Value == null && form === 'full') note('info', 'This tool writes MSH-9 the v2.5.1 way. For versions before 2.4 we have not checked the published form; v2.2 examples in the standard show a bare ACK. Use the MSH-9 option if your partner expects that.');
    if (errs.length && found.length && o.errors && o.errors.length) note('info', 'Your own error was used instead of the ' + found.length + ' found by the checks.');

    // ---- explanation of every field written ----
    const explain = [
      ['MSH-3', m[3],'Sending Application: the original MSH-5. The responder is the system that received the message.', 'common practice'],
      ['MSH-4', m[4], 'Sending Facility: the original MSH-6.', 'common practice'],
      ['MSH-5', m[5], 'Receiving Application: copied from the original MSH-3.', '2.9.2.2'],
      ['MSH-6', m[6], 'Receiving Facility: copied from the original MSH-4.', '2.9.2.2'],
      ['MSH-7', m[7], 'Date/Time of Message: when this acknowledgment was made, not an echo of the original.', '2.9.2.2'],
      ['MSH-9', msh9, info.event ? 'Message Type: ACK, the trigger event of the message being acknowledged, and structure ACK.' : 'Message Type: ACK. The original names no trigger event, so there is none to repeat.', '2.14.1'],
      ['MSH-10', control, 'Message Control ID: a new ID for this acknowledgment, not an echo.', '2.9.2.2'],
      ['MSH-11', m[11], 'Processing ID: copied from the original MSH-11.', '2.9.2.2'],
      ['MSH-12', m[12], 'Version ID: the same version as the original. The standard does not say; answering in the sender\'s version is what receivers expect.', 'our choice']
    ];
    if (m[18]) explain.push(['MSH-18', m[18], 'Character Set: kept from the original, so the reply uses the same encoding.', 'our choice']);
    explain.push(['MSH-15, MSH-16', '', level === 'commit' ? 'Left empty: an accept acknowledgment never asks for an acknowledgment of its own.' : enhanced ? 'Left empty. An application acknowledgment never asks for an application acknowledgment (MSH-16 stays empty); MSH-15 may ask for an accept acknowledgment if both sides agree.' : 'Left empty: the original used original mode, and acknowledgments are not acknowledged.', level === 'commit' ? '2.9.3.2' : enhanced ? '2.9.3.3' : '2.9.2']);
    explain.push(['MSA-1', code, (D.TABLES['0008'] || {})[code] + (code === autoCode ? ' (from the checks).' : ' (chosen by you).'), '2.15.8.1']);
    explain.push(['MSA-2', info.control, 'Message Control ID: the original MSH-10, echoed exactly. This is how the sender matches the reply.', '2.9.2.2']);
    if (msa3) explain.push(['MSA-3', msa3, 'Text Message: deprecated as of v2.4 in favour of ERR, but still read by some older receivers.', '2.15.8.3']);
    if (o.expectedSeq != null && o.expectedSeq !== '') explain.push(['MSA-4', String(o.expectedSeq), 'Expected Sequence Number: used only with the sequence number protocol (MSH-13).', '2.10.1']);
    errs.forEach((e, i) => {
      const n = errs.length > 1 ? ' #' + (i + 1) : '';
      if (errForm === 'legacy') explain.push(['ERR-1' + n, eld(e, false), 'Error Code and Location (pre-2.5 form): ' + (e.text || 'local code') + ' at ' + e.at + '.', 'v2.4 2.16.5.1']);
      else {
        if (errForm === 'both') explain.push(['ERR-1' + n, eld(e, true), 'Error Code and Location: kept for receivers older than v2.5. Retained for backward compatibility only.', '2.15.5.1']);
        explain.push(['ERR-2' + n, erl(e), 'Error Location: ' + (e.at || 'none given') + '. Segment, sequence, field, repetition, component, sub-component.', '2.15.5.2']);
        explain.push(['ERR-3' + n, cwe(e), 'HL7 Error Code from table 0357: ' + (e.text || 'not a table 0357 code') + '.', '2.15.5.3']);
        explain.push(['ERR-4' + n, e.code === '0' ? 'I' : e.sev, 'Severity from table 0516: ' + ((D.TABLES['0516'] || {})[e.code === '0' ? 'I' : e.sev] || e.sev) + '.', '2.15.5.4']);
      }
    });
    return { error: null, info, mode, level, code, autoCode, findings: found, errs, errForm, segments, text: segments.join('\r'), explain: explain.map(([pos, value, how, src]) => ({ pos, value: value || '', how, src })), notes };
  }

  const api = { build, findings, parseLoc, locText, escapeText, nowTS, CODES, RESPONSES, verLt };
  export default api;
