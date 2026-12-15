// Pure validators used to keep free-text precision high. No I/O, no globals.

import { RESTRICTED_ZIP3 } from './categories.js';

const digitsOf = (s) => String(s).replace(/\D/g, '');

/** Luhn mod-10 check over a digit string. */
export function luhn(s) {
  const d = digitsOf(s);
  if (d.length < 2) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = d.charCodeAt(d.length - 1 - i) - 48;
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}

/** Payment card: 13 to 19 digits, known issuer prefix, Luhn valid. */
export function isPaymentCard(s) {
  const d = digitsOf(s);
  if (d.length < 13 || d.length > 19) return false;
  if (/^(\d)\1+$/.test(d)) return false;
  const prefixOk = /^4/.test(d) || /^5[1-5]/.test(d) || /^2(2[2-9]|[3-6]\d|7[01]|720)/.test(d) || /^3[47]/.test(d) ||
    /^6(011|5|4[4-9])/.test(d) || /^3(0[0-5]|[689])/.test(d) || /^35(2[89]|[3-8])/.test(d);
  return prefixOk && luhn(d);
}

/**
 * SSN shape rules published by the Social Security Administration: area 000, 666 and 900-999 are never issued,
 * group 00 and serial 0000 are never issued.
 */
export function isValidSSN(s) {
  const d = digitsOf(s);
  if (d.length !== 9) return false;
  const area = d.slice(0, 3), group = d.slice(3, 5), serial = d.slice(5);
  if (area === '000' || area === '666' || area[0] === '9') return false;
  if (group === '00' || serial === '0000') return false;
  return true;
}

/** NPI: 10 digits starting 1 or 2, Luhn check over the prefix 80840 plus the NPI. */
export function isValidNPI(s) {
  const d = digitsOf(s);
  if (d.length !== 10 || !/^[12]/.test(d)) return false;
  return luhn('80840' + d);
}

/** DEA registration number: 2 letters + 7 digits; (d1+d3+d5) + 2*(d2+d4+d6) ends in d7. */
export function isValidDEA(s) {
  const m = /^([A-Z])([A-Z9])(\d{7})$/i.exec(String(s));
  if (!m) return false;
  const d = m[3].split('').map(Number);
  const sum = d[0] + d[2] + d[4] + 2 * (d[1] + d[3] + d[5]);
  return sum % 10 === d[6];
}

const VIN_VAL = { A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9, S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9 };
const VIN_W = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
/** VIN: 17 characters without I, O, Q; position 9 check digit (49 CFR 565 scheme). */
export function isValidVIN(s) {
  const v = String(s).toUpperCase();
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(v)) return false;
  if (!/\d/.test(v) || !/[A-Z]/.test(v)) return false;
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    const c = v[i];
    const n = c >= '0' && c <= '9' ? c.charCodeAt(0) - 48 : VIN_VAL[c];
    sum += n * VIN_W[i];
  }
  const r = sum % 11;
  return v[8] === (r === 10 ? 'X' : String(r));
}

/** GS1 GTIN-14 check digit (used in GS1 UDI device identifiers). */
export function isValidGTIN(s) {
  const d = digitsOf(s);
  if (![8, 12, 13, 14].includes(d.length)) return false;
  let sum = 0;
  for (let i = d.length - 2, w = 3; i >= 0; i--, w = w === 3 ? 1 : 3) sum += (d.charCodeAt(i) - 48) * w;
  return (10 - (sum % 10)) % 10 === d.charCodeAt(d.length - 1) - 48;
}

/**
 * Medicare Beneficiary Identifier shape: 11 characters, positions
 * 1 [1-9], 2 alpha, 3 alnum, 4 digit, 5 alpha, 6 alnum, 7 digit, 8 alpha, 9 alpha, 10 digit, 11 digit,
 * letters exclude S, L, O, I, B, Z. Dashes after positions 4 and 7 are allowed in print.
 */
export function isValidMBI(s) {
  const v = String(s).toUpperCase().replace(/-/g, '');
  const A = '[AC-HJKMNP-RT-Y]', AN = '[AC-HJKMNP-RT-Y0-9]';
  return new RegExp(`^[1-9]${A}${AN}\\d${A}${AN}\\d${A}${A}\\d\\d$`).test(v);
}

export function isLeapYear(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
export function daysInMonth(y, m) { return [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; }

/** Calendar-valid date with a plausible year (1850 to 2150). */
export function isValidDate(y, m, d) {
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
  if (y < 1850 || y > 2150 || m < 1 || m > 12 || d < 1) return false;
  return d <= daysInMonth(y, m);
}

/** Whole years between a birth date and a reference date. */
export function ageAt(birth, ref) {
  let age = ref.y - birth.y;
  const bm = birth.m || 1, bd = birth.d || 1;
  if (ref.m < bm || (ref.m === bm && ref.d < bd)) age--;
  return age;
}

/** Parse an IPv4 dotted quad strictly (no leading zeros). Returns octets or null. */
export function parseIPv4(s) {
  const p = String(s).split('.');
  if (p.length !== 4) return null;
  const o = [];
  for (const x of p) {
    if (!/^\d{1,3}$/.test(x) || (x.length > 1 && x[0] === '0')) return null;
    const n = Number(x);
    if (n > 255) return null;
    o.push(n);
  }
  return o;
}

/** Classify an IPv4 address: 'public', 'private', 'documentation', or 'nonroutable' (loopback, unspecified, masks, link-local, multicast, broadcast). */
export function ipv4Kind(o) {
  const [a, b, c] = o;
  if (a === 0 || a === 127 || a >= 224) return 'nonroutable';
  if (a === 255 || (a === 169 && b === 254)) return 'nonroutable';
  if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)) return 'private';
  if ((a === 192 && b === 0 && c === 2) || (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113)) return 'documentation';
  return 'public';
}

/** Validate an IPv6 address textually. Rejects '::' and '::1'. */
export function isValidIPv6(s) {
  const v = String(s);
  if (v === '::' || v === '::1') return false;
  const dbl = v.split('::');
  if (dbl.length > 2) return false;
  const groups = (x) => (x === '' ? [] : x.split(':'));
  const left = groups(dbl[0]), right = dbl.length === 2 ? groups(dbl[1]) : [];
  const all = left.concat(right);
  if (!all.every((g) => /^[0-9A-Fa-f]{1,4}$/.test(g))) return false;
  if (dbl.length === 1 && all.length !== 8) return false;
  if (dbl.length === 2 && all.length > 7) return false;
  if (all.length < 3) return false;
  // Times such as 10:30:15 are not IPv6; require a hex letter or a 3-4 character group.
  return all.some((g) => /[A-Fa-f]/.test(g) || g.length >= 3);
}

/** ZIP3 information for the Safe Harbor three-digit rule. */
export function zip3Info(zip, restricted = RESTRICTED_ZIP3) {
  const d = digitsOf(zip).slice(0, 3);
  if (d.length < 3) return null;
  const isRestricted = restricted.includes(d);
  return { zip3: d, restricted: isRestricted, safeHarborValue: isRestricted ? '000' : d };
}

/**
 * True when a postal code value goes beyond what Safe Harbor permits: anything longer than three digits,
 * or a three-digit prefix on the restricted list. A bare unrestricted three-digit prefix is permitted.
 */
export function zipIsIdentifying(zip, restricted = RESTRICTED_ZIP3) {
  const v = String(zip).trim();
  if (/^\d{3}$/.test(v)) return restricted.includes(v);
  return /\d/.test(v);
}
