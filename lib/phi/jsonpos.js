// Minimal JSON parser that also records where each string and number value sits in the source text,
// so structural findings in a pasted FHIR payload can be highlighted and redacted in place.

/**
 * Parse JSON text. Returns { value, spans } where spans maps a path such as `entry[0].resource.name[0].family`
 * to { start, end, raw } (start/end exclude the quotes of a string; raw is true when the source has no escapes,
 * so offsets inside the decoded string map one to one onto the source; otherwise `map[k]` is the source offset of
 * decoded unit k, with one extra entry for the closing quote).
 * Throws SyntaxError with a position on invalid input.
 */
export function parseJsonWithPositions(text) {
  const s = String(text);
  let i = 0;
  const spans = new Map();
  const fail = (msg) => { throw new SyntaxError(`${msg} at position ${i}`); };
  const ws = () => { while (i < s.length && (s[i] === ' ' || s[i] === '\n' || s[i] === '\r' || s[i] === '\t')) i++; };
  const join = (path, key) => (typeof key === 'number' ? `${path}[${key}]` : (path ? `${path}.${key}` : key));

  function str() {
    if (s[i] !== '"') fail('Expected string');
    const start = ++i;
    let out = '', raw = true;
    const idx = []; // source offset of each decoded UTF-16 unit
    while (i < s.length) {
      const c = s[i];
      if (c === '"') { const end = i++; idx.push(end); return { value: out, start, end, raw, idx }; }
      if (c === '\\') {
        raw = false;
        const e = s[i + 1];
        const map = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
        if (e === 'u') {
          const h = s.slice(i + 2, i + 6);
          if (!/^[0-9a-fA-F]{4}$/.test(h)) fail('Bad unicode escape');
          idx.push(i); out += String.fromCharCode(parseInt(h, 16)); i += 6;
        } else if (e in map) { idx.push(i); out += map[e]; i += 2; } else fail('Bad escape');
        continue;
      }
      if (c < ' ') fail('Control character in string');
      idx.push(i); out += c; i++;
    }
    return fail('Unterminated string');
  }

  function val(path) {
    ws();
    const c = s[i];
    if (c === '{') {
      i++; const o = {}; ws();
      if (s[i] === '}') { i++; return o; }
      for (;;) {
        ws(); const k = str().value; ws();
        if (s[i++] !== ':') fail('Expected :');
        o[k] = val(join(path, k)); ws();
        if (s[i] === ',') { i++; continue; }
        if (s[i] === '}') { i++; return o; }
        fail('Expected , or }');
      }
    }
    if (c === '[') {
      i++; const a = []; ws();
      if (s[i] === ']') { i++; return a; }
      for (;;) {
        a.push(val(join(path, a.length))); ws();
        if (s[i] === ',') { i++; continue; }
        if (s[i] === ']') { i++; return a; }
        fail('Expected , or ]');
      }
    }
    if (c === '"') { const r = str(); spans.set(path, { start: r.start, end: r.end, raw: r.raw, map: r.raw ? null : r.idx }); return r.value; }
    const m = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(s.slice(i, i + 64));
    if (m) { spans.set(path, { start: i, end: i + m[0].length, raw: true }); i += m[0].length; return Number(m[0]); }
    if (s.startsWith('true', i)) { i += 4; return true; }
    if (s.startsWith('false', i)) { i += 5; return false; }
    if (s.startsWith('null', i)) { i += 4; return null; }
    return fail('Unexpected token');
  }

  const value = val('');
  ws();
  if (i < s.length) fail('Unexpected trailing content');
  return { value, spans };
}
