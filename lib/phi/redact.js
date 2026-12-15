// Redaction. Works on any text the findings were computed against (free text, raw FHIR JSON, raw HL7 v2).

const TAGS = {
  name: 'NAME', street_address: 'ADDRESS', city: 'LOCATION', zip: 'ZIP', date: 'DATE', age: 'AGE', phone: 'PHONE', fax: 'FAX',
  email: 'EMAIL', ssn: 'SSN', mrn: 'MRN', health_plan_id: 'HEALTH-PLAN-ID', account_number: 'ACCOUNT', payment_card: 'ACCOUNT',
  license_number: 'LICENSE', license_plate: 'PLATE', vin: 'VEHICLE-ID', device_id: 'DEVICE-ID', url: 'URL', ip_address: 'IP',
  image: 'IMAGE', npi: 'ID', employee_id: 'ID', visit_number: 'ID', identifier: 'ID', resource_id: 'ID', geographic: 'LOCATION',
};

export const tagFor = (f) => `[${TAGS[f.type] || String(f.type || 'PHI').toUpperCase()}]`;

/** Safe Harbor style replacement: keep what the rule permits, drop the rest. */
function safeHarbor(f) {
  if (f.type === 'zip' && f.zip3) return f.zip3.safeHarborValue;
  if (f.type === 'age') return '90 or older';
  if (f.type === 'date') {
    if (f.ageOver89) return '[AGE 90 OR OLDER]';
    if (f.parts && f.parts.y) return String(f.parts.y);
  }
  return tagFor(f);
}

/**
 * Replace each finding's span in `text`.
 * style: 'tag' (default, [SSN]), 'mask' (each letter or digit becomes *), or 'safe-harbor'
 * (dates keep the year, ZIP codes keep an allowed three-digit prefix or 000, ages over 89 become "90 or older").
 * Findings without numeric start/end are ignored. Overlapping findings: the first by position wins.
 */
export function redact(text, findings, { style = 'tag' } = {}) {
  const src = String(text == null ? '' : text);
  const list = (findings || []).filter((f) => Number.isInteger(f.start) && Number.isInteger(f.end) && f.end > f.start && f.end <= src.length)
    .sort((a, b) => a.start - b.start || b.end - a.end);
  let out = '', pos = 0;
  for (const f of list) {
    if (f.start < pos) continue;
    const orig = src.slice(f.start, f.end);
    let rep;
    if (style === 'mask') rep = orig.replace(/[A-Za-z0-9]/g, '*');
    else if (style === 'safe-harbor') rep = safeHarbor(f);
    else rep = tagFor(f);
    out += src.slice(pos, f.start) + rep;
    pos = f.end;
  }
  return out + src.slice(pos);
}
