// Free-text detectors. Every detector favours precision: validators where a checksum or issuance rule exists,
// and a nearby label where the value alone is ambiguous (MRN, account, member, license numbers, names).

import { citation } from './categories.js';
import {
  isPaymentCard, isValidSSN, isValidNPI, isValidDEA, isValidVIN, isValidGTIN, isValidMBI, isValidDate,
  parseIPv4, ipv4Kind, isValidIPv6, zip3Info, ageAt,
} from './validators.js';

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
const MONTH_RE = '(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
const monthNum = (s) => MONTHS[s.slice(0, 4).toLowerCase()] || MONTHS[s.slice(0, 3).toLowerCase()];
const STATE_RE = '(?:A[LKZRS]|C[AOT]|D[EC]|FL|G[AU]|HI|I[ADLN]|K[SY]|LA|M[ADEINOPST]|N[CDEHJMVY]|O[HKR]|PA|PR|RI|S[CD]|T[NX]|UT|V[AIT]|W[AIVY])';

// Hosts whose URLs are standards or terminology identifiers, not web pages about a person.
const STANDARD_HOSTS = /^(?:www\.)?(?:hl7\.org|terminology\.hl7\.org|build\.fhir\.org|fhir\.org|loinc\.org|snomed\.info|unitsofmeasure\.org|w3\.org|www\.w3\.org|schema\.org|nlm\.nih\.gov|www\.nlm\.nih\.gov|ecfr\.gov|www\.ecfr\.gov|hhs\.gov|www\.hhs\.gov)$/i;

const DATE_LABEL = /(?:\bDOB\b|\bD\.O\.B\.?|date of birth|birth ?date|\bborn\b(?: on)?|\badmi(?:t(?:ted)?|ssion)\b(?: date| on)?|(?<![A-Za-z]\s)(?<![A-Za-z])date|\bdischarg(?:ed|e)\b(?: date| on)?|date of death|\bdied\b(?: on)?|\bdeceased\b|\bexpired\b|\bDOD\b|\bDOS\b|date of service|visit date|\bseen on\b|\bseen\b|\bvisited?\b(?: on)?|\bsurgery\b(?: on)?|\bprocedure date\b|\bencounter date\b|\bdate of admission\b|\bdate of discharge\b|\b(?:due|delivery|payment|appointment|appt|service|injury|onset|diagnosis|test|collection|specimen|follow-?up|transplant|vaccination|immuni[sz]ation|death|enrol(?:l?ment)|referral)\s+date\b|\bdate of (?:injury|onset|diagnosis|delivery|procedure|surgery|referral)\b|\bEDD\b|\bEDC\b|\bLMP\b)[\s:=#-]*(?:on\s+)?$/i;
const DOB_LABEL = /(?:\bDOB\b|\bD\.O\.B\.?|date of birth|birth ?date|\bborn\b(?: on| in)?|year of birth|\bYOB\b)[\s:=#-]*$/i;
const PHONE_LABEL = /(?:\bphone\b|\btel\b|\btelephone\b|\bcell\b|\bmobile\b|\bph\b|\bcontact number\b|\bhome\b|\bwork\b|\bcall\b)[^\n]{0,12}$/i;
const FAX_LABEL = /\b(?:fax|facsimile)\b[^\n]{0,12}$/i;
const NOT_PHONE_LABEL = /\b(?:order|invoice|ticket|tracking|confirmation|ref(?:erence)?|po|sku|part|lot|batch|build|case)\b\s*(?:no\.?|number|#|id)?\s*[:#]?\s*$/i;
const DEVICE_BEFORE = /\b(?:IMEI|IMSI|ICCID|serial|S\/N|UDI|device\s?(?:ID|identifier))\s*(?:no\.?|number|#)?\s*[:=#]?\s*$/i;
const VERSION_BEFORE = /\b(?:v|ver|version|release|build|rev|revision|firmware|os|node|python|java)\.?\s*[:=]?\s*$/i;

// Labels that introduce an identifier value. Each entry: label regex source, type, category, confidence, value rule.
const ID_LABELS = [
  { re: '(?:MRN|MR#|MR\\s?(?:No\\.?|Number)|Med(?:ical)?\\.?\\s?Rec(?:ord)?\\.?\\s?(?:No\\.?|Number|#)|Medical Record|Chart\\s?(?:No\\.?|Number|#)|Patient\\s?(?:ID|No\\.?|Number|#)|Pt\\.?\\s?ID|Hospital\\s?(?:No\\.?|Number|#))', type: 'mrn', cat: 'H', conf: 0.95, minDigits: 3 },
  { re: '(?:Member\\s?(?:ID|No\\.?|Number|#)|Subscriber\\s?(?:ID|No\\.?|Number|#)|Policy\\s?(?:ID|No\\.?|Number|#)|Insurance\\s?(?:ID|No\\.?|Number|#)|Medicaid\\s?(?:ID|No\\.?|Number|#)?|Medicare\\s?(?:ID|No\\.?|Number|#)|MBI|HICN|Beneficiary\\s?(?:ID|No\\.?|Number|#))', type: 'health_plan_id', cat: 'I', conf: 0.9, minDigits: 2 },
  { re: '(?:Account\\s?(?:ID|No\\.?|Number|#)|Acct\\.?\\s?(?:No\\.?|Number|#)?|Billing\\s?(?:Account|Acct)\\.?(?:\\s?(?:No\\.?|Number|#))?|Encounter\\s?(?:ID|No\\.?|Number|#)|FIN)', type: 'account_number', cat: 'J', conf: 0.9, minDigits: 3 },
  { re: '(?:Visit\\s?(?:ID|No\\.?|Number|#)|Case\\s?(?:No\\.?|Number|#))', type: 'visit_number', cat: 'R', conf: 0.85, minDigits: 3 },
  { re: '(?:(?:License|Licence)\\s?Plate(?:\\s?(?:No\\.?|Number|#))?|Plate(?:\\s?(?:No\\.?|Number|#))?)', type: 'license_plate', noGroups: true, cat: 'L', conf: 0.9, minDigits: 1, maxLen: 8 },
  { re: '(?:VIN)', type: 'vin', noGroups: true, cat: 'L', conf: 0.95, minDigits: 2, validate: isValidVIN, invalidPenalty: 0.5 },
  { re: "(?:Driver'?s?\\s?(?:License|Licence)(?:\\s?(?:No\\.?|Number|#))?|(?:License|Licence)\\s?(?:No\\.?|Number|#)|DL\\s?(?:No\\.?|Number|#)|DEA\\s?(?:No\\.?|Number|#)?|Certificate\\s?(?:No\\.?|Number|#)|Passport\\s?(?:No\\.?|Number|#)?|Permit\\s?(?:No\\.?|Number|#))", type: 'license_number', cat: 'K', conf: 0.9, minDigits: 2 },
  { re: '(?:Serial\\s?(?:No\\.?|Number|#)|S/N|SN|Device\\s?(?:ID|Identifier|Serial)|(?:UDI|IMEI|IMSI|ICCID|MEID)(?:\\s?(?:No\\.?|Number|#))?|Implant\\s?(?:ID|Serial)(?:\\s?(?:No\\.?|Number|#))?|Pacemaker\\s?(?:ID|Serial)(?:\\s?(?:No\\.?|Number|#))?)', type: 'device_id', cat: 'M', conf: 0.9, minDigits: 2 },
  { re: '(?:NPI)(?:\\s?(?:No\\.?|Number|#))?', type: 'npi', noGroups: true, cat: 'R', conf: 0.45, minDigits: 10, validate: isValidNPI }, // NPIs identify providers; opt in with minConfidence
  { re: '(?:Employee\\s?(?:ID|No\\.?|Number|#)|Badge\\s?(?:ID|No\\.?|Number|#)|Student\\s?(?:ID|No\\.?|Number|#))', type: 'employee_id', cat: 'R', conf: 0.8, minDigits: 3 },
];

// Bare word labels ("Account:", "Member:") are ambiguous, so the colon, # or = is required and the value must look like
// an identifier: at least 4 digits, not a date, a phone number or a season such as 2024-25, and for an all-digit value
// not a quantity: not followed by a unit or count noun ("1000 mg", "9600 baud", "1024 users"), not a short number
// (5 digits or fewer) followed by a lower-case word, and not a short round number (6 digits or fewer ending in 00).
// The label may be written Title Case, lower case or upper case.
const BARE_LABELS = [
  { re: 'Account|Encounter', type: 'account_number', cat: 'J', conf: 0.8 },
  { re: 'Member|Policy|Subscriber', type: 'health_plan_id', cat: 'I', conf: 0.8 },
  { re: 'Visit', type: 'visit_number', cat: 'R', conf: 0.75 },
  { re: 'License|Licence', type: 'license_number', cat: 'K', conf: 0.8 },
  { re: 'Serial', type: 'device_id', cat: 'M', conf: 0.8 },
  { re: 'Badge', type: 'employee_id', cat: 'R', conf: 0.7 },
];
// Ages above this are treated as not human (a building, a tree). Numeric ages from 90 up to MAX_AGE are flagged.
const MAX_AGE = 130;

// A labelled digit value written in groups: hyphen-joined groups of any size, space-joined groups of 2+ digits (so
// "Account: 12345678 2 items" keeps only the number). A last space-joined group shorter than 3 digits that is followed
// by a lower-case word, or any last space-joined group followed by a unit, is a count, not part of the value
// ("MRN 12345678 25 tablets", "Serial: 12345678 9600 baud"), and is dropped by trimGroups.
// A space-joined group that starts a date or a time ("MRN 00482913 12/01/2026", "2026-01-04", "10:30") is not taken.
const GROUPED = '\\d{2,}(?:-\\d+| \\d{2,}(?![-/:\\d]|[.,]\\d)){1,10}';
// The same with a short upper-case letter prefix ("X12 345 678", "ZZF 123 456"); the letters must be upper case.
const GROUPED_ALNUM = '[A-Z]{1,4}\\d{0,4}(?: \\d{2,}(?![-/:\\d]|[.,]\\d)){1,10}';
const NOT_BARE_VALUE = /^(?:\d{4}-\d{1,2}-\d{1,2}|\d{3}[- ]\d{3}[- ]\d{4}|\d{1,2}-\d{1,2}-\d{2,4})$/;
// A season or a year range: 2024-25, 2024-2025 (the second year follows the first).
const isSeason = (v) => { const m = /^(\d{4})-(\d{2}|\d{4})$/.exec(v); return !!m && (m[2].length === 2 ? +m[2] === (+m[1] + 1) % 100 : +m[2] === +m[1] + 1); };
const badAlnumGroup = (v) => / /.test(v) && /[A-Za-z]/.test(v) && (/[a-z]/.test(v) || v.replace(/\D/g, '').length < 5);
// Units and count nouns that turn a number into a quantity.
const UNIT_AFTER = /^\s*(?:[%$°×]|(?:USD|EUR|GBP|CAD|AUD|units?|mg|mcg|ug|g|kg|ml|l|mm|cm|m|km|in|ft|lbs?|oz|baud|bps|kbps|mbps|gbps|hz|khz|mhz|ghz|v|mah|w|kw|rpm|ms|s|secs?|seconds?|mins?|minutes?|hours?|hrs?|days?|weeks?|months?|years?|users?|accounts?|members?|customers?|clients?|people|patients?|steps?|points?|pts|items?|tabs?|tablets?|pills?|doses?|calories|kcal|bugs?|tickets?|issues?|errors?|records?|rows?|requests?|visits?|views?|page\s?views|seats?|licen[cs]es?|credits?|dollars?|cents?|percent|pages?|files?|bytes?|kb|mb|gb|tb|times|x)\b)/i;
const trimGroups = (v, after) => ((/ \d{1,2}$/.test(v) && /^\s+[a-z]/.test(after)) || (/ \d+$/.test(v) && UNIT_AFTER.test(after)) ? v.replace(/ \d+$/, '') : v);
const isQuantity = (v, after) => /^\d+$/.test(v) && (UNIT_AFTER.test(after) || (v.length <= 5 && /^\s+[a-z]/.test(after)) || (v.length <= 6 && /00$/.test(v)));
const anyCase = (alts) => alts.split('|').flatMap((w) => [w, w.toLowerCase(), w.toUpperCase()]).join('|');

// Generic labels must be capitalised as written (Name:, Patient:); relationship words may be any case (mother:, Spouse:).
const NAME_LABEL = "(?:Patient(?:'s)?\\s?Name|Patient|Pt|Name|NAME|Full\\s?Name|Legal\\s?Name|Member\\s?Name|Subscriber(?:\\s?Name)?|Insured(?:\\s?Name)?|Guarantor(?:\\s?Name)?|Employer|Maiden\\s?Name|Alias|AKA|PATIENT|PATIENT\\s?NAME)";
const REL_LABEL = "(?:mother(?:'s\\s?maiden\\s?name)?|father|spouse|husband|wife|son|daughter|sister|brother|parent|guardian|caregiver|next\\s?of\\s?kin|NOK|emergency\\s?contact)";
// A Title Case name word, allowing one inner capital (McDonald, MacKenzie, DeShawn, LeBron, DuBois), an apostrophe
// prefix (O'Brien, D'Angelo) and hyphenated parts (Smith-Testcase, Anne-Marie).
const TITLE_WORD = "[A-Z](?:[a-z]+(?:[A-Z][a-z]+)?|['’][A-Z][a-z]+)(?:[-'’][A-Z]?[a-z]+(?:[A-Z][a-z]+)?)*";
// An ALL CAPS name word (MCDONALD, O'BRIEN, SMITH-TESTCASE).
const CAPS_WORD = "[A-Z](?:[A-Z]+|['’][A-Z]{2,})(?:[-'’][A-Z]+)*";
const NAME_TOKEN = `(?:(?:${TITLE_WORD}|${CAPS_WORD})(?![A-Za-z0-9])|[A-Z]\\.)`;
// Lower-case surname particles allowed between name words (Pieter van der Testcase, Maria de la Fakename).
const PARTICLE = '(?:van|von|der|den|de|del|della|di|da|du|la|le|dos|das|ten|ter|bin|ibn|al|el|y)';
const PARTICLE_RE = new RegExp(`^${PARTICLE}$`);
const NAME_STOP = new Set(['Unknown', 'None', 'Not', 'No', 'N', 'The', 'A', 'An', 'Is', 'Was', 'Has', 'Room', 'Bed', 'Ward', 'Discharged', 'Admitted', 'Stable', 'Male', 'Female', 'Other', 'Yes', 'Self', 'Same', 'Pending', 'Denies', 'Reports', 'Presents', 'States', 'With', 'In', 'On', 'At', 'For', 'To', 'Of', 'And', 'UNKNOWN', 'NONE', 'NA', 'TBD', 'ID', 'MRN', 'DOB',
  // label words that often follow a name after a comma ("Patient: Jane Testcase, Account # 1234")
  'Account', 'Acct', 'Member', 'Policy', 'Plan', 'Group', 'Phone', 'Tel', 'Cell', 'Email', 'Fax', 'Address', 'Age', 'Sex', 'Gender', 'Date', 'Visit', 'Encounter', 'Seen', 'SSN', 'Insurance', 'Chart', 'Case', 'Serial', 'License', 'Passport', 'Born', 'Died', 'Diagnosis', 'Dx', 'Allergies', 'Status', 'Admission', 'Discharge', 'Ticket', 'Order', 'ACCOUNT', 'PHONE', 'SEX', 'AGE']);

// Person words and pronouns that make a number after "turned" or "aged" an age.
const PERSON_ALT = 'patient|pt|he|she|they|i|we|him|her|man|woman|men|women|male|female|lady|gentleman|boy|girl|mother|father|mom|mum|dad|grandmother|grandfather|grandma|grandpa|granny|nana|wife|husband|spouse|partner|son|daughter|sister|brother|aunt|uncle|resident|residents|client|veteran|widow|widower|individual|person|adult|adults|patients|people|friend|neighbor|neighbour|sibling|siblings|child|parent|parents|guardian|caregiver|cousin|niece|nephew|grandson|granddaughter|grandparent|stepmother|stepfather|fiance|fiancee|pts|elder|senior|centenarian|twin|twins';
const PERSON_WORDS = new Set(PERSON_ALT.split('|'));
const PERSON_AFTER = new RegExp(`^\\s+(?:${PERSON_ALT})\\b`, 'i');
// "aged N years" followed by "in" or "inside" and a container or medium word is a thing being aged ("aged 100 years in
// oak casks"). Nothing else drops "aged N years" ("aged 96 years at diagnosis" is an age).
const THING_AGING_AFTER = /^\s+(?:in|inside)\s+(?:(?:the|a|an|new|old|french|american|charred|used|stainless|wooden|oak|sherry|bourbon)\s+){0,2}(?:oak|barrels?|casks?|bottles?|cellars?|steel|wood|tanks?|vats?|kegs?|amphorae?|caves?|tuns?|butts?|hogsheads?|puncheons?|clay|concrete)\b/i;
// Relationship words that, followed by a name, make the name a person ("her father John turned 90").
const REL_WORDS = 'mother|father|mom|mum|dad|grandmother|grandfather|grandma|grandpa|granny|nana|wife|husband|spouse|partner|son|daughter|sister|brother|aunt|uncle|cousin|niece|nephew|grandson|granddaughter|friend|neighbor|neighbour';
// Units after a number that make it a quantity rather than an age ("aged 90 days", "age 100 percent").
const AGE_UNIT_AFTER = /^\s*(?:-\s*)?(?:[%°]|(?:days?|weeks?|wks?|months?|mos?|hours?|hrs?|minutes?|mins?|seconds?|secs?|degrees?|percent|points?|mg|g|kg|ml|cm|mm|km|miles?|feet|ft|metres?|meters?|steps?|times|x)\b)/i;

/** Ranges of Markdown code (fenced blocks and inline spans). */
function codeRanges(text) {
  const out = [];
  const re = /```[\s\S]*?(?:```|$)|`[^`\n]+`/g;
  let m;
  while ((m = re.exec(text))) out.push([m.index, m.index + m[0].length]);
  return out;
}

export function refParts(date) {
  const now = date instanceof Date ? date : new Date();
  return { y: now.getUTCFullYear(), m: now.getUTCMonth() + 1, d: now.getUTCDate() };
}

/**
 * Scan free text. Returns raw findings (before the confidence filter) with offsets into `text`.
 * opts.referenceDate: Date used for age-over-89 checks (default now).
 */
export function detectText(text, opts = {}) {
  const src = String(text == null ? '' : text);
  const ref = refParts(opts.referenceDate);
  const restricted = opts.restrictedZip3;
  const code = codeRanges(src);
  const inCode = (i) => code.some(([a, b]) => i >= a && i < b);
  const out = [];
  const before = (i, n = 40) => src.slice(Math.max(0, i - n), i);
  const add = (type, cat, start, end, confidence, rule, extra) => {
    if (end <= start) return;
    out.push(Object.assign({ type, category: cat, start, end, match: src.slice(start, end), confidence: Math.round(confidence * 100) / 100, rule: `${rule} [${citation(cat)}]` }, extra || {}));
  };
  const each = (re, fn) => { re.lastIndex = 0; let m; while ((m = re.exec(src))) { fn(m); if (m[0] === '') re.lastIndex++; } };

  // F: email
  each(/(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,24}(?![A-Za-z0-9-])/g, (m) => {
    add('email', 'F', m.index, m.index + m[0].length, 0.95, 'email-shape');
  });

  // N: URLs (standards and terminology hosts are skipped)
  each(/\b(?:https?:\/\/|www\.)[^\s<>"'`]+/gi, (m) => {
    const raw = m[0].replace(/[.,;:!?)\]}]+$/, '');
    const host = raw.replace(/^https?:\/\//i, '').split(/[/?#:]/)[0];
    if (!host.includes('.') || STANDARD_HOSTS.test(host)) return;
    add('url', 'N', m.index, m.index + raw.length, inCode(m.index) ? 0.45 : 0.7, 'url-shape');
  });

  // O: IPv4
  each(/(?<![\w.])(\d{1,3}(?:\.\d{1,3}){3})(?![\w]|\.\d)/g, (m) => {
    const o = parseIPv4(m[1]);
    if (!o) return;
    if (VERSION_BEFORE.test(before(m.index, 14))) return;
    const kind = ipv4Kind(o);
    if (kind === 'nonroutable') return;
    let c = kind === 'public' ? 0.85 : kind === 'documentation' ? 0.6 : 0.45;
    if (/\bIP(?:v4)?(?:\s?address)?\s*[:=]?\s*$/i.test(before(m.index, 16))) c += 0.1;
    if (inCode(m.index)) c -= 0.35;
    add('ip_address', 'O', m.index, m.index + m[1].length, c, `ipv4-${kind}`);
  });

  // O: IPv6
  each(/(?<![\w:.])((?:[0-9A-Fa-f]{0,4}:){2,7}[0-9A-Fa-f]{0,4})(?![\w:])/g, (m) => {
    if (!isValidIPv6(m[1])) return;
    add('ip_address', 'O', m.index, m.index + m[1].length, inCode(m.index) ? 0.4 : 0.75, 'ipv6');
  });

  // G: SSN
  each(/(?<![\d-])(\d{3})([- ])(\d{2})\2(\d{4})(?![\d-])/g, (m) => {
    if (!isValidSSN(m[1] + m[3] + m[4])) return;
    let c = m[2] === '-' ? 0.9 : 0.7;
    if (/\b(?:SSN|SS#|social security)/i.test(before(m.index, 30))) c = 0.98;
    add('ssn', 'G', m.index, m.index + m[0].length, c, 'ssn-ssa-issuance-rules');
  });
  each(/\b(?:SSN|SS#|Social Security(?:\s?(?:Number|No\.?|#))?)\s*[:#=]?\s*(\d{9})\b/gi, (m) => {
    if (!isValidSSN(m[1])) return;
    const s = m.index + m[0].length - 9;
    add('ssn', 'G', s, s + 9, 0.95, 'ssn-labeled');
  });

  // J: payment card numbers (Luhn + issuer prefix)
  each(/(?<![\d-])\d(?:[ -]?\d){12,18}(?![\d-])/g, (m) => {
    if (!isPaymentCard(m[0])) return;
    const seps = m[0].replace(/\d/g, '');
    if (seps.length && !/^( +| *|-+)$/.test(seps)) return;
    // A Luhn-valid number right after a device label (an IMEI, a serial) is a device identifier (M), never dropped.
    if (DEVICE_BEFORE.test(before(m.index, 24))) add('device_id', 'M', m.index, m.index + m[0].length, 0.9, 'device-id-luhn-after-device-label');
    else add('payment_card', 'J', m.index, m.index + m[0].length, 0.9, 'payment-card-luhn');
  });

  // D/E: phone and fax numbers (NANP shape with separators, or + international)
  const phone = (start, end, base, rule) => {
    const b = before(start, 30);
    if (NOT_PHONE_LABEL.test(before(start, 24))) return;
    const isFax = FAX_LABEL.test(b);
    let c = base;
    // Toll-free numbers (800, 888, 877, 866, 855, 844, 833) are almost always businesses.
    const tollFree = /^\D*(?:\+?1\D*)?\(?8(00|88|77|66|55|44|33)\b/.test(src.slice(start, end));
    if (tollFree) { add('phone', 'D', start, end, 0.45, `${rule}-toll-free`); return; }
    if (isFax || PHONE_LABEL.test(b)) c = Math.max(c, 0.95);
    add(isFax ? 'fax' : 'phone', isFax ? 'E' : 'D', start, end, c, rule);
  };
  each(/(?<![\w+(-])(?:\+?1[\s.-]?)?(?:\(\s?[2-9]\d{2}\s?\)\s?|[2-9]\d{2}[\s.-])[2-9]\d{2}[\s.-]\d{4}(?![\w-]|\.\d)/g, (m) => {
    phone(m.index, m.index + m[0].length, 0.85, 'phone-nanp');
  });
  each(/(?<![\w+])\+([2-9]\d{0,2})[\s.-]?(?:\(\d{1,4}\)[\s.-]?)?\d{1,4}(?:[\s.-]?\d{2,4}){2,4}(?![\w-])/g, (m) => {
    const digits = m[0].replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 15) return;
    phone(m.index, m.index + m[0].length, 0.75, 'phone-international');
  });
  each(/\b(?:phone|tel|telephone|cell|mobile|fax|ph)\b\.?\s*(?:#|no\.?|number)?\s*[:=]?\s*(\d{10})\b/gi, (m) => {
    const s = m.index + m[0].length - 10;
    const isFax = /fax/i.test(m[0]);
    add(isFax ? 'fax' : 'phone', isFax ? 'E' : 'D', s, s + 10, 0.9, 'phone-labeled-digits');
  });

  // C: dates more specific than the year
  const date = (start, end, y, mo, d, base, rule) => {
    if (!isValidDate(y, mo, d)) return;
    if (VERSION_BEFORE.test(before(start, 14))) return;
    const b = before(start, 32);
    const labeled = DATE_LABEL.test(b);
    const isDob = DOB_LABEL.test(b);
    let c = labeled ? 0.95 : base;
    if (inCode(start)) c -= 0.3;
    const extra = { parts: { y, m: mo, d } };
    if (isDob) {
      extra.dateRole = 'birth';
      if (ageAt({ y, m: mo, d }, ref) > 89) extra.ageOver89 = true;
    }
    add('date', 'C', start, end, c, rule, extra);
  };
  each(/(?<![\d.\-/])(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?(?![\d/]|[-.]\d)/g, (m) => {
    date(m.index, m.index + m[0].length, +m[1], +m[2], +m[3], 0.8, 'date-iso');
  });
  each(/(?<![\d/.-])(\d{1,2})([/-])(\d{1,2})\2(\d{4}|\d{2})(?![\d/]|[-.]\d)/g, (m) => {
    let y = +m[4];
    if (m[4].length === 2) y += y > (ref.y % 100) + 1 ? 1900 : 2000;
    const a = +m[1], b = +m[3];
    let mo = a, d = b;
    if (!isValidDate(y, a, b) && isValidDate(y, b, a)) { mo = b; d = a; }
    const base = m[4].length === 4 ? (m[2] === '/' ? 0.8 : 0.7) : (m[2] === '/' ? 0.65 : 0.5);
    date(m.index, m.index + m[0].length, y, mo, d, base, 'date-numeric');
  });
  each(new RegExp(`\\b${MONTH_RE}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, 'g'), (m) => {
    date(m.index, m.index + m[0].length, +m[3], monthNum(m[1]), +m[2], 0.8, 'date-month-name');
  });
  each(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH_RE}\\.?,?\\s+(\\d{4})\\b`, 'g'), (m) => {
    date(m.index, m.index + m[0].length, +m[3], monthNum(m[2]), +m[1], 0.8, 'date-day-month-name');
  });
  each(new RegExp(`\\b${MONTH_RE}\\.?,?\\s+(\\d{4})\\b`, 'g'), (m) => {
    const y = +m[2], mo = monthNum(m[1]);
    if (y < 1850 || y > 2150) return;
    const b = before(m.index, 32);
    const labeled = DATE_LABEL.test(b);
    const extra = { parts: { y, m: mo } };
    if (DOB_LABEL.test(b) && ageAt({ y, m: mo, d: 1 }, ref) > 89) extra.ageOver89 = true;
    add('date', 'C', m.index, m.index + m[0].length, labeled ? 0.85 : 0.45, 'date-month-year', extra);
  });
  each(/(?<![\d/.-])(0?[1-9]|1[0-2])\/(\d{4})(?![\d/]|[-.]\d)/g, (m) => {
    const y = +m[2], mo = +m[1];
    if (y < 1850 || y > 2150 || VERSION_BEFORE.test(before(m.index, 14))) return;
    const b = before(m.index, 32);
    const extra = { parts: { y, m: mo } };
    if (DOB_LABEL.test(b) && ageAt({ y, m: mo, d: 1 }, ref) > 89) extra.ageOver89 = true;
    add('date', 'C', m.index, m.index + m[0].length, DATE_LABEL.test(b) ? 0.85 : 0.45, 'date-month-year-numeric', extra);
  });
  each(/\b(?:DOB|D\.O\.B\.?|date of birth|birth ?date|born(?: on)?|admitted(?: on)?|discharged(?: on)?|date of death|DOD|DOS|date of service)\s*[:=#-]?\s*((\d{4})(\d{2})(\d{2}))\b/gi, (m) => {
    const s = m.index + m[0].length - 8;
    date(s, s + 8, +m[2], +m[3], +m[4], 0.9, 'date-compact-labeled');
  });
  // C: a year alone that is indicative of an age over 89 (birth year)
  each(/\b(?:DOB|D\.O\.B\.?|date of birth|birth ?date|born(?: in)?|year of birth|YOB|birth year)\s*[:=#-]?\s*(\d{4})(?![\d/-]|\.\d)/gi, (m) => {
    const y = +m[1];
    // Born in year y turns 90 during year ref.y - 90 + ... : definitely over 89 once ref.y - y - 1 > 89, and either 89 or 90
    // for the whole year before that (the birthday is unknown), so the ambiguous year is flagged with a lower confidence.
    if (y < 1850 || ref.y - y <= 89) return;
    const sure = ref.y - y - 1 > 89;
    const s = m.index + m[0].length - 4;
    add('date', 'C', s, s + 4, sure ? 0.85 : 0.6, 'birth-year-indicates-age-over-89', Object.assign({ parts: { y }, dateRole: 'birth', ageOver89: true }, sure ? {} : { ageAmbiguous: true }));
  });

  // C: ages over 89, as digits (90 to MAX_AGE) or words (ninety to one hundred and thirty). A number is an age only in an
  // age construction or with a person nearby:
  //   "N years old", "N-year-old", "N y/o", "N yo", "N years of age"                         always
  //   "age N", "age: N"                                                                       unless a unit follows
  //   "aged N" (and "aged N years")   when followed by the end of the clause or a person noun, or a person word is
  //                                   among the four words before it; never when a unit follows ("aged 90 days")
  //   "N years" / "N yrs"             only after "<person word> is/was" ("pt is 92 yrs"); otherwise below threshold
  //   "turned N"                      only when a person word or pronoun is among the four words before it
  const W_UNITS = 'one|two|three|four|five|six|seven|eight|nine';
  const WORDS = `(?:(?:one|a)\\s+hundred(?:(?:\\s+and)?[\\s-]+(?:${W_UNITS}|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty(?:[\\s-]+(?:${W_UNITS}))?|thirty))?|ninety(?:[\\s-]+(?:${W_UNITS}))?)`;
  const NUM = `(\\d{2,3}|${WORDS})`;
  const inRange = (v) => !/^\d/.test(v) || (+v >= 90 && +v <= MAX_AGE);
  const ruleFor = (v, base) => (/^\d/.test(v) ? base : base.replace('age-over-89', 'age-over-89-words'));
  const clauseWords = (i) => (src.slice(Math.max(0, i - 80), i).split(/[.;!?\n]/).pop().toLowerCase().match(/[a-z']+/g) || []).slice(-4);
  const personSubject = (i) => clauseWords(i).some((w) => PERSON_WORDS.has(w.replace(/'s$/, '')));
  // A unit after the number, also after a range ("aged 90-95 days"), makes it a duration, not an age.
  const unitAfter = (after) => AGE_UNIT_AFTER.test(after) || AGE_UNIT_AFTER.test(after.replace(/^\s*(?:-|to|and|or|,)\s*\d{1,3}/i, '#').slice(1));
  // A name right before "turned" counts only after an honorific (Mr Example) or a relationship word (my aunt Mary).
  // A bare capitalised subject ("Jane turned 90", "Build Number turned 100") is not taken.
  const nameBefore = new RegExp(`(?:\\b(?:Mr|Mrs|Ms|Miss|Mx|Dr)\\.?|\\b(?:${anyCase(REL_WORDS)}))[ \\t]+${TITLE_WORD}(?:[ \\t]+${TITLE_WORD})?[ \\t]+(?:just[ \\t]+|recently[ \\t]+|has[ \\t]+|had[ \\t]+)?$`);
  const nameSubject = (i) => nameBefore.test(src.slice(Math.max(0, i - 80), i).split(/(?<!\b(?:Mr|Mrs|Ms|Mx|Dr))[.;!?\n]/).pop());
  const endOrPerson = (after) => /^\s*(?:[.,;:!?)\]]|$)/.test(after) || PERSON_AFTER.test(after);
  const personIs = new RegExp(`\\b(?:${PERSON_ALT})\\s+(?:is|was|now)\\s+(?:now\\s+|about\\s+|nearly\\s+|almost\\s+|over\\s+)?$`, 'i');
  each(new RegExp(`\\b${NUM}[\\s-]*(years?|yrs?|y\\/o|y\\.o\\.?|yo)(?![A-Za-z])((?:[\\s-]*old|\\s+of\\s+age)?)`, 'gi'), (m) => {
    if (!inRange(m[1])) return;
    const end = m.index + m[0].length;
    let c = 0.45;
    if (m[3] || !/^(?:years?|yrs?)$/i.test(m[2])) c = 0.95;
    else if (/\bage[ds]?\s*[:=]?\s*$/i.test(before(m.index, 10)) && !THING_AGING_AFTER.test(src.slice(end, end + 50))) c = 0.95;
    else if (personIs.test(before(m.index, 40))) c = 0.85;
    add('age', 'C', m.index, end, c, ruleFor(m[1], 'age-over-89'));
  });
  each(new RegExp(`\\b(age|aged)\\s*[:=]?\\s*${NUM}(?![A-Za-z0-9])(?![\\s-]*(?:years?|yrs?|y\\/o|y\\.o|yo)\\b)`, 'gi'), (m) => {
    if (!inRange(m[2])) return;
    const s = m.index + m[0].length - m[2].length, after = src.slice(s + m[2].length, s + m[2].length + 30);
    if (unitAfter(after)) return;
    add('age', 'C', s, s + m[2].length, 0.9, ruleFor(m[2], 'age-over-89-labeled'));
  });
  each(new RegExp(`\\baged?\\s*[:=]?\\s*(?:\\d{2,3}|${WORDS})(?:\\s*,\\s*|\\s+(?:and|or|to|&)\\s+|\\s*-\\s*)${NUM}(?![A-Za-z0-9])(?![\\s-]*(?:years?|yrs?|y\\/o|y\\.o|yo)\\b)`, 'gi'), (m) => {
    const s = m.index + m[0].length - m[1].length;
    if (!inRange(m[1]) || unitAfter(src.slice(s + m[1].length, s + m[1].length + 30))) return;
    add('age', 'C', s, s + m[1].length, 0.9, ruleFor(m[1], 'age-over-89-labeled'));
  });
  each(new RegExp(`\\bturned\\s+${NUM}(?=\\s*(?:years?\\b|in\\b|on\\b|last\\b|this\\b|today|yesterday|recently|and\\b|but\\b|so\\b|we\\b|i\\b|he\\b|she\\b|they\\b|[.,;!]|$))`, 'gi'), (m) => {
    if (!inRange(m[1]) || !(personSubject(m.index) || nameSubject(m.index))) return;
    const s = m.index + m[0].length - m[1].length;
    add('age', 'C', s, s + m[1].length, 0.9, 'age-over-89-turned');
  });

  // B: ZIP codes
  const zip = (start, end, c, rule) => {
    add('zip', 'B', start, end, c, rule, { zip3: zip3Info(src.slice(start, end), restricted) });
  };
  each(new RegExp(`\\b${STATE_RE}\\.?,?\\s+(\\d{5}(?:-\\d{4})?)(?![\\d-])`, 'g'), (m) => {
    const s = m.index + m[0].length - m[1].length;
    zip(s, s + m[1].length, 0.9, 'zip-after-state');
  });
  each(/\b(?:ZIP-?3|ZIP\s?prefix|(?:3|three)-digit\s+ZIP(?:\s?code)?|ZIP(?:\s?code)?|ZIP\+4|postal\s?code|zipcode)\s*[:#=]?\s*(\d{5}(?:-\d{4})?|\d{3})(?![\d-])/gi, (m) => {
    const s = m.index + m[0].length - m[1].length;
    if (m[1].length === 3) {
      const z = zip3Info(m[1], restricted);
      if (z && z.restricted) add('zip', 'B', s, s + 3, 0.9, 'zip3-restricted-prefix', { zip3: z });
      return;
    }
    zip(s, s + m[1].length, 0.95, 'zip-labeled');
  });
  each(/(?<![\d-])(\d{5}-\d{4})(?![\d-])/g, (m) => zip(m.index, m.index + m[1].length, 0.65, 'zip-plus-4-shape'));

  // B: street addresses, PO boxes, and the city between a street and a state
  const cityAfter = (end) => {
    const tail = new RegExp(`^,?[ \\t]+([A-Z][a-zA-Z.'-]+(?:[ \\t][A-Z][a-zA-Z.'-]+){0,3}),[ \\t]+${STATE_RE}\\b`).exec(src.slice(end, end + 60));
    if (!tail) return;
    const cs = end + tail[0].indexOf(tail[1]);
    add('city', 'B', cs, cs + tail[1].length, 0.85, 'city-before-state');
  };
  const SUFFIX = '(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct|Way|Place|Pl|Terrace|Ter|Parkway|Pkwy|Highway|Hwy|Circle|Cir|Trail|Trl|Square|Sq)';
  each(new RegExp(`\\b\\d{1,6}[ \\t]+(?:[NSEW]\\.?[ \\t]+)?(?:(?:[A-Z][a-z]+|\\d{1,3}(?:st|nd|rd|th))\\.?[ \\t]+){1,4}${SUFFIX}\\b\\.?(?:,?[ \\t]+(?:Apt|Apartment|Unit|Suite|Ste|#)\\.?[ \\t]*[A-Z0-9-]+)?`, 'g'), (m) => {
    const end = m.index + m[0].length;
    add('street_address', 'B', m.index, end, 0.85, 'street-address');
    cityAfter(end);
  });
  each(/\bP\.?\s?O\.?\s?Box\s+\d{1,6}\b/gi, (m) => {
    add('street_address', 'B', m.index, m.index + m[0].length, 0.85, 'po-box');
    cityAfter(m.index + m[0].length);
  });
  each(/\b(?:City|Town|County|Parish|Precinct|Village|Borough)\s*:\s*([A-Z][A-Za-z.'-]+(?:[ \t][A-Z][A-Za-z.'-]+){0,3})/g, (m) => {
    const s = m.index + m[0].length - m[1].length;
    add('city', 'B', s, s + m[1].length, 0.85, 'geo-labeled');
  });

  // A: names, only with a label or an honorific
  // The name tokens after a label must be capitalised (checked with a sticky regex at the end of the label).
  const nameTokens = new RegExp(`${NAME_TOKEN}(?:,?[ \\t]+(?:${PARTICLE}[ \\t]+){0,2}${NAME_TOKEN}){0,3}`, 'y');
  const labelRuns = [new RegExp(`\\b${NAME_LABEL}\\s*(?::|=|\\bis\\b)[ \\t]*`, 'g'), new RegExp(`\\b${REL_LABEL}\\s*(?::|=|\\bis\\b)[ \\t]*`, 'gi')];
  for (const labelRe of labelRuns) each(labelRe, (lm) => {
    nameTokens.lastIndex = lm.index + lm[0].length;
    const tm = nameTokens.exec(src);
    if (!tm) return;
    const m = { index: lm.index, 0: lm[0] + tm[0], 1: tm[0] };
    const toks = m[1].replace(/[ \t]+$/, '').split(/,?[ \t]+/);
    while (toks.length && (NAME_STOP.has(toks[toks.length - 1].replace(/\.$/, '')) || PARTICLE_RE.test(toks[toks.length - 1]))) toks.pop();
    if (!toks.length || NAME_STOP.has(toks[0].replace(/\.$/, ''))) return;
    const single = toks.filter((t) => !PARTICLE_RE.test(t)).length === 1;
    if (single && !/(?:Name|Mother|Father|Spouse|Guardian|Guarantor|Insured|Subscriber|Maiden|Alias|AKA|Kin)/i.test(m[0].slice(0, m[0].length - m[1].length))) return;
    if (single && /^[A-Z]\.$/.test(toks[0])) return;
    // Rebuild the matched span up to the last kept token.
    const last = toks[toks.length - 1];
    const s = m.index + m[0].length - m[1].length;
    const e = s + m[1].lastIndexOf(last) + last.length;
    add('name', 'A', s, e, single ? 0.7 : 0.85, 'name-labeled');
  });
  // Relationship or role word followed directly by a Title Case name (no colon): "husband Robert Testperson",
  // "Daughter, Mary Samplerson", "Patient Jane Fakename". Needs at least two Title Case tokens.
  const TITLE = TITLE_WORD;
  const titleStart = /^[A-Z](?:[a-z]|['\u2019][A-Z])/;
  const NOT_NAME = /^(?:Portal|Care|Safety|Services?|Experience|Access|Records?|Name|ID|Information|Education|Advocate|Relations|Account|Chart|Summary|List|Status|Room|Request|Reported|Outcomes?|Satisfaction|Centered|Centred|Data|Health|Engagement|Intake|Registration|Financial|Transport|Day|Of|The|And|In|With|Was|Is|Has|Had|Called|Reports|States|Denies)$/;
  each(new RegExp(`\\b(?:patient|pt|husband|wife|spouse|partner|son|daughter|mother|father|sister|brother|parent|guardian|caregiver|grandson|granddaughter|grandmother|grandfather|niece|nephew|aunt|uncle|fianc[eé]e?)(?:'s)?,?[ \\t]+(${TITLE}(?:[ \\t]+(?:[A-Z]\\.[ \\t]+)?${TITLE}){1,2})(?![A-Za-z])`, 'gi'), (m) => {
    // The regex runs case-insensitively for the role word, so trim trailing tokens that are not Title Case.
    const parts = m[1].split(/([ \t]+)/);
    while (parts.length && !titleStart.test(parts[parts.length - 1])) parts.splice(-2, 2);
    let lead = 0;
    while (parts.length > 2 && !titleStart.test(parts[0])) { lead += parts[0].length + parts[1].length; parts.splice(0, 2); }
    const kept = parts.join('');
    const toks = kept.split(/[ \t]+/).filter((t) => !/^[A-Z]\.$/.test(t));
    if (toks.length < 2 || toks.some((t) => NOT_NAME.test(t) || !titleStart.test(t))) return;
    const s = m.index + m[0].length - m[1].length + lead;
    add('name', 'A', s, s + kept.length, 0.7, 'name-after-relationship-word');
  });
  each(new RegExp(`\\b(?:Mr|Mrs|Ms|Miss|Mx)\\.?[ \\t]+(${TITLE_WORD}(?:[ \\t]+${TITLE_WORD})?)(?![A-Za-z])`, 'g'), (m) => {
    const s = m.index + m[0].length - m[1].length;
    add('name', 'A', s, s + m[1].length, 0.75, 'name-honorific');
  });

  // Labeled identifiers (MRN, member, account, license, device, NPI, ...)
  for (const L of ID_LABELS) {
    each(new RegExp(`(?<![A-Za-z0-9()])${L.re}(?![A-Za-z])\\s*(?:[:#=]|\\bis\\b)?\\s*#?\\s*(${L.noGroups ? '' : `${GROUPED}|${GROUPED_ALNUM}|`}[A-Z0-9](?:[A-Z0-9-]{1,22}[A-Z0-9])?)(?![A-Za-z0-9])`, 'gi'), (m) => {
      const v = trimGroups(m[1], src.slice(m.index + m[0].length, m.index + m[0].length + 20));
      const digits = v.replace(/\D/g, '').length;
      if (digits < L.minDigits || v.length < 3 || badAlnumGroup(v)) return;
      if (L.maxLen && v.length > L.maxLen) return;
      if (/^\d{4}$/.test(v) && +v > 1850 && +v < 2150) return;
      let c = L.conf;
      if (L.validate && !L.validate(v)) c -= L.invalidPenalty || 0.3;
      const s = m.index + m[0].length - m[1].length;
      add(L.type, L.cat, s, s + v.length, c, `${L.type}-labeled`);
    });
  }

  for (const L of BARE_LABELS) {
    each(new RegExp(`(?<![A-Za-z0-9()])(?:${anyCase(L.re)})\\s*[:#=]\\s*#?\\s*(${GROUPED}|${GROUPED_ALNUM}|[A-Z0-9](?:[A-Z0-9-]{2,22}[A-Z0-9])?)(?![A-Za-z0-9])`, 'g'), (m) => {
      const after = src.slice(m.index + m[0].length, m.index + m[0].length + 30);
      const v = trimGroups(m[1], after);
      if (v.replace(/\D/g, '').length < 4 || NOT_BARE_VALUE.test(v) || isSeason(v) || badAlnumGroup(v)) return;
      if (/^\d{4}$/.test(v) && +v > 1850 && +v < 2150) return;
      const s = m.index + m[0].length - m[1].length;
      if (isQuantity(v, src.slice(s + v.length, s + v.length + 30))) return;
      add(L.type, L.cat, s, s + v.length, L.conf, `${L.type}-bare-label`);
    });
  }

  // Validated identifiers that are specific enough without a label
  each(/\b[A-HJ-NPR-Z0-9]{17}\b/g, (m) => { if (isValidVIN(m[0])) add('vin', 'L', m.index, m.index + 17, 0.8, 'vin-check-digit'); });
  each(/\b[1-9][A-Z][A-Z0-9]\d-?[A-Z][A-Z0-9]\d-?[A-Z]{2}\d{2}\b/g, (m) => { if (isValidMBI(m[0])) add('health_plan_id', 'I', m.index, m.index + m[0].length, 0.75, 'mbi-format'); });
  each(/\b[ABCDEFGHJKLMPRSTUX][A-Z9]\d{7}\b/g, (m) => { if (isValidDEA(m[0])) add('license_number', 'K', m.index, m.index + 9, 0.6, 'dea-check-digit'); });
  each(/\(01\)(\d{14})(?:\([0-9]{2,4}\)[A-Za-z0-9-]+)*/g, (m) => { if (isValidGTIN(m[1])) add('device_id', 'M', m.index, m.index + m[0].length, 0.92, 'gs1-udi'); });

  // Q: inline images
  each(/data:image\/[a-z+.-]+;base64,[A-Za-z0-9+/=]{20,}/gi, (m) => add('image', 'Q', m.index, m.index + m[0].length, 0.6, 'inline-image'));

  return out;
}

/** Drop overlapping findings, keeping the higher confidence (then the longer) one. */
export function resolveOverlaps(findings) {
  const ranked = findings.slice().sort((a, b) => (b.confidence - a.confidence) || ((b.end - b.start) - (a.end - a.start)) || (a.start - b.start));
  const kept = [];
  for (const f of ranked) {
    if (f.start == null) { kept.push(f); continue; }
    if (kept.some((k) => k.start != null && k.start < f.end && f.start < k.end)) continue;
    kept.push(f);
  }
  return kept.sort((a, b) => (a.start ?? Infinity) - (b.start ?? Infinity) || a.end - b.end);
}
