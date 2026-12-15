// Synthetic samples. Every person, identifier, facility and phone number below is invented
// (555 phone numbers, "Samplepatient" and "Testcase" style names, example.com hosts).
// The Brightwater samples are written against the fictional Brightwater Reference Lab
// interface spec in ../../partner/, with deliberate faults for the demo.

const CR = "\r";

export const SAMPLES = Object.freeze([
  {
    id: "bw-oru-faulty",
    label: "Lab result from Brightwater (has faults)",
    kind: "hl7v2",
    about: "ORU^R01 lab result from Brightwater Reference Lab. Faults planted for the demo: a malformed birth date, glucose in other units than the lab publishes, a local test code and no OBR-25.",
    text: [
      "MSH|^~\\&|BWLIS|BRIGHTWATER_LAB|RIVERTON_EHR|RIVERTON_MC|20261209101544-0500||ORU^R01^ORU_R01|BW20261209-0042|P|2.5.1",
      "PID|1||800441^^^RIVMC^MR||Samplepatient^Avery^Lee||1986031|F|||412 Orchard Rd^^Riverton^NY^12000^USA^H||(555)555-0144^PRN^PH",
      "PV1|1|O|LAB^^^RIVMC||||1234567^Testprovider^Morgan^^^Dr",
      "ORC|RE|ORD448812^RIVERTON_EHR|BW99120^BWLIS||CM||||20261209074500-0500|||1234567^Testprovider^Morgan^^^Dr",
      "OBR|1|ORD448812^RIVERTON_EHR|BW99120^BWLIS|24323-8^Comprehensive metabolic 2000 panel - Serum or Plasma^LN|||20261209074500-0500|||||||||1234567^Testprovider^Morgan^^^Dr",
      "OBX|1|NM|2345-7^Glucose [Mass/volume] in Serum or Plasma^LN||10.1|mmol/L^mmol/L^UCUM|3.9-5.5|H|||F|||20261209074500-0500",
      "OBX|2|NM|2823-3^Potassium [Moles/volume] in Serum or Plasma^LN||5.8|mmol/L^mmol/L^UCUM|3.5-5.1|H|||F|||20261209074500-0500",
      "NTE|1|L|Specimen slightly hemolyzed. Call Avery Samplepatient at 555-555-0144 if redraw needed.",
      "OBX|3|NM|HBA1C^Hemoglobin A1c^L||6.9|%^%^UCUM|4.0-5.6|H|||F|||20261209074500-0500",
    ].join(CR),
  },
  {
    id: "adt-a01",
    label: "Admission (ADT^A01)",
    kind: "hl7v2",
    about: "A clean inpatient admission with next of kin, allergy and diagnosis.",
    text: [
      "MSH|^~\\&|REGADT|RIVERTON_MC|INTEGRATION|RIVERTON_MC|20261209083012-0500||ADT^A01^ADT_A01|MSG00001842|P|2.5.1",
      "EVN|A01|20261209083000-0500|||REG01^Testclerk^Jamie|20261209082500-0500",
      "PID|1||800441^^^RIVMC^MR~5520193^^^RIVMC^AN||Samplepatient^Avery^Lee||19860311|F||2106-3^White^CDCREC|412 Orchard Rd^^Riverton^NY^12000^USA^H||(555)555-0144^PRN^PH|||M||5520193^^^RIVMC^AN",
      "NK1|1|Samplepatient^Sam|SPO^Spouse^HL70063|412 Orchard Rd^^Riverton^NY^12000^USA|(555)555-0145",
      "PV1|1|I|4W^412^B^RIVMC||||1234567^Testprovider^Morgan^^^Dr|7654321^Sampledoctor^Riley^^^Dr||MED||||7|||1234567^Testprovider^Morgan^^^Dr|IN|V900211^^^RIVMC^VN|||||||||||||||||||||||||20261209080000-0500",
      "AL1|1|DA|70618^Penicillin^RXNORM|SV|Hives",
      "DG1|1||J18.9^Pneumonia, unspecified organism^I10||20261209|A",
    ].join(CR),
  },
  {
    id: "adt-broken",
    label: "Broken admission (find the bugs)",
    kind: "hl7v2",
    about: "An ADT^A08 with a non-HL7 timestamp, a US-style birth date, a missing trigger structure and a text sex code.",
    text: [
      "MSH|^~\\&|REGADT|RIVERTON_MC|INTEGRATION|RIVERTON_MC|2026-12-09 08:30||ADT^A08|MSG00001843|P|2.5.1",
      "EVN|A08|20261209083000",
      "PID|1||800441||Samplepatient^Avery||03/11/1986|Female",
      "PV1|1||4W^412^B",
    ].join("\n"),
  },
  {
    id: "vxu-v04",
    label: "Immunization (VXU^V04)",
    kind: "hl7v2",
    about: "A pediatric flu shot report to an immunization registry.",
    text: [
      "MSH|^~\\&|CLINICEHR|RIVERTON_PEDS|IIS|STATE_IIS|20261209112233-0500||VXU^V04^VXU_V04|VX20261209001|P|2.5.1|||ER|AL|||||Z22^CDCPHINVS",
      "PID|1||PEDS22091^^^RIVPEDS^MR||Testcase^Rowan^Quinn^^^^L||20210618|M|||88 Cedar Ln^^Riverton^NY^12000^USA^L||^PRN^PH^^^555^5550190",
      "NK1|1|Testcase^Harper|MTH^Mother^HL70063|88 Cedar Ln^^Riverton^NY^12000^USA^L|^PRN^PH^^^555^5550190",
      "ORC|RE||IZ-783274^RIVPEDS|||||||7824^Sampledoctor^Emery^^^^^^^^^^^^^NP",
      "RXA|0|1|20261209103000-0500|20261209103000-0500|141^Influenza, seasonal, injectable^CVX|0.5|mL^mL^UCUM||00^New immunization record^NIP001|7824^Sampledoctor^Emery|^^^RIVPEDS||||L4471K|20270630",
      "RXR|C28161^Intramuscular^NCIT|LD^Left Deltoid^HL70163",
    ].join(CR),
  },
  {
    id: "fhir-patient",
    label: "FHIR Patient",
    kind: "fhir",
    about: "A FHIR R4 Patient resource with identifiers, contact details and a related person.",
    text: JSON.stringify({
      resourceType: "Patient",
      id: "synthetic-001",
      identifier: [
        { type: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/v2-0203", code: "MR" }] }, system: "urn:oid:2.16.840.1.113883.19.5", value: "MRN-FAKE-0001" },
        { system: "http://hl7.org/fhir/sid/us-ssn", value: "123-45-6789" },
      ],
      name: [{ use: "official", family: "Testcase", given: ["Alex", "Fakename"] }],
      telecom: [
        { system: "phone", value: "212-555-0147", use: "home" },
        { system: "email", value: "alex.testcase@example.com" },
      ],
      gender: "other",
      birthDate: "1950-01-05",
      address: [{ line: ["7 Example Road"], city: "Faketown", state: "CA", postalCode: "90210", country: "US" }],
      contact: [{ name: { family: "Testcase", given: ["Robin"] }, telecom: [{ system: "phone", value: "555-555-0177" }] }],
    }, null, 2),
  },
  {
    id: "note",
    label: "Clinical note (free text)",
    kind: "text",
    about: "A progress note with many kinds of identifiers in free text.",
    text: [
      "Progress note (synthetic test data, not a real person)",
      "Patient: Jane Q. Samplepatient   DOB: 03/14/1931   MRN: 00482913",
      "Seen 11/29/2026 after a fall at home. She is 95 years old.",
      "Address: 42 Testing Lane, Springfield, NY 12345",
      "Phone 212-555-0147, email jane.sample@example.com",
      "Daughter: Mary Samplepatient will drive her home.",
    ].join("\n"),
  },
]);

export const SAMPLE_IDS = Object.freeze(SAMPLES.map((s) => s.id));

/**
 * Find a sample by id.
 *
 * :param id: The sample id.
 * :return: The sample, or undefined.
 */
export function sampleById(id) {
  return SAMPLES.find((s) => s.id === id);
}
