// The 18 identifier categories of the HIPAA Safe Harbor method, 45 CFR 164.514(b)(2)(i)(A) to (R).
// Labels follow the regulation text (see docs/sources/ecfr-45-cfr-164.514-b2-c.txt).

export const CFR = '45 CFR 164.514(b)(2)(i)';

export const CATEGORIES = Object.freeze({
  A: { id: 'A', key: 'names', label: 'Names' },
  B: { id: 'B', key: 'geographic', label: 'Geographic subdivisions smaller than a State (street address, city, county, precinct, ZIP code and equivalent geocodes)' },
  C: { id: 'C', key: 'dates', label: 'All elements of dates (except year) directly related to an individual, and ages over 89' },
  D: { id: 'D', key: 'telephone', label: 'Telephone numbers' },
  E: { id: 'E', key: 'fax', label: 'Fax numbers' },
  F: { id: 'F', key: 'email', label: 'Electronic mail addresses' },
  G: { id: 'G', key: 'ssn', label: 'Social security numbers' },
  H: { id: 'H', key: 'mrn', label: 'Medical record numbers' },
  I: { id: 'I', key: 'health_plan', label: 'Health plan beneficiary numbers' },
  J: { id: 'J', key: 'account', label: 'Account numbers' },
  K: { id: 'K', key: 'license', label: 'Certificate/license numbers' },
  L: { id: 'L', key: 'vehicle', label: 'Vehicle identifiers and serial numbers, including license plate numbers' },
  M: { id: 'M', key: 'device', label: 'Device identifiers and serial numbers' },
  N: { id: 'N', key: 'url', label: 'Web Universal Resource Locators (URLs)' },
  O: { id: 'O', key: 'ip', label: 'Internet Protocol (IP) address numbers' },
  P: { id: 'P', key: 'biometric', label: 'Biometric identifiers, including finger and voice prints' },
  Q: { id: 'Q', key: 'photo', label: 'Full face photographic images and any comparable images' },
  R: { id: 'R', key: 'other', label: 'Any other unique identifying number, characteristic, or code' },
});

export const citation = (cat) => `${CFR}(${cat})`;

// Three-digit ZIP prefixes whose combined population was 20,000 or fewer in the 2000 Census, listed by HHS in the
// preamble to the August 2002 final modifications (67 FR 53182, 2002-08-14). Safe Harbor says such prefixes must
// be changed to 000. The rule refers to "current publicly available data from the Bureau of the Census", so this
// list may be out of date; callers can pass their own list.
export const RESTRICTED_ZIP3 = Object.freeze(['036', '059', '063', '102', '203', '556', '692', '790', '821', '823', '830', '831', '878', '879', '884', '890', '893']);
