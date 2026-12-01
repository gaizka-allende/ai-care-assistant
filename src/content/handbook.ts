/**
 * Knowledge base for the demo assistant.
 *
 * Northbridge Community Health Centre is FICTIONAL. These documents were
 * written for this portfolio project and are administrative only (opening
 * hours, prescriptions, results, accessibility). They contain no clinical
 * advice, so the assistant never has to give medical guidance.
 */
export interface HandbookDoc {
  id: string;
  title: string;
  body: string;
}

export const HANDBOOK: HandbookDoc[] = [
  {
    id: "appointments",
    title: "Appointments and opening hours",
    body: [
      "The centre is open Monday to Friday from 8:00 to 18:30, and on Saturday from 9:00 to 12:00. The centre is closed on Sundays and public holidays.",
      "Routine appointments can be booked online through the patient portal up to four weeks in advance, or by calling reception on 0100 555 0199 after 8:00.",
      "Same-day appointments are released at 8:00 each weekday and are reserved for problems that cannot wait until a routine appointment.",
      "If you cannot attend, please cancel at least 24 hours in advance so the appointment can be offered to another patient.",
      "Appointments last 10 minutes. If you need to discuss more than one problem, ask reception for a double appointment.",
    ].join(" "),
  },
  {
    id: "prescriptions",
    title: "Repeat prescriptions",
    body: [
      "Repeat prescriptions can be requested through the patient portal, by dropping the request slip into the box at reception, or through your nominated pharmacy.",
      "The centre does not accept repeat prescription requests by telephone, to reduce the risk of errors.",
      "Please allow two full working days for your request to be processed before collecting from your pharmacy.",
      "Medication reviews are required once a year for most repeat medicines. If your review is due, the prescription will include a note asking you to book one.",
    ].join(" "),
  },
  {
    id: "results",
    title: "Test results",
    body: [
      "Most blood test results are returned to the centre within five working days. X-ray and scan reports can take up to two weeks.",
      "Results are published in the patient portal once a clinician has reviewed them.",
      "If a result needs action, the centre will contact you. You can also call reception after 14:00 to ask about your results.",
      "For confidentiality, results are only given to the patient, or to someone the patient has authorised in writing.",
    ].join(" "),
  },
  {
    id: "accessibility",
    title: "Accessibility and interpreting services",
    body: [
      "The building has step-free access, an accessible toilet on the ground floor and a hearing loop at reception.",
      "Free professional interpreters are available in more than 40 languages, including Arabic, Polish, Urdu and British Sign Language.",
      "To book an interpreter, tell reception which language you need when you book your appointment. Please allow at least 48 hours' notice for British Sign Language.",
      "Letters and leaflets can be provided in large print or easy-read format on request.",
    ].join(" "),
  },
];
