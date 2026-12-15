/* compact FHIR R4 (4.0.1) structural check for the resources and elements the HL7 v2 to FHIR mapping emits.
   Not a full validator: it knows only the resource types and elements this tool produces, and reports anything else as
   unknown. It checks element names, cardinality, primitive formats (R4 regular expressions), required bindings, a few
   invariants (ele-1, cpt-2, qty-3, obs-3, obs-6, org-1, app-2, app-3, att-1, bdl-7, bdl-12, per-1) and that every
   urn:uuid reference resolves inside the Bundle. Pure functions, no network. Browser (window.FHIRCHECK) and Node. */
  const YR = '([0-9]([0-9]([0-9][1-9]|[1-9]0)|[1-9]00)|[1-9]000)';
  const TZ = '(Z|(\\+|-)((0[0-9]|1[0-3]):[0-5][0-9]|14:00))';
  const TIME = '([01][0-9]|2[0-3]):[0-5][0-9]:([0-5][0-9]|60)(\\.[0-9]+)?';
  const RE = {
    date: new RegExp('^' + YR + '(-(0[1-9]|1[0-2])(-(0[1-9]|[1-2][0-9]|3[0-1]))?)?$'),
    dateTime: new RegExp('^' + YR + '(-(0[1-9]|1[0-2])(-(0[1-9]|[1-2][0-9]|3[0-1])(T' + TIME + TZ + ')?)?)?$'),
    instant: new RegExp('^' + YR + '-(0[1-9]|1[0-2])-(0[1-9]|[1-2][0-9]|3[0-1])T' + TIME + TZ + '$'),
    time: new RegExp('^' + TIME + '$'),
    code: /^[^\s]+( [^\s]+)*$/,
    id: /^[A-Za-z0-9\-.]{1,64}$/,
    uri: /^\S+$/,
    base64Binary: /^(\s*([0-9a-zA-Z+/=]){4}\s*)+$/
  };
  const VS = {
    'administrative-gender': 'male female other unknown',
    'identifier-use': 'usual official temp secondary old',
    'name-use': 'usual official temp nickname anonymous old maiden',
    'address-use': 'home work temp old billing', 'address-type': 'postal physical both',
    'contact-point-system': 'phone fax email pager url sms other', 'contact-point-use': 'home work temp old mobile',
    'quantity-comparator': '< <= >= >',
    'bundle-type': 'document message transaction transaction-response batch batch-response history searchset collection',
    'encounter-status': 'planned arrived triaged in-progress onleave finished cancelled entered-in-error unknown',
    'encounter-location-status': 'planned active reserved completed',
    'allergy-intolerance-category': 'food medication environment biologic',
    'allergy-intolerance-criticality': 'low high unable-to-assess', 'reaction-event-severity': 'mild moderate severe',
    'observation-status': 'registered preliminary final amended corrected cancelled entered-in-error unknown',
    'diagnostic-report-status': 'registered partial preliminary final amended corrected appended cancelled entered-in-error unknown',
    'request-status': 'draft active on-hold revoked completed entered-in-error unknown',
    'request-intent': 'proposal plan directive order original-order reflex-order filler-order instance-order option',
    'request-priority': 'routine urgent asap stat',
    'specimen-status': 'available unavailable unsatisfactory entered-in-error',
    'immunization-status': 'completed entered-in-error not-done',
    'medicationrequest-status': 'active on-hold cancelled completed entered-in-error stopped draft unknown',
    'medicationrequest-intent': 'proposal plan order original-order reflex-order filler-order instance-order option',
    'appointmentstatus': 'proposed pending booked arrived fulfilled cancelled noshow entered-in-error checked-in waitlist',
    'participationstatus': 'accepted declined tentative needs-action',
    'document-reference-status': 'current superseded entered-in-error',
    'composition-status': 'preliminary final amended entered-in-error',
    'fm-status': 'active cancelled draft entered-in-error',
    'account-status': 'active inactive entered-in-error on-hold unknown',
    'event-status': 'preparation in-progress not-done on-hold stopped completed entered-in-error unknown',
    'link-type': 'replaced-by replaces refer seealso',
    'location-mode': 'instance kind'
  };
  // Element spec: 'Type' optional single, 'Type*' 0..*, 'Type!' 1..1, 'Type+' 1..*. 'code:vs' binds a required value set.
  // A name ending in [x] lists its allowed types: 'deceased[x]': 'boolean|dateTime' (a '!' after the list makes it required).
  const T = {
    Extension: { url: 'uri!', 'value[x]': 'code|string|dateTime|boolean|CodeableConcept|Identifier|Coding|Address|Reference' },
    Meta: { lastUpdated: 'instant', tag: 'Coding*', security: 'Coding*' },
    Coding: { system: 'uri', version: 'string', code: 'code', display: 'string' },
    CodeableConcept: { coding: 'Coding*', text: 'string' },
    Identifier: { use: 'code:identifier-use', type: 'CodeableConcept', system: 'uri', value: 'string', period: 'Period', assigner: 'Reference' },
    HumanName: { use: 'code:name-use', text: 'string', family: 'string', given: 'string*', prefix: 'string*', suffix: 'string*', period: 'Period' },
    Address: { use: 'code:address-use', type: 'code:address-type', text: 'string', line: 'string*', city: 'string', district: 'string', state: 'string', postalCode: 'string', country: 'string', period: 'Period' },
    ContactPoint: { system: 'code:contact-point-system', value: 'string', use: 'code:contact-point-use', rank: 'positiveInt', period: 'Period' },
    Reference: { reference: 'string', type: 'uri', identifier: 'Identifier', display: 'string' },
    Period: { start: 'dateTime', end: 'dateTime' },
    Quantity: { value: 'decimal', comparator: 'code:quantity-comparator', unit: 'string', system: 'uri', code: 'code' },
    SimpleQuantity: { value: 'decimal', unit: 'string', system: 'uri', code: 'code' },
    Range: { low: 'SimpleQuantity', high: 'SimpleQuantity' },
    Ratio: { numerator: 'Quantity', denominator: 'Quantity' },
    Annotation: { authorReference: 'Reference', time: 'dateTime', text: 'markdown!' },
    Attachment: { contentType: 'code', language: 'code', data: 'base64Binary', url: 'url', title: 'string', creation: 'dateTime' },
    Timing: { event: 'dateTime*', repeat: 'Timing.repeat', code: 'CodeableConcept' },
    'Timing.repeat': { boundsPeriod: 'Period', count: 'positiveInt', timeOfDay: 'time*' },
    Dosage: { text: 'string', timing: 'Timing', route: 'CodeableConcept', site: 'CodeableConcept', doseAndRate: 'Dosage.doseAndRate*' },
    'Dosage.doseAndRate': { type: 'CodeableConcept', 'dose[x]': 'Range|SimpleQuantity' },
    // resources
    Bundle: { id: 'id', meta: 'Meta', identifier: 'Identifier', type: 'code:bundle-type!', timestamp: 'instant', entry: 'Bundle.entry*' },
    'Bundle.entry': { fullUrl: 'uri', resource: 'Resource!' },
    MessageHeader: { id: 'id', 'event[x]!': 'Coding|uri', destination: 'MessageHeader.destination*', sender: 'Reference', source: 'MessageHeader.source!', focus: 'Reference*', response: 'MessageHeader.response' },
    'MessageHeader.destination': { name: 'string', target: 'Reference', endpoint: 'url!', receiver: 'Reference' },
    'MessageHeader.source': { name: 'string', software: 'string', version: 'string', endpoint: 'url!' },
    'MessageHeader.response': { identifier: 'id!', code: 'code!', details: 'Reference' },
    Provenance: { id: 'id', target: 'Reference+', occurredDateTime: 'dateTime', recorded: 'instant!', reason: 'CodeableConcept*', activity: 'CodeableConcept', agent: 'Provenance.agent+' },
    'Provenance.agent': { type: 'CodeableConcept', who: 'Reference!' },
    Patient: { id: 'id', identifier: 'Identifier*', name: 'HumanName*', telecom: 'ContactPoint*', gender: 'code:administrative-gender', birthDate: 'date', 'deceased[x]': 'boolean|dateTime', address: 'Address*', maritalStatus: 'CodeableConcept', 'multipleBirth[x]': 'boolean|integer', communication: 'Patient.communication*', generalPractitioner: 'Reference*', link: 'Patient.link*' },
    'Patient.communication': { language: 'CodeableConcept!' },
    'Patient.link': { other: 'Reference!', type: 'code:link-type!' },
    Practitioner: { id: 'id', identifier: 'Identifier*', name: 'HumanName*', telecom: 'ContactPoint*' },
    Organization: { id: 'id', identifier: 'Identifier*', name: 'string', telecom: 'ContactPoint*', address: 'Address*' },
    Location: { id: 'id', identifier: 'Identifier*', name: 'string', description: 'string', mode: 'code:location-mode', physicalType: 'CodeableConcept' },
    RelatedPerson: { id: 'id', identifier: 'Identifier*', patient: 'Reference!', relationship: 'CodeableConcept*', name: 'HumanName*', telecom: 'ContactPoint*', gender: 'code:administrative-gender', birthDate: 'date', address: 'Address*', period: 'Period' },
    Encounter: { id: 'id', identifier: 'Identifier*', status: 'code:encounter-status!', class: 'Coding!', type: 'CodeableConcept*', serviceType: 'CodeableConcept', subject: 'Reference', participant: 'Encounter.participant*', period: 'Period', reasonCode: 'CodeableConcept*', diagnosis: 'Encounter.diagnosis*', hospitalization: 'Encounter.hospitalization', location: 'Encounter.location*' },
    'Encounter.participant': { type: 'CodeableConcept*', individual: 'Reference' },
    'Encounter.diagnosis': { condition: 'Reference!', use: 'CodeableConcept', rank: 'positiveInt' },
    'Encounter.hospitalization': { preAdmissionIdentifier: 'Identifier', admitSource: 'CodeableConcept', reAdmission: 'CodeableConcept', dischargeDisposition: 'CodeableConcept' },
    'Encounter.location': { location: 'Reference!', status: 'code:encounter-location-status' },
    AllergyIntolerance: { id: 'id', clinicalStatus: 'CodeableConcept', category: 'code:allergy-intolerance-category*', criticality: 'code:allergy-intolerance-criticality', code: 'CodeableConcept', patient: 'Reference!', 'onset[x]': 'dateTime', reaction: 'AllergyIntolerance.reaction*' },
    'AllergyIntolerance.reaction': { manifestation: 'CodeableConcept+', severity: 'code:reaction-event-severity' },
    Condition: { id: 'id', identifier: 'Identifier*', category: 'CodeableConcept*', code: 'CodeableConcept', subject: 'Reference!', encounter: 'Reference', 'onset[x]': 'dateTime', recordedDate: 'dateTime', asserter: 'Reference' },
    Observation: { id: 'id', identifier: 'Identifier*', partOf: 'Reference*', status: 'code:observation-status!', category: 'CodeableConcept*', code: 'CodeableConcept!', subject: 'Reference', encounter: 'Reference', 'effective[x]': 'dateTime|Period', issued: 'instant', performer: 'Reference*', 'value[x]': 'Quantity|CodeableConcept|string|Range|Ratio|time|dateTime|Period', dataAbsentReason: 'CodeableConcept', interpretation: 'CodeableConcept*', note: 'Annotation*', method: 'CodeableConcept', specimen: 'Reference', referenceRange: 'Observation.referenceRange*' },
    'Observation.referenceRange': { low: 'SimpleQuantity', high: 'SimpleQuantity', text: 'string' },
    DiagnosticReport: { id: 'id', identifier: 'Identifier*', basedOn: 'Reference*', status: 'code:diagnostic-report-status!', category: 'CodeableConcept*', code: 'CodeableConcept!', subject: 'Reference', encounter: 'Reference', 'effective[x]': 'dateTime|Period', issued: 'instant', specimen: 'Reference*', result: 'Reference*' },
    ServiceRequest: { id: 'id', identifier: 'Identifier*', status: 'code:request-status!', intent: 'code:request-intent!', priority: 'code:request-priority', code: 'CodeableConcept', subject: 'Reference!', encounter: 'Reference', 'occurrence[x]': 'dateTime|Timing', authoredOn: 'dateTime', requester: 'Reference', reasonCode: 'CodeableConcept*', specimen: 'Reference*', note: 'Annotation*' },
    Specimen: { id: 'id', identifier: 'Identifier*', accessionIdentifier: 'Identifier', status: 'code:specimen-status', type: 'CodeableConcept', subject: 'Reference', receivedTime: 'dateTime', collection: 'Specimen.collection', condition: 'CodeableConcept*', note: 'Annotation*', container: 'Specimen.container*' },
    'Specimen.collection': { 'collected[x]': 'dateTime|Period', quantity: 'SimpleQuantity', method: 'CodeableConcept', bodySite: 'CodeableConcept' },
    'Specimen.container': { type: 'CodeableConcept', 'additive[x]': 'CodeableConcept' },
    Immunization: { id: 'id', identifier: 'Identifier*', status: 'code:immunization-status!', statusReason: 'CodeableConcept', vaccineCode: 'CodeableConcept!', patient: 'Reference!', encounter: 'Reference', 'occurrence[x]!': 'dateTime|string', recorded: 'dateTime', primarySource: 'boolean', reportOrigin: 'CodeableConcept', manufacturer: 'Reference', lotNumber: 'string', expirationDate: 'date', site: 'CodeableConcept', route: 'CodeableConcept', doseQuantity: 'SimpleQuantity', performer: 'Immunization.performer*', reasonCode: 'CodeableConcept*' },
    'Immunization.performer': { function: 'CodeableConcept', actor: 'Reference!' },
    MedicationRequest: { id: 'id', identifier: 'Identifier*', status: 'code:medicationrequest-status!', intent: 'code:medicationrequest-intent!', 'medication[x]!': 'CodeableConcept|Reference', subject: 'Reference!', encounter: 'Reference', authoredOn: 'dateTime', requester: 'Reference', dosageInstruction: 'Dosage*', dispenseRequest: 'MedicationRequest.dispenseRequest' },
    'MedicationRequest.dispenseRequest': { quantity: 'SimpleQuantity', numberOfRepeatsAllowed: 'unsignedInt' },
    Appointment: { id: 'id', identifier: 'Identifier*', status: 'code:appointmentstatus!', cancelationReason: 'CodeableConcept', serviceType: 'CodeableConcept*', appointmentType: 'CodeableConcept', reasonCode: 'CodeableConcept*', start: 'instant', end: 'instant', minutesDuration: 'positiveInt', participant: 'Appointment.participant+' },
    'Appointment.participant': { type: 'CodeableConcept*', actor: 'Reference', status: 'code:participationstatus!' },
    DocumentReference: { id: 'id', masterIdentifier: 'Identifier', identifier: 'Identifier*', status: 'code:document-reference-status!', docStatus: 'code:composition-status', type: 'CodeableConcept', subject: 'Reference', date: 'instant', author: 'Reference*', authenticator: 'Reference', securityLabel: 'CodeableConcept*', content: 'DocumentReference.content+', context: 'DocumentReference.context' },
    'DocumentReference.content': { attachment: 'Attachment!' },
    'DocumentReference.context': { encounter: 'Reference*' },
    Coverage: { id: 'id', identifier: 'Identifier*', status: 'code:fm-status!', type: 'CodeableConcept', subscriber: 'Reference', subscriberId: 'string', beneficiary: 'Reference!', relationship: 'CodeableConcept', period: 'Period', payor: 'Reference+', class: 'Coverage.class*', order: 'positiveInt' },
    'Coverage.class': { type: 'CodeableConcept!', value: 'string!', name: 'string' },
    Account: { id: 'id', identifier: 'Identifier*', status: 'code:account-status!', subject: 'Reference*', guarantor: 'Account.guarantor*' },
    'Account.guarantor': { party: 'Reference!', onHold: 'boolean', period: 'Period' },
    Procedure: { id: 'id', identifier: 'Identifier*', status: 'code:event-status!', category: 'CodeableConcept', code: 'CodeableConcept', subject: 'Reference!', encounter: 'Reference', 'performed[x]': 'dateTime|Period', performer: 'Procedure.performer*', location: 'Reference', reasonCode: 'CodeableConcept*' },
    'Procedure.performer': { function: 'CodeableConcept', actor: 'Reference!' }
  };
  const PRIM = ['string', 'markdown', 'code', 'id', 'uri', 'url', 'boolean', 'decimal', 'integer', 'positiveInt', 'unsignedInt', 'date', 'dateTime', 'instant', 'time', 'base64Binary'];
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  function parseSpec(spec) {
    const m = /^([A-Za-z0-9.]+)(?::([a-z0-9-]+))?([*!+]?)$/.exec(spec);
    return { type: m[1], vs: m[2], min: m[3] === '!' || m[3] === '+' ? 1 : 0, many: m[3] === '*' || m[3] === '+' };
  }
  // Expand a type's element table into { jsonName: {type, vs, min, many, choice} }.
  function elements(type) {
    const out = {}; const choices = [];
    for (const [k, v] of Object.entries(T[type] || {})) {
      if (k.includes('[x]')) {
        const base = k.replace(/\[x\]!?$/, ''), req = k.endsWith('!');
        const names = v.split('|').map(t => base + cap(t === 'SimpleQuantity' ? 'Quantity' : t));
        v.split('|').forEach((t, i) => { out[names[i]] = { type: t, min: 0, many: false, choice: base }; });
        choices.push({ base, names, req });
      } else out[k] = parseSpec(v);
    }
    return { out, choices };
  }

  function check(bundle) {
    const issues = [];
    const add = (path, text) => issues.push({ path, text });
    const fullUrls = new Set();
    const refs = [];
    function prim(type, v, path, vs) {
      const bad = t => add(path, t);
      if (type === 'boolean') { if (typeof v !== 'boolean') bad('must be true or false'); return; }
      if (type === 'decimal') { if (typeof v !== 'number' || !isFinite(v)) bad('must be a JSON number'); return; }
      if (type === 'integer' || type === 'positiveInt' || type === 'unsignedInt') {
        if (!Number.isInteger(v)) return bad('must be an integer');
        if (type === 'positiveInt' && v < 1) bad('must be 1 or more'); if (type === 'unsignedInt' && v < 0) bad('must be 0 or more'); return;
      }
      if (typeof v !== 'string') return bad('must be a string');
      if (!v.length || !/\S/.test(v)) return bad('must not be empty');
      const re = RE[type === 'url' ? 'uri' : type];
      if (re && !re.test(v)) bad(type === 'dateTime' ? 'is not a valid FHIR dateTime (a time needs seconds and a time zone)' : type === 'instant' ? 'is not a valid FHIR instant (needs date, time to the second and a time zone)' : 'is not a valid ' + type);
      if (vs && VS[vs] && !VS[vs].split(' ').includes(v)) bad('"' + v + '" is not in the required value set ' + vs);
    }
    function visit(type, v, path) {
      if (type === 'Resource') return resource(v, path);
      if (PRIM.includes(type)) return;
      if (v === null || typeof v !== 'object' || Array.isArray(v)) return add(path, 'must be an object (' + type + ')');
      const { out, choices } = elements(type);
      const keys = Object.keys(v);
      if (!keys.length) add(path, 'is empty; FHIR elements need a value or children (ele-1)');
      for (const k of keys) {
        if (k === 'resourceType' && T[type] && /^[A-Z]/.test(type) && !type.includes('.')) continue;
        if (k === 'extension') { arr(v[k], path + '.extension').forEach((x, i) => visit('Extension', x, path + '.extension[' + i + ']')); continue; }
        if (k[0] === '_') {
          const base = k.slice(1);
          if (!out[base] || !PRIM.includes(out[base].type)) add(path + '.' + k, 'is not a primitive companion of a known element');
          else (v[k].extension || []).forEach((x, i) => visit('Extension', x, path + '.' + k + '.extension[' + i + ']'));
          continue;
        }
        const e = out[k];
        if (!e) { add(path + '.' + k, 'is not an element of ' + type + ' that this check knows (R4)'); continue; }
        const val = v[k];
        if (e.many) {
          if (!Array.isArray(val)) { add(path + '.' + k, 'must be an array'); continue; }
          if (!val.length) add(path + '.' + k, 'is an empty array (ele-1)');
          val.forEach((x, i) => one(e, x, path + '.' + k + '[' + i + ']'));
        } else {
          if (Array.isArray(val)) { add(path + '.' + k, 'must not be an array (max 1)'); continue; }
          one(e, val, path + '.' + k);
        }
      }
      for (const [k, e] of Object.entries(out)) if (e.min && !e.choice && v[k] === undefined && v['_' + k] === undefined) add(path + '.' + k, 'is required (min 1)');
      for (const c of choices) {
        const present = c.names.filter(n => v[n] !== undefined);
        if (present.length > 1) add(path, 'has more than one ' + c.base + '[x] value');
        if (c.req && !present.length) add(path + '.' + c.base + '[x]', 'is required (min 1)');
      }
      invariants(type, v, path, add);
    }
    function one(e, x, p) { if (PRIM.includes(e.type)) prim(e.type, x, p, e.vs); else visit(e.type, x, p); if (e.type === 'Reference' && x && typeof x.reference === 'string') refs.push({ path: p, ref: x.reference }); }
    function arr(x, p) { if (!Array.isArray(x)) { add(p, 'must be an array'); return []; } return x; }
    function resource(r, path) {
      if (!r || typeof r !== 'object') return add(path, 'must be a resource object');
      if (!T[r.resourceType] || r.resourceType.includes('.')) return add(path, 'resource type ' + r.resourceType + ' is not one this check knows');
      if (r.id !== undefined) prim('id', r.id, path + '.id');
      visit(r.resourceType, r, path + '(' + r.resourceType + ')');
    }
    if (!bundle || bundle.resourceType !== 'Bundle') { add('Bundle', 'is not a Bundle'); return issues; }
    visit('Bundle', bundle, 'Bundle');
    (bundle.entry || []).forEach((e, i) => {
      if (!e.fullUrl) return;
      if (fullUrls.has(e.fullUrl)) add('Bundle.entry[' + i + ']', 'fullUrl is not unique (bdl-7)');
      fullUrls.add(e.fullUrl);
      if (/^urn:uuid:/.test(e.fullUrl) && !/^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(e.fullUrl)) add('Bundle.entry[' + i + '].fullUrl', 'is not a valid urn:uuid');
    });
    if (bundle.type === 'message' && (!bundle.entry || !bundle.entry[0] || bundle.entry[0].resource.resourceType !== 'MessageHeader')) add('Bundle', 'a message Bundle must start with a MessageHeader (bdl-12)');
    for (const r of refs) if (/^urn:uuid:/.test(r.ref) && !fullUrls.has(r.ref)) add(r.path, 'reference ' + r.ref + ' does not resolve inside the Bundle');
    return issues;
  }

  function invariants(type, v, path, add) {
    if (type === 'ContactPoint' && v.value && !v.system) add(path, 'has a value but no system (cpt-2)');
    if ((type === 'Quantity' || type === 'SimpleQuantity') && v.code && !v.system) add(path, 'has a code but no system (qty-3)');
    if (type === 'Organization' && !v.name && !v.identifier) add(path, 'needs a name or an identifier (org-1)');
    if (type === 'Attachment' && v.data && !v.contentType) add(path, 'has data but no contentType (att-1)');
    if (type === 'Observation.referenceRange' && !v.low && !v.high && !v.text) add(path, 'needs low, high or text (obs-3)');
    if (type === 'Observation' && v.dataAbsentReason && Object.keys(v).some(k => /^value[A-Z]/.test(k))) add(path, 'has both a value and a dataAbsentReason (obs-6)');
    if (type === 'Appointment') {
      if (!!v.start !== !!v.end) add(path, 'start and end must both be present or both absent (app-2)');
      if ((!v.start || !v.end) && !['proposed', 'cancelled', 'waitlist'].includes(v.status)) add(path, 'only proposed, cancelled or waitlist appointments may lack start and end (app-3)');
    }
    if (type === 'Period' && v.start && v.end && v.start.length === v.end.length && v.start > v.end) add(path, 'start is after end (per-1)');
  }

  const api = { check, TYPES: T, VALUESETS: VS };
  export default api;
