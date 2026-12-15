/* HL7 v2.5.1 reference subset used by the HL7 v2 Inspector.
   Field names and positions follow HL7 v2.5.1. Descriptions are our own words.
   Field tuple: [name, datatype, optionality, table]. Optionality: R required, O optional, C conditional, B backward compatible. */
  const S = {};
  function seg(id, name, about, fields) { S[id] = { id, name, about, fields }; }

  seg('MSH', 'Message Header', 'Starts every message. Says who sent it, who should receive it, when, what kind of message it is, which HL7 version it uses, and how to reply.', [
    ['Field Separator', 'ST', 'R'], ['Encoding Characters', 'ST', 'R'], ['Sending Application', 'HD', 'O'], ['Sending Facility', 'HD', 'O'],
    ['Receiving Application', 'HD', 'O'], ['Receiving Facility', 'HD', 'O'], ['Date/Time of Message', 'TS', 'R'], ['Security', 'ST', 'O'],
    ['Message Type', 'MSG', 'R'], ['Message Control ID', 'ST', 'R'], ['Processing ID', 'PT', 'R', '0103'], ['Version ID', 'VID', 'R', '0104'],
    ['Sequence Number', 'NM', 'O'], ['Continuation Pointer', 'ST', 'O'], ['Accept Acknowledgment Type', 'ID', 'O', '0155'],
    ['Application Acknowledgment Type', 'ID', 'O', '0155'], ['Country Code', 'ID', 'O'], ['Character Set', 'ID', 'O'],
    ['Principal Language Of Message', 'CE', 'O'], ['Alternate Character Set Handling Scheme', 'ID', 'O'], ['Message Profile Identifier', 'EI', 'O']]);

  seg('EVN', 'Event Type', 'Carries the trigger event details: when the event was recorded, when it actually happened, and who caused it.', [
    ['Event Type Code', 'ID', 'B'], ['Recorded Date/Time', 'TS', 'R'], ['Date/Time Planned Event', 'TS', 'O'], ['Event Reason Code', 'IS', 'O'],
    ['Operator ID', 'XCN', 'O'], ['Event Occurred', 'TS', 'O'], ['Event Facility', 'HD', 'O']]);

  seg('PID', 'Patient Identification', 'The core patient demographics: identifiers, name, birth date, sex, address, phone numbers and more. Most interfaces live or die on how PID-3 identifiers are populated.', [
    ['Set ID - PID', 'SI', 'O'], ['Patient ID', 'CX', 'B'], ['Patient Identifier List', 'CX', 'R'], ['Alternate Patient ID - PID', 'CX', 'B'],
    ['Patient Name', 'XPN', 'R'], ["Mother's Maiden Name", 'XPN', 'O'], ['Date/Time of Birth', 'TS', 'O'], ['Administrative Sex', 'IS', 'O', '0001'],
    ['Patient Alias', 'XPN', 'B'], ['Race', 'CE', 'O', '0005'], ['Patient Address', 'XAD', 'O'], ['County Code', 'IS', 'B'],
    ['Phone Number - Home', 'XTN', 'O'], ['Phone Number - Business', 'XTN', 'O'], ['Primary Language', 'CE', 'O'], ['Marital Status', 'CE', 'O', '0002'],
    ['Religion', 'CE', 'O'], ['Patient Account Number', 'CX', 'O'], ['SSN Number - Patient', 'ST', 'B'], ["Driver's License Number - Patient", 'DLN', 'B'],
    ["Mother's Identifier", 'CX', 'O'], ['Ethnic Group', 'CE', 'O', '0189'], ['Birth Place', 'ST', 'O'], ['Multiple Birth Indicator', 'ID', 'O', '0136'],
    ['Birth Order', 'NM', 'O'], ['Citizenship', 'CE', 'O'], ['Veterans Military Status', 'CE', 'O'], ['Nationality', 'CE', 'B'],
    ['Patient Death Date and Time', 'TS', 'O'], ['Patient Death Indicator', 'ID', 'O', '0136'], ['Identity Unknown Indicator', 'ID', 'O', '0136'],
    ['Identity Reliability Code', 'IS', 'O'], ['Last Update Date/Time', 'TS', 'O'], ['Last Update Facility', 'HD', 'O'], ['Species Code', 'CE', 'C'],
    ['Breed Code', 'CE', 'C'], ['Strain', 'ST', 'O'], ['Production Class Code', 'CE', 'O'], ['Tribal Citizenship', 'CWE', 'O']]);

  seg('PD1', 'Patient Additional Demographic', 'Extra demographics that change less often: primary care provider, advance directives, publicity and protection flags, immunization registry status.', [
    ['Living Dependency', 'IS', 'O'], ['Living Arrangement', 'IS', 'O'], ['Patient Primary Facility', 'XON', 'O'], ['Patient Primary Care Provider Name & ID No.', 'XCN', 'B'],
    ['Student Indicator', 'IS', 'O'], ['Handicap', 'IS', 'O'], ['Living Will Code', 'IS', 'O'], ['Organ Donor Code', 'IS', 'O'], ['Separate Bill', 'ID', 'O'],
    ['Duplicate Patient', 'CX', 'O'], ['Publicity Code', 'CE', 'O'], ['Protection Indicator', 'ID', 'O', '0136'], ['Protection Indicator Effective Date', 'DT', 'O'],
    ['Place of Worship', 'XON', 'O'], ['Advance Directive Code', 'CE', 'O'], ['Immunization Registry Status', 'IS', 'O'],
    ['Immunization Registry Status Effective Date', 'DT', 'O'], ['Publicity Code Effective Date', 'DT', 'O'], ['Military Branch', 'IS', 'O'],
    ['Military Rank/Grade', 'IS', 'O'], ['Military Status', 'IS', 'O']]);

  seg('NK1', 'Next of Kin / Associated Parties', 'People related to the patient: next of kin, emergency contacts, guardians, employers. Repeats once per person.', [
    ['Set ID - NK1', 'SI', 'R'], ['Name', 'XPN', 'O'], ['Relationship', 'CE', 'O', '0063'], ['Address', 'XAD', 'O'], ['Phone Number', 'XTN', 'O'],
    ['Business Phone Number', 'XTN', 'O'], ['Contact Role', 'CE', 'O'], ['Start Date', 'DT', 'O'], ['End Date', 'DT', 'O'],
    ['Next of Kin / Associated Parties Job Title', 'ST', 'O'], ['Next of Kin / Associated Parties Job Code/Class', 'JCC', 'O'],
    ['Next of Kin / Associated Parties Employee Number', 'CX', 'O'], ['Organization Name - NK1', 'XON', 'O'], ['Marital Status', 'CE', 'O', '0002'],
    ['Administrative Sex', 'IS', 'O', '0001'], ['Date/Time of Birth', 'TS', 'O'], ['Living Dependency', 'IS', 'O'], ['Ambulatory Status', 'IS', 'O'],
    ['Citizenship', 'CE', 'O'], ['Primary Language', 'CE', 'O'], ['Living Arrangement', 'IS', 'O'], ['Publicity Code', 'CE', 'O'],
    ['Protection Indicator', 'ID', 'O', '0136'], ['Student Indicator', 'IS', 'O'], ['Religion', 'CE', 'O'], ['Mother\'s Maiden Name', 'XPN', 'O'],
    ['Nationality', 'CE', 'O'], ['Ethnic Group', 'CE', 'O', '0189'], ['Contact Reason', 'CE', 'O'], ['Contact Person\'s Name', 'XPN', 'O'],
    ['Contact Person\'s Telephone Number', 'XTN', 'O'], ['Contact Person\'s Address', 'XAD', 'O'], ['Next of Kin/Associated Party\'s Identifiers', 'CX', 'O'],
    ['Job Status', 'IS', 'O'], ['Race', 'CE', 'O', '0005'], ['Handicap', 'IS', 'O'], ['Contact Person Social Security Number', 'ST', 'O'],
    ['Next of Kin Birth Place', 'ST', 'O'], ['VIP Indicator', 'IS', 'O']]);

  seg('PV1', 'Patient Visit', 'The encounter: patient class, location, attending and referring providers, visit number, admit and discharge times. Used by ADT, orders, results and charges.', [
    ['Set ID - PV1', 'SI', 'O'], ['Patient Class', 'IS', 'R', '0004'], ['Assigned Patient Location', 'PL', 'O'], ['Admission Type', 'IS', 'O', '0007'],
    ['Preadmit Number', 'CX', 'O'], ['Prior Patient Location', 'PL', 'O'], ['Attending Doctor', 'XCN', 'O'], ['Referring Doctor', 'XCN', 'O'],
    ['Consulting Doctor', 'XCN', 'B'], ['Hospital Service', 'IS', 'O'], ['Temporary Location', 'PL', 'O'], ['Preadmit Test Indicator', 'IS', 'O'],
    ['Re-admission Indicator', 'IS', 'O'], ['Admit Source', 'IS', 'O'], ['Ambulatory Status', 'IS', 'O'], ['VIP Indicator', 'IS', 'O'],
    ['Admitting Doctor', 'XCN', 'O'], ['Patient Type', 'IS', 'O'], ['Visit Number', 'CX', 'O'], ['Financial Class', 'FC', 'O'],
    ['Charge Price Indicator', 'IS', 'O'], ['Courtesy Code', 'IS', 'O'], ['Credit Rating', 'IS', 'O'], ['Contract Code', 'IS', 'O'],
    ['Contract Effective Date', 'DT', 'O'], ['Contract Amount', 'NM', 'O'], ['Contract Period', 'NM', 'O'], ['Interest Code', 'IS', 'O'],
    ['Transfer to Bad Debt Code', 'IS', 'O'], ['Transfer to Bad Debt Date', 'DT', 'O'], ['Bad Debt Agency Code', 'IS', 'O'],
    ['Bad Debt Transfer Amount', 'NM', 'O'], ['Bad Debt Recovery Amount', 'NM', 'O'], ['Delete Account Indicator', 'IS', 'O'],
    ['Delete Account Date', 'DT', 'O'], ['Discharge Disposition', 'IS', 'O'], ['Discharged to Location', 'DLD', 'O'], ['Diet Type', 'CE', 'O'],
    ['Servicing Facility', 'IS', 'O'], ['Bed Status', 'IS', 'B'], ['Account Status', 'IS', 'O'], ['Pending Location', 'PL', 'O'],
    ['Prior Temporary Location', 'PL', 'O'], ['Admit Date/Time', 'TS', 'O'], ['Discharge Date/Time', 'TS', 'O'], ['Current Patient Balance', 'NM', 'O'],
    ['Total Charges', 'NM', 'O'], ['Total Adjustments', 'NM', 'O'], ['Total Payments', 'NM', 'O'], ['Alternate Visit ID', 'CX', 'O'],
    ['Visit Indicator', 'IS', 'O'], ['Other Healthcare Provider', 'XCN', 'B']]);

  seg('PV2', 'Patient Visit - Additional Information', 'Visit details that do not fit PV1: expected admit and discharge dates, admit reason, visit description, and similar.', [
    ['Prior Pending Location', 'PL', 'C'], ['Accommodation Code', 'CE', 'O'], ['Admit Reason', 'CE', 'O'], ['Transfer Reason', 'CE', 'O'],
    ['Patient Valuables', 'ST', 'O'], ['Patient Valuables Location', 'ST', 'O'], ['Visit User Code', 'IS', 'O'], ['Expected Admit Date/Time', 'TS', 'O'],
    ['Expected Discharge Date/Time', 'TS', 'O'], ['Estimated Length of Inpatient Stay', 'NM', 'O'], ['Actual Length of Inpatient Stay', 'NM', 'O'],
    ['Visit Description', 'ST', 'O'], ['Referral Source Code', 'XCN', 'O'], ['Previous Service Date', 'DT', 'O'],
    ['Employment Illness Related Indicator', 'ID', 'O', '0136'], ['Purge Status Code', 'IS', 'O'], ['Purge Status Date', 'DT', 'O'], ['Special Program Code', 'IS', 'O'],
    ['Retention Indicator', 'ID', 'O', '0136'], ['Expected Number of Insurance Plans', 'NM', 'O'], ['Visit Publicity Code', 'IS', 'O'],
    ['Visit Protection Indicator', 'ID', 'O', '0136'], ['Clinic Organization Name', 'XON', 'O'], ['Patient Status Code', 'IS', 'O'], ['Visit Priority Code', 'IS', 'O'],
    ['Previous Treatment Date', 'DT', 'O'], ['Expected Discharge Disposition', 'IS', 'O'], ['Signature on File Date', 'DT', 'O'], ['First Similar Illness Date', 'DT', 'O'],
    ['Patient Charge Adjustment Code', 'CE', 'O'], ['Recurring Service Code', 'IS', 'O'], ['Billing Media Code', 'ID', 'O', '0136'],
    ['Expected Surgery Date and Time', 'TS', 'O'], ['Military Partnership Code', 'ID', 'O', '0136'], ['Military Non-Availability Code', 'ID', 'O', '0136'],
    ['Newborn Baby Indicator', 'ID', 'O', '0136'], ['Baby Detained Indicator', 'ID', 'O', '0136'], ['Mode of Arrival Code', 'CE', 'O'], ['Recreational Drug Use Code', 'CE', 'O'],
    ['Admission Level of Care Code', 'CE', 'O'], ['Precaution Code', 'CE', 'O'], ['Patient Condition Code', 'CE', 'O'], ['Living Will Code', 'IS', 'O'],
    ['Organ Donor Code', 'IS', 'O'], ['Advance Directive Code', 'CE', 'O'], ['Patient Status Effective Date', 'DT', 'O'], ['Expected LOA Return Date/Time', 'TS', 'C'],
    ['Expected Pre-admission Testing Date/Time', 'TS', 'O'], ['Notify Clergy Code', 'IS', 'O']]);

  seg('ORC', 'Common Order', 'Fields shared by every kind of order: what to do with the order (new, cancel, status change), order numbers, who ordered it and when.', [
    ['Order Control', 'ID', 'R', '0119'], ['Placer Order Number', 'EI', 'C'], ['Filler Order Number', 'EI', 'C'], ['Placer Group Number', 'EI', 'O'],
    ['Order Status', 'ID', 'O', '0038'], ['Response Flag', 'ID', 'O'], ['Quantity/Timing', 'TQ', 'B'], ['Parent', 'EIP', 'O'],
    ['Date/Time of Transaction', 'TS', 'O'], ['Entered By', 'XCN', 'O'], ['Verified By', 'XCN', 'O'], ['Ordering Provider', 'XCN', 'O'],
    ["Enterer's Location", 'PL', 'O'], ['Call Back Phone Number', 'XTN', 'O'], ['Order Effective Date/Time', 'TS', 'O'],
    ['Order Control Code Reason', 'CE', 'O'], ['Entering Organization', 'CE', 'O'], ['Entering Device', 'CE', 'O'], ['Action By', 'XCN', 'O'],
    ['Advanced Beneficiary Notice Code', 'CE', 'O'], ['Ordering Facility Name', 'XON', 'O'], ['Ordering Facility Address', 'XAD', 'O'],
    ['Ordering Facility Phone Number', 'XTN', 'O'], ['Ordering Provider Address', 'XAD', 'O'], ['Order Status Modifier', 'CWE', 'O'],
    ['Advanced Beneficiary Notice Override Reason', 'CWE', 'C'], ["Filler's Expected Availability Date/Time", 'TS', 'O'],
    ['Confidentiality Code', 'CWE', 'O'], ['Order Type', 'CWE', 'O'], ['Enterer Authorization Mode', 'CNE', 'O'], ['Parent Universal Service Identifier', 'CWE', 'O']]);

  seg('OBR', 'Observation Request', 'The order or report header for results: which test or study, when the specimen was collected, who ordered it, and the overall result status.', [
    ['Set ID - OBR', 'SI', 'O'], ['Placer Order Number', 'EI', 'C'], ['Filler Order Number', 'EI', 'C'], ['Universal Service Identifier', 'CE', 'R'],
    ['Priority - OBR', 'ID', 'B'], ['Requested Date/Time', 'TS', 'B'], ['Observation Date/Time', 'TS', 'C'], ['Observation End Date/Time', 'TS', 'O'],
    ['Collection Volume', 'CQ', 'O'], ['Collector Identifier', 'XCN', 'O'], ['Specimen Action Code', 'ID', 'O', '0065'], ['Danger Code', 'CE', 'O'],
    ['Relevant Clinical Information', 'ST', 'O'], ['Specimen Received Date/Time', 'TS', 'B'], ['Specimen Source', 'SPS', 'B'], ['Ordering Provider', 'XCN', 'O'],
    ['Order Callback Phone Number', 'XTN', 'O'], ['Placer Field 1', 'ST', 'O'], ['Placer Field 2', 'ST', 'O'], ['Filler Field 1', 'ST', 'O'],
    ['Filler Field 2', 'ST', 'O'], ['Results Rpt/Status Chng - Date/Time', 'TS', 'C'], ['Charge to Practice', 'MOC', 'O'],
    ['Diagnostic Serv Sect ID', 'ID', 'O', '0074'], ['Result Status', 'ID', 'C', '0123'], ['Parent Result', 'PRL', 'O'], ['Quantity/Timing', 'TQ', 'B'],
    ['Result Copies To', 'XCN', 'O'], ['Parent', 'EIP', 'O'], ['Transportation Mode', 'ID', 'O'], ['Reason for Study', 'CE', 'O'],
    ['Principal Result Interpreter', 'NDL', 'O'], ['Assistant Result Interpreter', 'NDL', 'O'], ['Technician', 'NDL', 'O'], ['Transcriptionist', 'NDL', 'O'],
    ['Scheduled Date/Time', 'TS', 'O'], ['Number of Sample Containers', 'NM', 'O'], ['Transport Logistics of Collected Sample', 'CE', 'O'],
    ["Collector's Comment", 'CE', 'O'], ['Transport Arrangement Responsibility', 'CE', 'O'], ['Transport Arranged', 'ID', 'O'], ['Escort Required', 'ID', 'O'],
    ['Planned Patient Transport Comment', 'CE', 'O'], ['Procedure Code', 'CE', 'O'], ['Procedure Code Modifier', 'CE', 'O'],
    ['Placer Supplemental Service Information', 'CE', 'O'], ['Filler Supplemental Service Information', 'CE', 'O'],
    ['Medically Necessary Duplicate Procedure Reason', 'CWE', 'C'], ['Result Handling', 'IS', 'O'], ['Parent Universal Service Identifier', 'CWE', 'O']]);

  seg('OBX', 'Observation/Result', 'One result value: a lab analyte, a vital sign, a line of a report, or an embedded document. OBX-2 says how to read OBX-5.', [
    ['Set ID - OBX', 'SI', 'O'], ['Value Type', 'ID', 'C', '0125'], ['Observation Identifier', 'CE', 'R'], ['Observation Sub-ID', 'ST', 'C'],
    ['Observation Value', 'varies', 'C'], ['Units', 'CE', 'O'], ['References Range', 'ST', 'O'], ['Abnormal Flags', 'IS', 'O', '0078'],
    ['Probability', 'NM', 'O'], ['Nature of Abnormal Test', 'ID', 'O'], ['Observation Result Status', 'ID', 'R', '0085'],
    ['Effective Date of Reference Range', 'TS', 'O'], ['User Defined Access Checks', 'ST', 'O'], ['Date/Time of the Observation', 'TS', 'O'],
    ["Producer's ID", 'CE', 'O'], ['Responsible Observer', 'XCN', 'O'], ['Observation Method', 'CE', 'O'], ['Equipment Instance Identifier', 'EI', 'O'],
    ['Date/Time of the Analysis', 'TS', 'O'], ['Reserved for harmonization with V2.6', '', 'X'], ['Reserved for harmonization with V2.6', '', 'X'],
    ['Reserved for harmonization with V2.6', '', 'X'], ['Performing Organization Name', 'XON', 'O'], ['Performing Organization Address', 'XAD', 'O'],
    ['Performing Organization Medical Director', 'XCN', 'O']]);

  seg('NTE', 'Notes and Comments', 'Free-text comments attached to the segment just before it, such as a note on an order or a result.', [
    ['Set ID - NTE', 'SI', 'O'], ['Source of Comment', 'ID', 'O', '0105'], ['Comment', 'FT', 'O'], ['Comment Type', 'CE', 'O']]);

  seg('AL1', 'Patient Allergy Information', 'One allergy or adverse reaction per segment: allergen type, allergen, severity and reaction.', [
    ['Set ID - AL1', 'SI', 'R'], ['Allergen Type Code', 'CE', 'O', '0127'], ['Allergen Code/Mnemonic/Description', 'CE', 'R'],
    ['Allergy Severity Code', 'CE', 'O', '0128'], ['Allergy Reaction Code', 'ST', 'O'], ['Identification Date', 'DT', 'B']]);

  seg('DG1', 'Diagnosis', 'One diagnosis per segment, with its code, type (admitting, working, final) and priority.', [
    ['Set ID - DG1', 'SI', 'R'], ['Diagnosis Coding Method', 'ID', 'B'], ['Diagnosis Code - DG1', 'CE', 'O'], ['Diagnosis Description', 'ST', 'B'],
    ['Diagnosis Date/Time', 'TS', 'O'], ['Diagnosis Type', 'IS', 'R', '0052'], ['Major Diagnostic Category', 'CE', 'B'], ['Diagnostic Related Group', 'CE', 'B'],
    ['DRG Approval Indicator', 'ID', 'B'], ['DRG Grouper Review Code', 'IS', 'B'], ['Outlier Type', 'CE', 'B'], ['Outlier Days', 'NM', 'B'],
    ['Outlier Cost', 'CP', 'B'], ['Grouper Version And Type', 'ST', 'B'], ['Diagnosis Priority', 'ID', 'O'], ['Diagnosing Clinician', 'XCN', 'O'],
    ['Diagnosis Classification', 'IS', 'O'], ['Confidential Indicator', 'ID', 'O', '0136'], ['Attestation Date/Time', 'TS', 'O'],
    ['Diagnosis Identifier', 'EI', 'C'], ['Diagnosis Action Code', 'ID', 'C', '0206']]);

  seg('MRG', 'Merge Patient Information', 'The old identifiers in a merge or move: which record is being folded into the patient named in PID.', [
    ['Prior Patient Identifier List', 'CX', 'R'], ['Prior Alternate Patient ID', 'CX', 'B'], ['Prior Patient Account Number', 'CX', 'O'],
    ['Prior Patient ID', 'CX', 'B'], ['Prior Visit Number', 'CX', 'O'], ['Prior Alternate Visit ID', 'CX', 'O'], ['Prior Patient Name', 'XPN', 'O']]);

  seg('IN1', 'Insurance', 'One insurance plan per segment: payer, plan, group and the insured person. Order of IN1 segments usually means coverage order.', [
    ['Set ID - IN1', 'SI', 'R'], ['Insurance Plan ID', 'CE', 'R'], ['Insurance Company ID', 'CX', 'R'], ['Insurance Company Name', 'XON', 'O'],
    ['Insurance Company Address', 'XAD', 'O'], ['Insurance Co Contact Person', 'XPN', 'O'], ['Insurance Co Phone Number', 'XTN', 'O'],
    ['Group Number', 'ST', 'O'], ['Group Name', 'XON', 'O'], ["Insured's Group Emp ID", 'CX', 'O'], ["Insured's Group Emp Name", 'XON', 'O'],
    ['Plan Effective Date', 'DT', 'O'], ['Plan Expiration Date', 'DT', 'O'], ['Authorization Information', 'AUI', 'O'], ['Plan Type', 'IS', 'O'],
    ['Name Of Insured', 'XPN', 'O'], ["Insured's Relationship To Patient", 'CE', 'O', '0063'], ["Insured's Date Of Birth", 'TS', 'O'],
    ["Insured's Address", 'XAD', 'O'], ['Assignment Of Benefits', 'IS', 'O'], ['Coordination Of Benefits', 'IS', 'O'], ['Coord Of Ben. Priority', 'ST', 'O'],
    ['Notice Of Admission Flag', 'ID', 'O', '0136'], ['Notice Of Admission Date', 'DT', 'O'], ['Report Of Eligibility Flag', 'ID', 'O', '0136'],
    ['Report Of Eligibility Date', 'DT', 'O'], ['Release Information Code', 'IS', 'O'], ['Pre-Admit Cert (PAC)', 'ST', 'O'], ['Verification Date/Time', 'TS', 'O'],
    ['Verification By', 'XCN', 'O'], ['Type Of Agreement Code', 'IS', 'O'], ['Billing Status', 'IS', 'O'], ['Lifetime Reserve Days', 'NM', 'O'],
    ['Delay Before L.R. Day', 'NM', 'O'], ['Company Plan Code', 'IS', 'O'], ['Policy Number', 'ST', 'O'], ['Policy Deductible', 'CP', 'O'],
    ['Policy Limit - Amount', 'CP', 'B'], ['Policy Limit - Days', 'NM', 'O'], ['Room Rate - Semi-Private', 'CP', 'B'], ['Room Rate - Private', 'CP', 'B'],
    ["Insured's Employment Status", 'CE', 'O'], ["Insured's Administrative Sex", 'IS', 'O', '0001'], ["Insured's Employer's Address", 'XAD', 'O'],
    ['Verification Status', 'ST', 'O'], ['Prior Insurance Plan ID', 'IS', 'O'], ['Coverage Type', 'IS', 'O'], ['Handicap', 'IS', 'O'],
    ["Insured's ID Number", 'CX', 'O'], ['Signature Code', 'IS', 'O'], ['Signature Code Date', 'DT', 'O'], ["Insured's Birth Place", 'ST', 'O'],
    ['VIP Indicator', 'IS', 'O']]);

  seg('SCH', 'Scheduling Activity Information', 'An appointment: its identifiers, reason, type, duration, timing, contacts and status. Drives SIU scheduling feeds.', [
    ['Placer Appointment ID', 'EI', 'C'], ['Filler Appointment ID', 'EI', 'C'], ['Occurrence Number', 'NM', 'C'], ['Placer Group Number', 'EI', 'O'],
    ['Schedule ID', 'CE', 'O'], ['Event Reason', 'CE', 'R'], ['Appointment Reason', 'CE', 'O'], ['Appointment Type', 'CE', 'O'],
    ['Appointment Duration', 'NM', 'B'], ['Appointment Duration Units', 'CE', 'B'], ['Appointment Timing Quantity', 'TQ', 'B'],
    ['Placer Contact Person', 'XCN', 'O'], ['Placer Contact Phone Number', 'XTN', 'O'], ['Placer Contact Address', 'XAD', 'O'],
    ['Placer Contact Location', 'PL', 'O'], ['Filler Contact Person', 'XCN', 'R'], ['Filler Contact Phone Number', 'XTN', 'O'],
    ['Filler Contact Address', 'XAD', 'O'], ['Filler Contact Location', 'PL', 'O'], ['Entered By Person', 'XCN', 'R'], ['Entered By Phone Number', 'XTN', 'O'],
    ['Entered By Location', 'PL', 'O'], ['Parent Placer Appointment ID', 'EI', 'O'], ['Parent Filler Appointment ID', 'EI', 'C'],
    ['Filler Status Code', 'CE', 'O', '0278'], ['Placer Order Number', 'EI', 'C'], ['Filler Order Number', 'EI', 'C']]);

  seg('TQ1', 'Timing/Quantity', 'When and how often something should happen: quantity, repeat pattern, start and end, priority.', [
    ['Set ID - TQ1', 'SI', 'O'], ['Quantity', 'CQ', 'O'], ['Repeat Pattern', 'RPT', 'O'], ['Explicit Time', 'TM', 'O'], ['Relative Time and Units', 'CQ', 'O'],
    ['Service Duration', 'CQ', 'O'], ['Start date/time', 'TS', 'O'], ['End date/time', 'TS', 'O'], ['Priority', 'CWE', 'O'], ['Condition text', 'TX', 'O'],
    ['Text instruction', 'TX', 'O'], ['Conjunction', 'ID', 'C'], ['Occurrence duration', 'CQ', 'O'], ['Total occurrences', 'NM', 'O']]);

  seg('RGS', 'Resource Group', 'Opens a group of resources (services, locations, people) that an appointment needs.', [
    ['Set ID - RGS', 'SI', 'R'], ['Segment Action Code', 'ID', 'C', '0206'], ['Resource Group ID', 'CE', 'O']]);

  seg('AIS', 'Appointment Information - Service', 'A service needed for the appointment, with its start time and duration.', [
    ['Set ID - AIS', 'SI', 'R'], ['Segment Action Code', 'ID', 'C', '0206'], ['Universal Service Identifier', 'CE', 'R'], ['Start Date/Time', 'TS', 'C'],
    ['Start Date/Time Offset', 'NM', 'C'], ['Start Date/Time Offset Units', 'CE', 'C'], ['Duration', 'NM', 'O'], ['Duration Units', 'CE', 'O'],
    ['Allow Substitution Code', 'IS', 'C'], ['Filler Status Code', 'CE', 'C', '0278'], ['Placer Supplemental Service Information', 'CE', 'O'],
    ['Filler Supplemental Service Information', 'CE', 'O']]);

  seg('AIL', 'Appointment Information - Location Resource', 'A room or location needed for the appointment.', [
    ['Set ID - AIL', 'SI', 'R'], ['Segment Action Code', 'ID', 'C', '0206'], ['Location Resource ID', 'PL', 'C'], ['Location Type-AIL', 'CE', 'C'],
    ['Location Group', 'CE', 'O'], ['Start Date/Time', 'TS', 'C'], ['Start Date/Time Offset', 'NM', 'C'], ['Start Date/Time Offset Units', 'CE', 'C'],
    ['Duration', 'NM', 'O'], ['Duration Units', 'CE', 'O'], ['Allow Substitution Code', 'IS', 'C'], ['Filler Status Code', 'CE', 'C', '0278']]);

  seg('AIP', 'Appointment Information - Personnel Resource', 'A clinician or staff member needed for the appointment.', [
    ['Set ID - AIP', 'SI', 'R'], ['Segment Action Code', 'ID', 'C', '0206'], ['Personnel Resource ID', 'XCN', 'C'], ['Resource Type', 'CE', 'C'],
    ['Resource Group', 'CE', 'O'], ['Start Date/Time', 'TS', 'C'], ['Start Date/Time Offset', 'NM', 'C'], ['Start Date/Time Offset Units', 'CE', 'C'],
    ['Duration', 'NM', 'O'], ['Duration Units', 'CE', 'O'], ['Allow Substitution Code', 'IS', 'C'], ['Filler Status Code', 'CE', 'C', '0278']]);

  seg('TXA', 'Transcription Document Header', 'Describes a clinical document: its type, author, status, unique number and authentication. The content itself travels in OBX.', [
    ['Set ID- TXA', 'SI', 'R'], ['Document Type', 'IS', 'R'], ['Document Content Presentation', 'ID', 'C'], ['Activity Date/Time', 'TS', 'O'],
    ['Primary Activity Provider Code/Name', 'XCN', 'C'], ['Origination Date/Time', 'TS', 'O'], ['Transcription Date/Time', 'TS', 'C'],
    ['Edit Date/Time', 'TS', 'O'], ['Originator Code/Name', 'XCN', 'O'], ['Assigned Document Authenticator', 'XCN', 'O'],
    ['Transcriptionist Code/Name', 'XCN', 'C'], ['Unique Document Number', 'EI', 'R'], ['Parent Document Number', 'EI', 'C'],
    ['Placer Order Number', 'EI', 'O'], ['Filler Order Number', 'EI', 'O'], ['Unique Document File Name', 'ST', 'O'],
    ['Document Completion Status', 'ID', 'R', '0271'], ['Document Confidentiality Status', 'ID', 'O'], ['Document Availability Status', 'ID', 'O', '0273'],
    ['Document Storage Status', 'ID', 'O'], ['Document Change Reason', 'ST', 'C'], ['Authentication Person, Time Stamp', 'PPN', 'C'],
    ['Distributed Copies (Code and Name of Recipients)', 'XCN', 'O']]);

  seg('RXA', 'Pharmacy/Treatment Administration', 'A dose that was given (or refused): what, how much, when, lot number and manufacturer. The heart of immunization messages.', [
    ['Give Sub-ID Counter', 'NM', 'R'], ['Administration Sub-ID Counter', 'NM', 'R'], ['Date/Time Start of Administration', 'TS', 'R'],
    ['Date/Time End of Administration', 'TS', 'R'], ['Administered Code', 'CE', 'R'], ['Administered Amount', 'NM', 'R'], ['Administered Units', 'CE', 'C'],
    ['Administered Dosage Form', 'CE', 'O'], ['Administration Notes', 'CE', 'O'], ['Administering Provider', 'XCN', 'O'],
    ['Administered-at Location', 'LA2', 'C'], ['Administered Per (Time Unit)', 'ST', 'C'], ['Administered Strength', 'NM', 'O'],
    ['Administered Strength Units', 'CE', 'O'], ['Substance Lot Number', 'ST', 'O'], ['Substance Expiration Date', 'TS', 'O'],
    ['Substance Manufacturer Name', 'CE', 'O'], ['Substance/Treatment Refusal Reason', 'CE', 'O'], ['Indication', 'CE', 'O'],
    ['Completion Status', 'ID', 'O', '0322'], ['Action Code - RXA', 'ID', 'O', '0323'], ['System Entry Date/Time', 'TS', 'O'],
    ['Administered Drug Strength Volume', 'NM', 'O'], ['Administered Drug Strength Volume Units', 'CWE', 'O'], ['Administered Barcode Identifier', 'CWE', 'O'],
    ['Pharmacy Order Type', 'ID', 'O']]);

  seg('RXR', 'Pharmacy/Treatment Route', 'How a medication or vaccine was given: route, site, device and method.', [
    ['Route', 'CE', 'R'], ['Administration Site', 'CWE', 'O'], ['Administration Device', 'CE', 'O'], ['Administration Method', 'CWE', 'O'],
    ['Routing Instruction', 'CE', 'O'], ['Administration Site Modifier', 'CWE', 'O']]);

  seg('SPM', 'Specimen', 'The specimen behind a result: type, collection method, source site, collection and receipt times, and condition.', [
    ['Set ID - SPM', 'SI', 'O'], ['Specimen ID', 'EIP', 'O'], ['Specimen Parent IDs', 'EIP', 'O'], ['Specimen Type', 'CWE', 'R'],
    ['Specimen Type Modifier', 'CWE', 'O'], ['Specimen Additives', 'CWE', 'O'], ['Specimen Collection Method', 'CWE', 'O'], ['Specimen Source Site', 'CWE', 'O'],
    ['Specimen Source Site Modifier', 'CWE', 'O'], ['Specimen Collection Site', 'CWE', 'O'], ['Specimen Role', 'CWE', 'O'], ['Specimen Collection Amount', 'CQ', 'O'],
    ['Grouped Specimen Count', 'NM', 'C'], ['Specimen Description', 'ST', 'O'], ['Specimen Handling Code', 'CWE', 'O'], ['Specimen Risk Code', 'CWE', 'O'],
    ['Specimen Collection Date/Time', 'DR', 'O'], ['Specimen Received Date/Time', 'TS', 'O'], ['Specimen Expiration Date/Time', 'TS', 'O'],
    ['Specimen Availability', 'ID', 'O'], ['Specimen Reject Reason', 'CWE', 'O'], ['Specimen Quality', 'CWE', 'O'], ['Specimen Appropriateness', 'CWE', 'O'],
    ['Specimen Condition', 'CWE', 'O'], ['Specimen Current Quantity', 'CQ', 'O'], ['Number of Specimen Containers', 'NM', 'O'], ['Container Type', 'CWE', 'O'],
    ['Container Condition', 'CWE', 'O'], ['Specimen Child Role', 'CWE', 'O']]);

  seg('MSA', 'Message Acknowledgment', 'The answer to a message: accepted, error or rejected, plus the control ID of the message being acknowledged.', [
    ['Acknowledgment Code', 'ID', 'R', '0008'], ['Message Control ID', 'ST', 'R'], ['Text Message', 'ST', 'B'], ['Expected Sequence Number', 'NM', 'O'],
    ['Delayed Acknowledgment Type', '', 'W'], ['Error Condition', 'CE', 'B']]);

  seg('ERR', 'Error', 'Why a message was rejected or partly failed: where the error is, its HL7 error code and severity.', [
    ['Error Code and Location', 'ELD', 'B'], ['Error Location', 'ERL', 'O'], ['HL7 Error Code', 'CWE', 'R', '0357'], ['Severity', 'ID', 'R', '0516'],
    ['Application Error Code', 'CWE', 'O'], ['Application Error Parameter', 'ST', 'O'], ['Diagnostic Information', 'TX', 'O'], ['User Message', 'TX', 'O'],
    ['Inform Person Indicator', 'IS', 'O'], ['Override Type', 'CWE', 'O'], ['Override Reason Code', 'CWE', 'O'], ['Help Desk Contact Point', 'XTN', 'O']]);

  seg('FT1', 'Financial Transaction', 'One billable event: a charge, credit, adjustment or payment posted to a patient account, with its code, quantity, amount, department and the clinicians involved. DFT messages carry one FT1 per transaction.', [
    ['Set ID - FT1', 'SI', 'O'], ['Transaction ID', 'ST', 'O'], ['Transaction Batch ID', 'ST', 'O'], ['Transaction Date', 'DR', 'R'],
    ['Transaction Posting Date', 'TS', 'O'], ['Transaction Type', 'IS', 'R'], ['Transaction Code', 'CE', 'R'], ['Transaction Description', 'ST', 'B'],
    ['Transaction Description - Alt', 'ST', 'B'], ['Transaction Quantity', 'NM', 'O'], ['Transaction Amount - Extended', 'CP', 'O'],
    ['Transaction Amount - Unit', 'CP', 'O'], ['Department Code', 'CE', 'O'], ['Insurance Plan ID', 'CE', 'O'], ['Insurance Amount', 'CP', 'O'],
    ['Assigned Patient Location', 'PL', 'O'], ['Fee Schedule', 'IS', 'O'], ['Patient Type', 'IS', 'O'], ['Diagnosis Code - FT1', 'CE', 'O'],
    ['Performed By Code', 'XCN', 'O'], ['Ordered By Code', 'XCN', 'O'], ['Unit Cost', 'CP', 'O'], ['Filler Order Number', 'EI', 'O'],
    ['Entered By Code', 'XCN', 'O'], ['Procedure Code', 'CE', 'O'], ['Procedure Code Modifier', 'CE', 'O'], ['Advanced Beneficiary Notice Code', 'CE', 'O'],
    ['Medically Necessary Duplicate Procedure Reason', 'CWE', 'O'], ['NDC Code', 'CNE', 'O', '0549'], ['Payment Reference ID', 'CX', 'O'],
    ['Transaction Reference Key', 'SI', 'O']]);

  seg('GT1', 'Guarantor', 'The person or organization responsible for the bill, which is often not the patient: their name, address, phones, relationship to the patient, employer and billing flags. Repeats when there is more than one guarantor.', [
    ['Set ID - GT1', 'SI', 'R'], ['Guarantor Number', 'CX', 'O'], ['Guarantor Name', 'XPN', 'R'], ['Guarantor Spouse Name', 'XPN', 'O'],
    ['Guarantor Address', 'XAD', 'O'], ['Guarantor Ph Num - Home', 'XTN', 'O'], ['Guarantor Ph Num - Business', 'XTN', 'O'],
    ['Guarantor Date/Time of Birth', 'TS', 'O'], ['Guarantor Administrative Sex', 'IS', 'O', '0001'], ['Guarantor Type', 'IS', 'O'],
    ['Guarantor Relationship', 'CE', 'O', '0063'], ['Guarantor SSN', 'ST', 'O'], ['Guarantor Date - Begin', 'DT', 'O'], ['Guarantor Date - End', 'DT', 'O'],
    ['Guarantor Priority', 'NM', 'O'], ['Guarantor Employer Name', 'XPN', 'O'], ['Guarantor Employer Address', 'XAD', 'O'],
    ['Guarantor Employer Phone Number', 'XTN', 'O'], ['Guarantor Employee ID Number', 'CX', 'O'], ['Guarantor Employment Status', 'IS', 'O'],
    ['Guarantor Organization Name', 'XON', 'O'], ['Guarantor Billing Hold Flag', 'ID', 'O', '0136'], ['Guarantor Credit Rating Code', 'CE', 'O'],
    ['Guarantor Death Date And Time', 'TS', 'O'], ['Guarantor Death Flag', 'ID', 'O', '0136'], ['Guarantor Charge Adjustment Code', 'CE', 'O'],
    ['Guarantor Household Annual Income', 'CP', 'O'], ['Guarantor Household Size', 'NM', 'O'], ['Guarantor Employer ID Number', 'CX', 'O'],
    ['Guarantor Marital Status Code', 'CE', 'O', '0002'], ['Guarantor Hire Effective Date', 'DT', 'O'], ['Employment Stop Date', 'DT', 'O'],
    ['Living Dependency', 'IS', 'O'], ['Ambulatory Status', 'IS', 'O'], ['Citizenship', 'CE', 'O'], ['Primary Language', 'CE', 'O'],
    ['Living Arrangement', 'IS', 'O'], ['Publicity Code', 'CE', 'O'], ['Protection Indicator', 'ID', 'O', '0136'], ['Student Indicator', 'IS', 'O'],
    ['Religion', 'CE', 'O'], ["Mother's Maiden Name", 'XPN', 'O'], ['Nationality', 'CE', 'O'], ['Ethnic Group', 'CE', 'O', '0189'],
    ["Contact Person's Name", 'XPN', 'O'], ["Contact Person's Telephone Number", 'XTN', 'O'], ['Contact Reason', 'CE', 'O'], ['Contact Relationship', 'IS', 'O'],
    ['Job Title', 'ST', 'O'], ['Job Code/Class', 'JCC', 'O'], ["Guarantor Employer's Organization Name", 'XON', 'O'], ['Handicap', 'IS', 'O'],
    ['Job Status', 'IS', 'O'], ['Guarantor Financial Class', 'FC', 'O'], ['Guarantor Race', 'CE', 'O', '0005'], ['Guarantor Birth Place', 'ST', 'O'],
    ['VIP Indicator', 'IS', 'O']]);

  seg('PR1', 'Procedures', 'One procedure performed on the patient: its code, date and time, duration, the clinicians involved and the diagnosis that justified it. Used in billing and discharge messages.', [
    ['Set ID - PR1', 'SI', 'R'], ['Procedure Coding Method', 'IS', 'B'], ['Procedure Code', 'CE', 'R'], ['Procedure Description', 'ST', 'B'],
    ['Procedure Date/Time', 'TS', 'R'], ['Procedure Functional Type', 'IS', 'O', '0230'], ['Procedure Minutes', 'NM', 'O'], ['Anesthesiologist', 'XCN', 'B'],
    ['Anesthesia Code', 'IS', 'O'], ['Anesthesia Minutes', 'NM', 'O'], ['Surgeon', 'XCN', 'B'], ['Procedure Practitioner', 'XCN', 'B'],
    ['Consent Code', 'CE', 'O'], ['Procedure Priority', 'ID', 'O'], ['Associated Diagnosis Code', 'CE', 'O'], ['Procedure Code Modifier', 'CE', 'O'],
    ['Procedure DRG Type', 'IS', 'O'], ['Tissue Type Code', 'CE', 'O'], ['Procedure Identifier', 'EI', 'C'], ['Procedure Action Code', 'ID', 'C', '0206']]);

  seg('ROL', 'Role', 'Links a person to the patient, visit or order in a named role such as attending, referring or primary care provider, and says whether the link is being added, changed or removed.', [
    ['Role Instance ID', 'EI', 'C'], ['Action Code', 'ID', 'R', '0287'], ['Role-ROL', 'CE', 'R', '0443'], ['Role Person', 'XCN', 'R'],
    ['Role Begin Date/Time', 'TS', 'O'], ['Role End Date/Time', 'TS', 'O'], ['Role Duration', 'CE', 'O'], ['Role Action Reason', 'CE', 'O'],
    ['Provider Type', 'CE', 'O'], ['Organization Unit Type', 'CE', 'O'], ['Office/Home Address/Birthplace', 'XAD', 'O'], ['Phone', 'XTN', 'O']]);

  seg('RXO', 'Pharmacy/Treatment Order', 'What the prescriber asked for, in the prescriber\'s own terms: the drug, the dose range, the form, the substitution rules and how much to dispense. Pharmacy answers with an RXE.', [
    ['Requested Give Code', 'CE', 'C'], ['Requested Give Amount - Minimum', 'NM', 'C'], ['Requested Give Amount - Maximum', 'NM', 'O'],
    ['Requested Give Units', 'CE', 'C'], ['Requested Dosage Form', 'CE', 'C'], ["Provider's Pharmacy/Treatment Instructions", 'CE', 'O'],
    ["Provider's Administration Instructions", 'CE', 'O'], ['Deliver-To Location', 'LA1', 'O'], ['Allow Substitutions', 'ID', 'O', '0161'],
    ['Requested Dispense Code', 'CE', 'O'], ['Requested Dispense Amount', 'NM', 'O'], ['Requested Dispense Units', 'CE', 'O'],
    ['Number Of Refills', 'NM', 'O'], ["Ordering Provider's DEA Number", 'XCN', 'C'], ["Pharmacist/Treatment Supplier's Verifier ID", 'XCN', 'C'],
    ['Needs Human Review', 'ID', 'O', '0136'], ['Requested Give Per (Time Unit)', 'ST', 'C'], ['Requested Give Strength', 'NM', 'O'],
    ['Requested Give Strength Units', 'CE', 'O'], ['Indication', 'CE', 'O'], ['Requested Give Rate Amount', 'ST', 'O'],
    ['Requested Give Rate Units', 'CE', 'O'], ['Total Daily Dose', 'CQ', 'O'], ['Supplementary Code', 'CE', 'O'],
    ['Requested Drug Strength Volume', 'NM', 'O'], ['Requested Drug Strength Volume Units', 'CWE', 'O'], ['Pharmacy Order Type', 'ID', 'O'], ['Dispensing Interval', 'NM', 'O']]);

  seg('RXE', 'Pharmacy/Treatment Encoded Order', 'The pharmacy\'s coded version of a medication order: the exact drug, dose, units, form, dispense quantity, refills and prescription number. The segment that downstream dispensing systems act on.', [
    ['Quantity/Timing', 'TQ', 'B'], ['Give Code', 'CE', 'R'], ['Give Amount - Minimum', 'NM', 'R'], ['Give Amount - Maximum', 'NM', 'O'],
    ['Give Units', 'CE', 'R'], ['Give Dosage Form', 'CE', 'O'], ["Provider's Administration Instructions", 'CE', 'O'], ['Deliver-To Location', 'LA1', 'B'],
    ['Substitution Status', 'ID', 'O'], ['Dispense Amount', 'NM', 'C'], ['Dispense Units', 'CE', 'C'], ['Number of Refills', 'NM', 'O'],
    ["Ordering Provider's DEA Number", 'XCN', 'C'], ["Pharmacist/Treatment Supplier's Verifier ID", 'XCN', 'O'], ['Prescription Number', 'ST', 'C'],
    ['Number of Refills Remaining', 'NM', 'C'], ['Number of Refills/Doses Dispensed', 'NM', 'C'], ['D/T of Most Recent Refill or Dose Dispensed', 'TS', 'C'],
    ['Total Daily Dose', 'CQ', 'C'], ['Needs Human Review', 'ID', 'O', '0136'], ["Pharmacy/Treatment Supplier's Special Dispensing Instructions", 'CE', 'O'],
    ['Give Per (Time Unit)', 'ST', 'C'], ['Give Rate Amount', 'ST', 'O'], ['Give Rate Units', 'CE', 'O'], ['Give Strength', 'NM', 'O'],
    ['Give Strength Units', 'CE', 'O'], ['Give Indication', 'CE', 'O'], ['Dispense Package Size', 'NM', 'O'], ['Dispense Package Size Unit', 'CE', 'O'],
    ['Dispense Package Method', 'ID', 'O'], ['Supplementary Code', 'CE', 'O'], ['Original Order Date/Time', 'TS', 'O'],
    ['Give Drug Strength Volume', 'NM', 'O'], ['Give Drug Strength Volume Units', 'CWE', 'O'], ['Controlled Substance Schedule', 'CWE', 'O'],
    ['Formulary Status', 'ID', 'O'], ['Pharmaceutical Substance Alternative', 'CWE', 'O'], ['Pharmacy of Most Recent Fill', 'CWE', 'O'],
    ['Initial Dispense Amount', 'NM', 'O'], ['Dispensing Pharmacy', 'CWE', 'O'], ['Dispensing Pharmacy Address', 'XAD', 'O'],
    ['Deliver-to Patient Location', 'PL', 'O'], ['Deliver-to Address', 'XAD', 'O'], ['Pharmacy Order Type', 'ID', 'O']]);

  seg('RXC', 'Pharmacy/Treatment Component Order', 'One ingredient of a compounded medication or IV mixture: whether it is the base or an additive, which substance, how much and in what units. Repeats once per component.', [
    ['RX Component Type', 'ID', 'R', '0166'], ['Component Code', 'CE', 'R'], ['Component Amount', 'NM', 'R'], ['Component Units', 'CE', 'R'],
    ['Component Strength', 'NM', 'O'], ['Component Strength Units', 'CE', 'O'], ['Supplementary Code', 'CE', 'O'],
    ['Component Drug Strength Volume', 'NM', 'O'], ['Component Drug Strength Volume Units', 'CWE', 'O']]);

  seg('IN2', 'Insurance Additional Information', 'Extra detail about the insured person and the policy that IN1 has no room for: employer, military and Medicare or Medicaid identifiers, payer IDs and contact people. Always follows the IN1 it extends.', [
    ["Insured's Employee ID", 'CX', 'O'], ["Insured's Social Security Number", 'ST', 'O'], ["Insured's Employer's Name and ID", 'XCN', 'O'],
    ['Employer Information Data', 'IS', 'O'], ['Mail Claim Party', 'IS', 'O'], ['Medicare Health Ins Card Number', 'ST', 'O'],
    ['Medicaid Case Name', 'XPN', 'O'], ['Medicaid Case Number', 'ST', 'O'], ['Military Sponsor Name', 'XPN', 'O'], ['Military ID Number', 'ST', 'O'],
    ['Dependent Of Military Recipient', 'CE', 'O'], ['Military Organization', 'ST', 'O'], ['Military Station', 'ST', 'O'], ['Military Service', 'IS', 'O'],
    ['Military Rank/Grade', 'IS', 'O'], ['Military Status', 'IS', 'O'], ['Military Retire Date', 'DT', 'O'], ['Military Non-Avail Cert On File', 'ID', 'O'],
    ['Baby Coverage', 'ID', 'O'], ['Combine Baby Bill', 'ID', 'O'], ['Blood Deductible', 'ST', 'O'], ['Special Coverage Approval Name', 'XPN', 'O'],
    ['Special Coverage Approval Title', 'ST', 'O'], ['Non-Covered Insurance Code', 'IS', 'O'], ['Payor ID', 'CX', 'O'], ['Payor Subscriber ID', 'CX', 'O'],
    ['Eligibility Source', 'IS', 'O'], ['Room Coverage Type/Amount', 'RMC', 'O'], ['Policy Type/Amount', 'PTA', 'O'], ['Daily Deductible', 'DDI', 'O'],
    ['Living Dependency', 'IS', 'O'], ['Ambulatory Status', 'IS', 'O'], ['Citizenship', 'CE', 'O'], ['Primary Language', 'CE', 'O'],
    ['Living Arrangement', 'IS', 'O'], ['Publicity Code', 'CE', 'O'], ['Protection Indicator', 'ID', 'O', '0136'], ['Student Indicator', 'IS', 'O'],
    ['Religion', 'CE', 'O'], ["Mother's Maiden Name", 'XPN', 'O'], ['Nationality', 'CE', 'O'], ['Ethnic Group', 'CE', 'O', '0189'],
    ['Marital Status', 'CE', 'O', '0002'], ["Insured's Employment Start Date", 'DT', 'O'], ['Employment Stop Date', 'DT', 'O'], ['Job Title', 'ST', 'O'],
    ['Job Code/Class', 'JCC', 'O'], ['Job Status', 'IS', 'O'], ['Employer Contact Person Name', 'XPN', 'O'], ['Employer Contact Person Phone Number', 'XTN', 'O'],
    ['Employer Contact Reason', 'IS', 'O'], ["Insured's Contact Person's Name", 'XPN', 'O'], ["Insured's Contact Person Phone Number", 'XTN', 'O'],
    ["Insured's Contact Person Reason", 'IS', 'O'], ['Relationship to the Patient Start Date', 'DT', 'O'], ['Relationship to the Patient Stop Date', 'DT', 'O'],
    ['Insurance Co. Contact Reason', 'IS', 'O'], ['Insurance Co Contact Phone Number', 'XTN', 'O'], ['Policy Scope', 'IS', 'O'], ['Policy Source', 'IS', 'O'],
    ['Patient Member Number', 'CX', 'O'], ["Guarantor's Relationship to Insured", 'CE', 'O'], ["Insured's Phone Number - Home", 'XTN', 'O'],
    ["Insured's Employer Phone Number", 'XTN', 'O'], ['Military Handicapped Program', 'CE', 'O'], ['Suspend Flag', 'ID', 'O'], ['Copay Limit Flag', 'ID', 'O'],
    ['Stoploss Limit Flag', 'ID', 'O'], ['Insured Organization Name and ID', 'XON', 'O'], ['Insured Employer Organization Name and ID', 'XON', 'O'],
    ['Race', 'CE', 'O', '0005'], ["CMS Patient's Relationship to Insured", 'CE', 'O']]);

  seg('QPD', 'Query Parameter Definition', 'Names a query and carries its search parameters. Used by the query-by-parameter messages (QBP), for example when a system asks another for patient demographics.', [
    ['Message Query Name', 'CE', 'R'], ['Query Tag', 'ST', 'C'], ['User Parameters (in successive fields)', 'varies', 'O']]);

  seg('RCP', 'Response Control Parameter', 'Tells the responder how to answer a query: how urgent it is, how many rows to return, in what mode, and whether the request is new or a continuation.', [
    ['Query Priority', 'ID', 'O', '0091'], ['Quantity Limited Request', 'CQ', 'O'], ['Response Modality', 'CE', 'O'], ['Execution and Delivery Time', 'TS', 'C'],
    ['Modify Indicator', 'ID', 'O', '0395'], ['Sort-by Field', 'SRT', 'O'], ['Segment group inclusion', 'ID', 'O']]);

  seg('BHS', 'Batch Header', 'Opens a batch: a group of messages sent together in one transmission. Carries the sender, receiver, creation time and a batch control ID that the closing BTS segment accompanies.', [
    ['Batch Field Separator', 'ST', 'R'], ['Batch Encoding Characters', 'ST', 'R'], ['Batch Sending Application', 'HD', 'O'], ['Batch Sending Facility', 'HD', 'O'],
    ['Batch Receiving Application', 'HD', 'O'], ['Batch Receiving Facility', 'HD', 'O'], ['Batch Creation Date/Time', 'TS', 'O'], ['Batch Security', 'ST', 'O'],
    ['Batch Name/ID/Type', 'ST', 'O'], ['Batch Comment', 'ST', 'O'], ['Batch Control ID', 'ST', 'O'], ['Reference Batch Control ID', 'ST', 'O']]);

  seg('FHS', 'File Header', 'Opens a file of batches or messages, for example an overnight extract. Same shape as BHS but one level up: sender, receiver, creation time and a file control ID.', [
    ['File Field Separator', 'ST', 'R'], ['File Encoding Characters', 'ST', 'R'], ['File Sending Application', 'HD', 'O'], ['File Sending Facility', 'HD', 'O'],
    ['File Receiving Application', 'HD', 'O'], ['File Receiving Facility', 'HD', 'O'], ['File Creation Date/Time', 'TS', 'O'], ['File Security', 'ST', 'O'],
    ['File Name/ID', 'ST', 'O'], ['File Header Comment', 'ST', 'O'], ['File Control ID', 'ST', 'O'], ['Reference File Control ID', 'ST', 'O']]);

  // Component names for common composite data types (v2.5.1).
  const DT = {
    HD: ['Namespace ID', 'Universal ID', 'Universal ID Type'],
    MSG: ['Message Code', 'Trigger Event', 'Message Structure'],
    PT: ['Processing ID', 'Processing Mode'],
    VID: ['Version ID', 'Internationalization Code', 'International Version ID'],
    CX: ['ID Number', 'Check Digit', 'Check Digit Scheme', 'Assigning Authority', 'Identifier Type Code', 'Assigning Facility', 'Effective Date', 'Expiration Date'],
    XPN: ['Family Name', 'Given Name', 'Second and Further Given Names or Initials', 'Suffix', 'Prefix', 'Degree (deprecated)', 'Name Type Code'],
    XAD: ['Street Address', 'Other Designation', 'City', 'State or Province', 'Zip or Postal Code', 'Country', 'Address Type', 'Other Geographic Designation', 'County/Parish Code'],
    XTN: ['Telephone Number', 'Telecommunication Use Code', 'Telecommunication Equipment Type', 'Email Address', 'Country Code', 'Area/City Code', 'Local Number', 'Extension'],
    CE: ['Identifier', 'Text', 'Name of Coding System', 'Alternate Identifier', 'Alternate Text', 'Name of Alternate Coding System'],
    CWE: ['Identifier', 'Text', 'Name of Coding System', 'Alternate Identifier', 'Alternate Text', 'Name of Alternate Coding System', 'Coding System Version ID', 'Alternate Coding System Version ID', 'Original Text'],
    CNE: ['Identifier', 'Text', 'Name of Coding System', 'Alternate Identifier', 'Alternate Text', 'Name of Alternate Coding System'],
    XCN: ['ID Number', 'Family Name', 'Given Name', 'Second and Further Given Names or Initials', 'Suffix', 'Prefix', 'Degree (deprecated)', 'Source Table', 'Assigning Authority', 'Name Type Code'],
    XON: ['Organization Name', 'Organization Name Type Code', 'ID Number', 'Check Digit', 'Check Digit Scheme', 'Assigning Authority', 'Identifier Type Code', 'Assigning Facility', 'Name Representation Code', 'Organization Identifier'],
    PL: ['Point of Care', 'Room', 'Bed', 'Facility', 'Location Status', 'Person Location Type', 'Building', 'Floor', 'Location Description'],
    EI: ['Entity Identifier', 'Namespace ID', 'Universal ID', 'Universal ID Type'],
    EIP: ['Placer Assigned Identifier', 'Filler Assigned Identifier'],
    TS: ['Time', 'Degree of Precision'],
    CQ: ['Quantity', 'Units'],
    FC: ['Financial Class Code', 'Effective Date'],
    DLD: ['Discharge Location', 'Effective Date'],
    SN: ['Comparator', 'Num1', 'Separator/Suffix', 'Num2'],
    DR: ['Range Start Date/Time', 'Range End Date/Time'],
    NDL: ['Name', 'Start Date/time', 'End Date/time', 'Point of Care', 'Room', 'Bed', 'Facility', 'Location Status', 'Patient Location Type', 'Building', 'Floor'],
    PRL: ['Parent Observation Identifier', 'Parent Observation Sub-identifier', 'Parent Observation Value Descriptor'],
    ED: ['Source Application', 'Type of Data', 'Data Subtype', 'Encoding', 'Data'],
    PPN: ['ID Number', 'Family Name', 'Given Name', 'Second and Further Given Names or Initials', 'Suffix', 'Prefix', 'Degree', 'Source Table', 'Assigning Authority', 'Name Type Code', 'Identifier Check Digit', 'Check Digit Scheme', 'Identifier Type Code', 'Assigning Facility', 'Date/Time Action Performed'],
    LA2: ['Point of Care', 'Room', 'Bed', 'Facility', 'Location Status', 'Patient Location Type', 'Building', 'Floor', 'Street Address', 'Other Designation', 'City', 'State or Province', 'Zip or Postal Code']
  };

  const DT_NAMES = {
    ST: 'String', ID: 'Coded value (HL7 table)', IS: 'Coded value (user-defined table)', SI: 'Sequence ID', NM: 'Numeric', TS: 'Time stamp',
    DT: 'Date', TM: 'Time', TX: 'Text data', FT: 'Formatted text', HD: 'Hierarchic designator', MSG: 'Message type', PT: 'Processing type',
    VID: 'Version identifier', CX: 'Extended composite ID with check digit', XPN: 'Extended person name', XAD: 'Extended address',
    XTN: 'Extended telecommunication number', CE: 'Coded element', CWE: 'Coded with exceptions', CNE: 'Coded with no exceptions',
    XCN: 'Extended composite ID number and name for persons', XON: 'Extended composite name and ID for organizations', PL: 'Person location',
    EI: 'Entity identifier', EIP: 'Entity identifier pair', CQ: 'Composite quantity with units', SN: 'Structured numeric', ED: 'Encapsulated data',
    TQ: 'Timing quantity', DR: 'Date/time range', CP: 'Composite price', JCC: 'Job code/class', LA1: 'Location with address variation 1',
    SRT: 'Sort order', RMC: 'Room coverage', PTA: 'Policy type and amount', DDI: 'Daily deductible information', varies: 'Depends on the segment or OBX-2'
  };

  const T = {
    '0001': { F: 'Female', M: 'Male', O: 'Other', U: 'Unknown', A: 'Ambiguous', N: 'Not applicable' },
    '0002': { A: 'Separated', D: 'Divorced', M: 'Married', S: 'Single', W: 'Widowed', C: 'Common law', G: 'Living together', P: 'Domestic partner', R: 'Registered domestic partner', E: 'Legally separated', N: 'Annulled', I: 'Interlocutory', B: 'Unmarried', U: 'Unknown', O: 'Other', T: 'Unreported' },
    '0004': { E: 'Emergency', I: 'Inpatient', O: 'Outpatient', P: 'Preadmit', R: 'Recurring patient', B: 'Obstetrics', C: 'Commercial account', N: 'Not applicable', U: 'Unknown' },
    '0005': { '1002-5': 'American Indian or Alaska Native', '2028-9': 'Asian', '2054-5': 'Black or African American', '2076-8': 'Native Hawaiian or Other Pacific Islander', '2106-3': 'White', '2131-1': 'Other Race' },
    '0007': { A: 'Accident', C: 'Elective', E: 'Emergency', L: 'Labor and delivery', N: 'Newborn', R: 'Routine', U: 'Urgent' },
    '0008': { AA: 'Application accept', AE: 'Application error', AR: 'Application reject', CA: 'Commit accept', CE: 'Commit error', CR: 'Commit reject' },
    '0038': { A: 'Some, but not all, results available', CA: 'Order was canceled', CM: 'Order is completed', DC: 'Order was discontinued', ER: 'Error, order not found', HD: 'Order is on hold', IP: 'In process, unspecified', RP: 'Order has been replaced', SC: 'In process, scheduled' },
    '0052': { A: 'Admitting', W: 'Working', F: 'Final' },
    '0063': { SEL: 'Self', SPO: 'Spouse', DOM: 'Life partner', CHD: 'Child', GCH: 'Grandchild', NCH: 'Natural child', SCH: 'Stepchild', FCH: 'Foster child', DEP: 'Handicapped dependent', WRD: 'Ward of court', PAR: 'Parent', MTH: 'Mother', FTH: 'Father', CGV: 'Care giver', GRD: 'Guardian', GRP: 'Grandparent', EXF: 'Extended family', SIB: 'Sibling', BRO: 'Brother', SIS: 'Sister', FND: 'Friend', OAD: 'Other adult', EME: 'Employee', EMR: 'Employer', ASC: 'Associate', EMC: 'Emergency contact', OWN: 'Owner', TRA: 'Trainer', MGR: 'Manager', NON: 'None', UNK: 'Unknown', OTH: 'Other' },
    '0065': { A: 'Add ordered tests to the existing specimen', G: 'Generated order; reflex order', L: 'Lab to obtain specimen from patient', O: 'Specimen obtained by service other than lab', P: 'Pending specimen', R: 'Revised order', S: 'Schedule the tests specified below' },
    '0074': { LAB: 'Laboratory', CH: 'Chemistry', HM: 'Hematology', MB: 'Microbiology', SP: 'Surgical pathology', CP: 'Cytopathology', RAD: 'Radiology', CT: 'CAT scan', MR: 'Magnetic resonance', US: 'Ultrasound', NMR: 'Nuclear magnetic resonance', EC: 'Electrocardiac', PHY: 'Physician (Hx, Dx, admission note, etc.)', OTH: 'Other' },
    '0078': { L: 'Below low normal', H: 'Above high normal', LL: 'Below lower panic limits', HH: 'Above upper panic limits', '<': 'Below absolute low-off instrument scale', '>': 'Above absolute high-off instrument scale', N: 'Normal', A: 'Abnormal', AA: 'Very abnormal', U: 'Significant change up', D: 'Significant change down', B: 'Better', W: 'Worse', S: 'Susceptible', R: 'Resistant', I: 'Intermediate', MS: 'Moderately susceptible', VS: 'Very susceptible', NEG: 'Negative', POS: 'Positive' },
    '0085': { C: 'Record coming over is a correction and thus replaces a final result', D: 'Deletes the OBX record', F: 'Final results', I: 'Specimen in lab; results pending', N: 'Not asked', O: 'Order detail description only', P: 'Preliminary results', R: 'Results entered, not verified', S: 'Partial results', X: 'Results cannot be obtained for this observation', U: 'Results status change to final without retransmitting results', W: 'Post original as wrong' },
    '0103': { D: 'Debugging', P: 'Production', T: 'Training' },
    '0104': { '2.1': 'Release 2.1', '2.2': 'Release 2.2', '2.3': 'Release 2.3', '2.3.1': 'Release 2.3.1', '2.4': 'Release 2.4', '2.5': 'Release 2.5', '2.5.1': 'Release 2.5.1', '2.6': 'Release 2.6', '2.7': 'Release 2.7', '2.7.1': 'Release 2.7.1', '2.8': 'Release 2.8', '2.8.1': 'Release 2.8.1', '2.8.2': 'Release 2.8.2', '2.9': 'Release 2.9' },
    '0105': { L: 'Ancillary (filler) department is source of comment', P: 'Orderer (placer) is source of comment', O: 'Other system is source of comment' },
    '0119': { NW: 'New order/service', OK: 'Order/service accepted and OK', UA: 'Unable to accept order/service', CA: 'Cancel order/service request', OC: 'Order/service canceled', CR: 'Canceled as requested', DC: 'Discontinue order/service request', OD: 'Order/service discontinued', HD: 'Hold order request', OH: 'Order/service held', RL: 'Release previous hold', XO: 'Change order/service request', XX: 'Order/service changed, unsolicited', SC: 'Status changed', SN: 'Send order/service number', NA: 'Number assigned', RE: 'Observations/performed service to follow', RP: 'Order/service replace request', RU: 'Replaced unsolicited', SS: 'Send order/service status request' },
    '0123': { O: 'Order received; specimen not yet received', I: 'No results available; specimen received, procedure incomplete', S: 'No results available; procedure scheduled, but not done', A: 'Some, but not all, results available', P: 'Preliminary: a verified early result is available, final results not yet obtained', C: 'Correction to results', R: 'Results stored; not yet verified', F: 'Final results; results stored and verified', X: 'No results available; order canceled', Y: 'No order on record for this test', Z: 'No record of this patient' },
    '0125': { AD: 'Address', CE: 'Coded entry', CF: 'Coded element with formatted values', CK: 'Composite ID with check digit', CN: 'Composite ID and name', CP: 'Composite price', CWE: 'Coded with exceptions', CX: 'Extended composite ID with check digit', DR: 'Date/time range', DT: 'Date', ED: 'Encapsulated data', FT: 'Formatted text (display)', ID: 'Coded value for HL7 defined tables', MO: 'Money', NM: 'Numeric', PN: 'Person name', RP: 'Reference pointer', SN: 'Structured numeric', ST: 'String data', TM: 'Time', TN: 'Telephone number', TS: 'Time stamp (date and time)', TX: 'Text data (display)', XAD: 'Extended address', XCN: 'Extended composite name and number for persons', XON: 'Extended composite name and number for organizations', XPN: 'Extended person name', XTN: 'Extended telecommunications number' },
    '0127': { DA: 'Drug allergy', FA: 'Food allergy', MA: 'Miscellaneous allergy', MC: 'Miscellaneous contraindication', EA: 'Environmental allergy', AA: 'Animal allergy', PA: 'Plant allergy', LA: 'Pollen allergy' },
    '0128': { SV: 'Severe', MO: 'Moderate', MI: 'Mild', U: 'Unknown' },
    '0136': { Y: 'Yes', N: 'No' },
    '0155': { AL: 'Always', NE: 'Never', ER: 'Error/reject conditions only', SU: 'Successful completion only' },
    '0189': { H: 'Hispanic or Latino', N: 'Not Hispanic or Latino', U: 'Unknown', '2135-2': 'Hispanic or Latino', '2186-5': 'Not Hispanic or Latino' },
    '0206': { A: 'Add/Insert', D: 'Delete', U: 'Update', X: 'No change' },
    '0230': { A: 'Anesthesia', D: 'Diagnostic procedure', I: 'Invasive procedure not classified elsewhere (IV, catheter, etc.)', P: 'Procedure for treatment (therapeutic, including operations)' },
    '0273': { AV: 'Available for patient care', CA: 'Deleted', OB: 'Obsolete', UN: 'Unavailable for patient care' },
    '0549': {},
    '0271': { DI: 'Dictated', DO: 'Documented', IP: 'In progress', IN: 'Incomplete', PA: 'Pre-authenticated', AU: 'Authenticated', LA: 'Legally authenticated' },
    '0278': { Pending: 'Pending', Waitlist: 'Waitlist', Booked: 'Booked', Started: 'Started', Complete: 'Complete', Cancelled: 'Cancelled', Dc: 'Discontinued', Deleted: 'Deleted', Blocked: 'Blocked', Overbook: 'Overbooked', Noshow: 'No show' },
    '0091': { D: 'Deferred', I: 'Immediate' },
    '0161': { G: 'Allow generic substitutions', N: 'Substitutions are not authorized', T: 'Allow therapeutic substitutions' },
    '0166': { A: 'Additive', B: 'Base' },
    '0287': { AD: 'Add', CO: 'Correct', DE: 'Delete', LI: 'Link', UC: 'Unchanged', UN: 'Unlink', UP: 'Update' },
    '0322': { CP: 'Complete', RE: 'Refused', NA: 'Not administered', PA: 'Partially administered' },
    '0323': { A: 'Add', D: 'Delete', U: 'Update', X: 'No change' },
    '0357': { '0': 'Message accepted', '100': 'Segment sequence error', '101': 'Required field missing', '102': 'Data type error', '103': 'Table value not found', '200': 'Unsupported message type', '201': 'Unsupported event code', '202': 'Unsupported processing ID', '203': 'Unsupported version ID', '204': 'Unknown key identifier', '205': 'Duplicate key identifier', '206': 'Application record locked', '207': 'Application internal error' },
    '0395': { M: 'Modified subscription', N: 'New subscription' },
    '0443': { AD: 'Admitting', AT: 'Attending', CP: 'Consulting provider', FHCP: 'Family health care professional', PP: 'Primary care provider', RP: 'Referring provider', RT: 'Referred to provider' },
    '0516': { W: 'Warning', I: 'Information', E: 'Error' }
  };
  const TABLE_NAMES = { '0001': 'Administrative Sex', '0002': 'Marital Status', '0004': 'Patient Class', '0005': 'Race', '0007': 'Admission Type', '0008': 'Acknowledgment Code', '0038': 'Order Status', '0052': 'Diagnosis Type', '0063': 'Relationship', '0065': 'Specimen Action Code', '0074': 'Diagnostic Service Section ID', '0078': 'Abnormal Flags', '0085': 'Observation Result Status Codes Interpretation', '0103': 'Processing ID', '0104': 'Version ID', '0105': 'Source of Comment', '0119': 'Order Control Codes', '0123': 'Result Status', '0125': 'Value Type', '0127': 'Allergen Type', '0128': 'Allergy Severity', '0136': 'Yes/No Indicator', '0155': 'Accept/Application Acknowledgment Conditions', '0189': 'Ethnic Group', '0206': 'Segment Action Code', '0271': 'Document Completion Status', '0230': 'Procedure Functional Type', '0273': 'Document Availability Status', '0549': 'NDC Codes', '0278': 'Filler Status Codes', '0091': 'Query Priority', '0161': 'Allow Substitutions', '0166': 'RX Component Type', '0287': 'Problem/Goal Action Code', '0322': 'Completion Status', '0395': 'Modify Indicator', '0443': 'Provider Role', '0323': 'Action Code', '0357': 'Message Error Condition Codes', '0516': 'Error Severity' };
  // Tables whose values are commonly local; unknown values there are info, not warnings.
  const LOOSE_TABLES = { '0005': 1, '0189': 1, '0074': 1, '0063': 1, '0002': 1, '0278': 1, '0443': 1 };

  // Trigger events: [message type, event, structure, title, required segments in order of appearance, about]
  const EV = [
    ['ADT', 'A01', 'ADT_A01', 'Admit/visit notification', ['MSH', 'EVN', 'PID', 'PV1'], 'Sent when a patient is admitted as an inpatient or, in many outpatient systems, when a visit starts. Starts the encounter in every downstream system.'],
    ['ADT', 'A02', 'ADT_A02', 'Transfer a patient', ['MSH', 'EVN', 'PID', 'PV1'], 'Sent when a patient moves from one location (unit, room, bed) to another. PV1-3 holds the new location and PV1-6 the prior one.'],
    ['ADT', 'A03', 'ADT_A03', 'Discharge/end visit', ['MSH', 'EVN', 'PID', 'PV1'], 'Sent when an inpatient stay or a visit ends. PV1-45 carries the discharge date and time, PV1-36 the disposition.'],
    ['ADT', 'A04', 'ADT_A01', 'Register a patient', ['MSH', 'EVN', 'PID', 'PV1'], 'Sent when a patient is registered for an outpatient or emergency visit without being admitted. Shares the ADT_A01 structure.'],
    ['ADT', 'A05', 'ADT_A05', 'Pre-admit a patient', ['MSH', 'EVN', 'PID', 'PV1'], 'Sent when an admission is planned in advance, for example before elective surgery.'],
    ['ADT', 'A06', 'ADT_A06', 'Change an outpatient to an inpatient', ['MSH', 'EVN', 'PID', 'PV1'], 'Sent when an outpatient or emergency patient is admitted. Often carries MRG with the old visit number.'],
    ['ADT', 'A07', 'ADT_A06', 'Change an inpatient to an outpatient', ['MSH', 'EVN', 'PID', 'PV1'], 'The reverse of A06: an inpatient becomes an outpatient, for example after an observation stay.'],
    ['ADT', 'A08', 'ADT_A01', 'Update patient information', ['MSH', 'EVN', 'PID', 'PV1'], 'The most common ADT event. Sent whenever demographics or visit details change. Receivers usually overwrite with the full contents.'],
    ['ADT', 'A11', 'ADT_A09', 'Cancel admit/visit notification', ['MSH', 'EVN', 'PID', 'PV1'], 'Undoes an A01 or A04 that was sent in error.'],
    ['ADT', 'A12', 'ADT_A12', 'Cancel transfer', ['MSH', 'EVN', 'PID', 'PV1'], 'Undoes an A02. The patient goes back to the prior location.'],
    ['ADT', 'A13', 'ADT_A01', 'Cancel discharge/end visit', ['MSH', 'EVN', 'PID', 'PV1'], 'Undoes an A03. The encounter is open again.'],
    ['ADT', 'A17', 'ADT_A17', 'Swap patients', ['MSH', 'EVN', 'PID', 'PV1', 'PID', 'PV1'], 'Two patients trade beds. The message carries two PID and PV1 pairs.'],
    ['ADT', 'A28', 'ADT_A05', 'Add person information', ['MSH', 'EVN', 'PID', 'PV1'], 'Adds a person to a master patient index without an encounter. PV1 is present but usually empty.'],
    ['ADT', 'A31', 'ADT_A05', 'Update person information', ['MSH', 'EVN', 'PID', 'PV1'], 'Updates person-level demographics, not visit data. Common in master patient index feeds.'],
    ['ADT', 'A34', 'ADT_A30', 'Merge patient information - patient ID only', ['MSH', 'EVN', 'PID', 'MRG'], 'Older merge event, kept for backward compatibility. Newer systems use A40.'],
    ['ADT', 'A40', 'ADT_A39', 'Merge patient - patient identifier list', ['MSH', 'EVN', 'PID', 'MRG'], 'Two patient records turn out to be the same person. MRG-1 names the record that goes away; PID-3 names the survivor.'],
    ['ADT', 'A47', 'ADT_A30', 'Change patient identifier list', ['MSH', 'EVN', 'PID', 'MRG'], 'An identifier is corrected without merging two records.'],
    ['ORU', 'R01', 'ORU_R01', 'Unsolicited transmission of an observation message', ['MSH', 'OBR'], 'The standard results message: labs, radiology reports, vitals and more. One OBR per test or panel, one OBX per value.'],
    ['ORM', 'O01', 'ORM_O01', 'General order message', ['MSH', 'ORC'], 'The classic order message for labs, imaging and other services. Retained for backward compatibility; newer interfaces use OML or OMG.'],
    ['OML', 'O21', 'OML_O21', 'Laboratory order', ['MSH', 'ORC'], 'The modern lab order message, with specimen detail.'],
    ['ORL', 'O22', 'ORL_O22', 'General laboratory order response', ['MSH', 'MSA'], 'The lab accepts or rejects an OML^O21 order.'],
    ['SIU', 'S12', 'SIU_S12', 'Notification of new appointment booking', ['MSH', 'SCH', 'RGS'], 'A new appointment was booked. Resources needed (services, locations, people) follow in AIS, AIL and AIP.'],
    ['SIU', 'S13', 'SIU_S12', 'Notification of appointment rescheduling', ['MSH', 'SCH', 'RGS'], 'An existing appointment moved to a new time.'],
    ['SIU', 'S14', 'SIU_S12', 'Notification of appointment modification', ['MSH', 'SCH', 'RGS'], 'An appointment changed in some way other than its time.'],
    ['SIU', 'S15', 'SIU_S12', 'Notification of appointment cancellation', ['MSH', 'SCH', 'RGS'], 'An appointment was canceled. SCH-25 usually reads Cancelled.'],
    ['SIU', 'S17', 'SIU_S12', 'Notification of appointment deletion', ['MSH', 'SCH', 'RGS'], 'An appointment was removed, typically because it was booked in error.'],
    ['SIU', 'S26', 'SIU_S12', 'Notification that patient did not show up for scheduled appointment', ['MSH', 'SCH', 'RGS'], 'A no-show. Useful for no-show analytics and outreach workflows.'],
    ['MDM', 'T01', 'MDM_T01', 'Original document notification', ['MSH', 'EVN', 'PID', 'PV1', 'TXA'], 'A document exists, but its content is not in the message.'],
    ['MDM', 'T02', 'MDM_T02', 'Original document notification and content', ['MSH', 'EVN', 'PID', 'PV1', 'TXA', 'OBX'], 'A new document with its content in OBX segments: notes, discharge summaries, transcribed reports.'],
    ['MDM', 'T08', 'MDM_T02', 'Document edit notification and content', ['MSH', 'EVN', 'PID', 'PV1', 'TXA', 'OBX'], 'A document was edited; the new content travels in OBX.'],
    ['MDM', 'T11', 'MDM_T01', 'Document cancel notification', ['MSH', 'EVN', 'PID', 'PV1', 'TXA'], 'A document was canceled, usually because it was attached to the wrong patient.'],
    ['VXU', 'V04', 'VXU_V04', 'Unsolicited vaccination record update', ['MSH', 'PID'], 'Sends immunizations to a registry. Each dose is an ORC, RXA and optional RXR and OBX group.'],
    ['DFT', 'P03', 'DFT_P03', 'Post detail financial transaction', ['MSH', 'EVN', 'PID', 'FT1'], 'Posts charges to billing: one FT1 per charge, often with diagnosis and procedure codes.'],
    ['BAR', 'P01', 'BAR_P01', 'Add patient accounts', ['MSH', 'EVN', 'PID'], 'Creates a billing account for a patient.'],
    ['RDE', 'O11', 'RDE_O11', 'Pharmacy/treatment encoded order', ['MSH', 'ORC', 'RXE', 'TQ1', 'RXR'], 'A medication order from the prescriber system to pharmacy, with RXE detail.'],
    ['ACK', '', 'ACK', 'General acknowledgment', ['MSH', 'MSA'], 'The reply to almost any message. MSA-1 says accepted (AA), error (AE) or rejected (AR).']
  ];
  const EVENTS = {};
  EV.forEach(e => { EVENTS[e[0] + (e[1] ? '^' + e[1] : '')] = { type: e[0], event: e[1], structure: e[2], title: e[3], required: e[4], about: e[5] }; });

  const api = { SEGMENTS: S, DATATYPES: DT, DT_NAMES, TABLES: T, TABLE_NAMES, LOOSE_TABLES, EVENTS };
  export default api;
