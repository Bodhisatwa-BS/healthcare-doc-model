/**
 * Four fictional sample documents, one per document type. All names, IDs, payers and
 * providers are invented. Each page is laid out in PDF points (612 x 792, origin top-left)
 * and every field's bbox is computed from the text block it came from, exactly like the
 * real pipeline's value -> OCR-token alignment (ADR-0003).
 */

export type DocType = "authorization_letter" | "treatment_plan" | "eob_remit" | "session_sheet";
export type Degradation = "clean" | "mild" | "heavy";
export type BBox = [number, number, number, number];

export const DOC_TYPE_LABEL: Record<DocType, string> = {
  authorization_letter: "Authorization letter",
  treatment_plan: "Treatment plan",
  eob_remit: "EOB / remit",
  session_sheet: "Session sheet",
};

export interface Block {
  x: number;
  y: number;
  text: string;
  size?: number;
  bold?: boolean;
  hand?: boolean;
  color?: string;
  field?: string;
}

export interface ExtractedField {
  key: string;
  label: string;
  value: string;
  confidence: number;
  page: number;
  bbox: BBox | null;
  bboxSource: "aligned" | "rendered" | "none";
  ruleFailures: string[];
  note?: string;
}

export interface SampleDoc {
  id: string;
  filename: string;
  docType: DocType;
  degradation: Degradation;
  pages: number;
  blocks: Block[];
  stamp?: { text: string; x: number; y: number; rotate: number };
  fields: ExtractedField[];
  timingsMs: { reader: number; extractor: number; rules: number };
}

const PAGE_W = 612;
const PAGE_H = 792;
export const PAGE_SIZE = { w: PAGE_W, h: PAGE_H };

export function blockBox(b: Block): BBox {
  const size = b.size ?? 10;
  const w = b.text.length * size * (b.hand ? 0.5 : 0.53);
  return [b.x - 2, b.y - 2, Math.min(b.x + w + 2, PAGE_W - 8), b.y + size * 1.3 + 2];
}

type FieldSpec = Omit<ExtractedField, "bbox" | "bboxSource" | "page" | "ruleFailures"> & {
  ruleFailures?: string[];
  noBox?: boolean;
};

function build(
  base: Omit<SampleDoc, "fields">,
  specs: FieldSpec[],
): SampleDoc {
  const fields = specs.map<ExtractedField>((s) => {
    const block = s.noBox ? undefined : base.blocks.find((b) => b.field === s.key);
    return {
      key: s.key,
      label: s.label,
      value: s.value,
      confidence: s.confidence,
      note: s.note,
      page: 1,
      bbox: block ? blockBox(block) : null,
      bboxSource: block ? "aligned" : "none",
      ruleFailures: s.ruleFailures ?? [],
    };
  });
  return { ...base, fields };
}

// ------------------------------------------------------------------ authorization letter
const auth = build(
  {
    id: "doc-auth-0142",
    filename: "auth_letter_thompson_fax.pdf",
    docType: "authorization_letter",
    degradation: "mild",
    pages: 1,
    stamp: { text: "RECEIVED  DEC 02 2026", x: 390, y: 70, rotate: -8 },
    timingsMs: { reader: 900, extractor: 1300, rules: 120 },
    blocks: [
      { x: 48, y: 48, text: "PRAIRIE STATE HEALTH PLAN", size: 15, bold: true, field: "payer" },
      { x: 48, y: 70, text: "Utilization Management · 400 Meridian Ave · Indianapolis, IN", size: 8, color: "#555" },
      { x: 48, y: 112, text: "NOTICE OF AUTHORIZATION", size: 12, bold: true },
      { x: 48, y: 140, text: "Date: November 28, 2026", size: 9 },
      { x: 48, y: 166, text: "Member:", size: 9, bold: true },
      { x: 110, y: 166, text: "Mia R. Thompson", size: 9, field: "client_name" },
      { x: 300, y: 166, text: "DOB:", size: 9, bold: true },
      { x: 336, y: 166, text: "03/14/2019", size: 9, field: "dob" },
      { x: 48, y: 184, text: "Member ID:", size: 9, bold: true },
      { x: 120, y: 184, text: "PSH-448-20931", size: 9, field: "member_id" },
      { x: 300, y: 184, text: "Authorization No:", size: 9, bold: true },
      { x: 392, y: 184, text: "A-2026-118842", size: 9, field: "auth_number" },
      { x: 48, y: 202, text: "Provider:", size: 9, bold: true },
      { x: 110, y: 202, text: "Bright Path ABA – Indianapolis", size: 9 },
      { x: 300, y: 202, text: "NPI:", size: 9, bold: true },
      { x: 330, y: 202, text: "1234567890", size: 9, field: "provider_npi" },
      { x: 48, y: 236, text: "The following services have been reviewed and APPROVED:", size: 9 },
      { x: 48, y: 260, text: "Service code", size: 8, bold: true },
      { x: 190, y: 260, text: "Description", size: 8, bold: true },
      { x: 430, y: 260, text: "Approved units", size: 8, bold: true },
      { x: 48, y: 280, text: "97153", size: 9, field: "cpt_codes" },
      { x: 190, y: 280, text: "Adaptive behavior treatment by protocol", size: 9 },
      { x: 430, y: 280, text: "1,040", size: 9, field: "approved_units.97153" },
      { x: 48, y: 298, text: "97155", size: 9 },
      { x: 190, y: 298, text: "Protocol modification (BCBA)", size: 9 },
      { x: 430, y: 298, text: "156", size: 9, field: "approved_units.97155" },
      { x: 48, y: 330, text: "Authorization period:", size: 9, bold: true },
      { x: 166, y: 330, text: "10/01/2026", size: 9, field: "start_date" },
      { x: 226, y: 330, text: "through", size: 9 },
      { x: 270, y: 330, text: "03/31/2027", size: 9, field: "end_date" },
      { x: 48, y: 348, text: "Status:", size: 9, bold: true },
      { x: 92, y: 348, text: "Approved", size: 9, field: "status" },
      { x: 48, y: 384, text: "Units are 15 minutes. Services above approved units will not be reimbursed.", size: 8, color: "#444" },
      { x: 48, y: 398, text: "Questions: call Provider Services at 1-800-555-0144.", size: 8, color: "#444" },
      { x: 48, y: 700, text: "Page 1 of 1 · Fax received 12/02/2026 09:14", size: 7, color: "#777" },
    ],
  },
  [
    { key: "payer", label: "Payer", value: "Prairie State Health Plan", confidence: 0.99 },
    { key: "client_name", label: "Client name", value: "Mia R. Thompson", confidence: 0.98 },
    { key: "dob", label: "Date of birth", value: "2019-03-14", confidence: 0.97 },
    { key: "member_id", label: "Member ID", value: "PSH-448-20931", confidence: 0.93 },
    { key: "auth_number", label: "Auth number", value: "A-2026-118842", confidence: 0.98 },
    { key: "provider_npi", label: "Provider NPI", value: "1234567890", confidence: 0.58, ruleFailures: ["NPI_LUHN"], note: "Check digit fails the Luhn test, so the letter probably has a typo" },
    { key: "cpt_codes", label: "CPT codes", value: "97153, 97155", confidence: 0.95 },
    { key: "approved_units.97153", label: "Approved units · 97153", value: "1040", confidence: 0.95 },
    { key: "approved_units.97155", label: "Approved units · 97155", value: "156", confidence: 0.81, note: "Stamp overlaps the table edge" },
    { key: "start_date", label: "Start date", value: "2026-10-01", confidence: 0.97 },
    { key: "end_date", label: "End date", value: "2027-03-31", confidence: 0.97 },
    { key: "status", label: "Status", value: "approved", confidence: 0.99 },
  ],
);

// ------------------------------------------------------------------ treatment plan
const plan = build(
  {
    id: "doc-plan-0087",
    filename: "treatment_plan_ortiz_2026Q4.pdf",
    docType: "treatment_plan",
    degradation: "clean",
    pages: 1,
    timingsMs: { reader: 1000, extractor: 1600, rules: 90 },
    blocks: [
      { x: 48, y: 48, text: "Bright Path ABA", size: 15, bold: true },
      { x: 48, y: 70, text: "Individualized Treatment Plan · Reassessment", size: 9, color: "#555" },
      { x: 48, y: 108, text: "Client:", size: 9, bold: true },
      { x: 96, y: 108, text: "Leo Ortiz", size: 9, field: "client" },
      { x: 300, y: 108, text: "Diagnosis:", size: 9, bold: true },
      { x: 360, y: 108, text: "F84.0 Autism spectrum disorder", size: 9, field: "diagnosis" },
      { x: 48, y: 140, text: "GOALS", size: 10, bold: true },
      { x: 48, y: 160, text: "Domain", size: 8, bold: true },
      { x: 150, y: 160, text: "Target", size: 8, bold: true },
      { x: 430, y: 160, text: "Baseline", size: 8, bold: true },
      { x: 48, y: 178, text: "Communication", size: 9, field: "goals.1.domain" },
      { x: 150, y: 178, text: "Mands for 10 preferred items independently", size: 9, field: "goals.1.target" },
      { x: 430, y: 178, text: "3 of 10", size: 9, field: "goals.1.baseline" },
      { x: 48, y: 196, text: "Social", size: 9 },
      { x: 150, y: 196, text: "Takes turns in a 2-step game with a peer", size: 9, field: "goals.2.target" },
      { x: 430, y: 196, text: "20% of opps.", size: 9 },
      { x: 48, y: 214, text: "Daily living", size: 9 },
      { x: 150, y: 214, text: "Washes hands with 1 visual prompt", size: 9, field: "goals.3.target" },
      { x: 430, y: 214, text: "Full physical", size: 9 },
      { x: 48, y: 252, text: "RECOMMENDED WEEKLY HOURS", size: 10, bold: true },
      { x: 48, y: 272, text: "97153 Direct treatment (RBT)", size: 9 },
      { x: 300, y: 272, text: "20 hrs/week", size: 9, field: "weekly_hours.97153" },
      { x: 48, y: 290, text: "97155 Protocol modification (BCBA)", size: 9 },
      { x: 300, y: 290, text: "3 hrs/week", size: 9, field: "weekly_hours.97155" },
      { x: 48, y: 308, text: "97156 Family guidance", size: 9 },
      { x: 300, y: 308, text: "1 hr/week", size: 9, field: "weekly_hours.97156" },
      { x: 48, y: 600, text: "Supervising BCBA:", size: 9, bold: true },
      { x: 150, y: 600, text: "Dana K. Whitfield, BCBA", size: 9, field: "bcba_name" },
      { x: 48, y: 630, text: "Signature:", size: 9, bold: true },
      { x: 110, y: 622, text: "Dana Whitfield", size: 16, hand: true, color: "#1f3a8a", field: "signature_present" },
      { x: 330, y: 630, text: "Date:", size: 9, bold: true },
      { x: 364, y: 625, text: "11/14/26", size: 13, hand: true, color: "#1f3a8a", field: "signed_date" },
    ],
  },
  [
    { key: "client", label: "Client", value: "Leo Ortiz", confidence: 0.99 },
    { key: "diagnosis", label: "Diagnosis", value: "F84.0", confidence: 0.98 },
    { key: "goals.1.domain", label: "Goal 1 · domain", value: "Communication", confidence: 0.97 },
    { key: "goals.1.target", label: "Goal 1 · target", value: "Mands for 10 preferred items independently", confidence: 0.94 },
    { key: "goals.1.baseline", label: "Goal 1 · baseline", value: "3 of 10", confidence: 0.92 },
    { key: "goals.2.target", label: "Goal 2 · target", value: "Takes turns in a 2-step game with a peer", confidence: 0.93 },
    { key: "goals.3.target", label: "Goal 3 · target", value: "Washes hands with 1 visual prompt", confidence: 0.94 },
    { key: "weekly_hours.97153", label: "Weekly hours · 97153", value: "20", confidence: 0.97 },
    { key: "weekly_hours.97155", label: "Weekly hours · 97155", value: "3", confidence: 0.96 },
    { key: "weekly_hours.97156", label: "Weekly hours · 97156", value: "1", confidence: 0.95 },
    { key: "bcba_name", label: "BCBA name", value: "Dana K. Whitfield", confidence: 0.97 },
    { key: "credential", label: "Credential", value: "BCBA", confidence: 0.96, noBox: true, note: "Read from the name line" },
    { key: "signature_present", label: "Signature present", value: "yes", confidence: 0.91 },
    { key: "signed_date", label: "Signed date", value: "2026-11-14", confidence: 0.74, note: "Handwritten, 2-digit year" },
  ],
);

// ------------------------------------------------------------------ EOB / remit
const eob = build(
  {
    id: "doc-eob-0311",
    filename: "eob_cornhusker_care_heavy_scan.pdf",
    docType: "eob_remit",
    degradation: "heavy",
    pages: 1,
    stamp: { text: "PAID", x: 430, y: 410, rotate: -14 },
    timingsMs: { reader: 1300, extractor: 1500, rules: 140 },
    blocks: [
      { x: 48, y: 48, text: "CORNHUSKER CARE MEDICAID", size: 14, bold: true, field: "payer" },
      { x: 48, y: 68, text: "Explanation of Benefits · Provider Remittance", size: 9, color: "#555" },
      { x: 48, y: 104, text: "Claim #:", size: 9, bold: true },
      { x: 100, y: 104, text: "CC7-2611-004918", size: 9, field: "claim_number" },
      { x: 300, y: 104, text: "Patient:", size: 9, bold: true },
      { x: 350, y: 104, text: "Ava Lindqvist", size: 9 },
      { x: 48, y: 140, text: "DOS", size: 8, bold: true },
      { x: 120, y: 140, text: "CPT", size: 8, bold: true },
      { x: 170, y: 140, text: "Units", size: 8, bold: true },
      { x: 220, y: 140, text: "Billed", size: 8, bold: true },
      { x: 290, y: 140, text: "Allowed", size: 8, bold: true },
      { x: 360, y: 140, text: "Paid", size: 8, bold: true },
      { x: 420, y: 140, text: "Adj.", size: 8, bold: true },
      { x: 48, y: 160, text: "11/03/2026", size: 9, field: "date_of_service" },
      { x: 120, y: 160, text: "97153", size: 9, field: "cpt" },
      { x: 170, y: 160, text: "32", size: 9, field: "units" },
      { x: 220, y: 160, text: "$640.00", size: 9, field: "billed" },
      { x: 290, y: 160, text: "$544.00", size: 9, field: "allowed" },
      { x: 360, y: 160, text: "$489.60", size: 9, field: "paid" },
      { x: 420, y: 160, text: "CO-45  PR-2", size: 9, field: "adjustments" },
      { x: 48, y: 200, text: "Patient responsibility:", size: 9, bold: true },
      { x: 172, y: 200, text: "$54.40", size: 9, field: "patient_responsibility" },
      { x: 48, y: 230, text: "CO-45: Charge exceeds fee schedule. PR-2: Coinsurance amount.", size: 8, color: "#444" },
      { x: 48, y: 700, text: "Remit trace 8841-22-0193 · Page 1 of 1", size: 7, color: "#777" },
    ],
  },
  [
    { key: "payer", label: "Payer", value: "Cornhusker Care Medicaid", confidence: 0.96 },
    { key: "claim_number", label: "Claim number", value: "CC7-2611-004918", confidence: 0.62, note: "Fax noise over two characters" },
    { key: "date_of_service", label: "Date of service", value: "2026-11-03", confidence: 0.95 },
    { key: "cpt", label: "CPT", value: "97153", confidence: 0.97 },
    { key: "units", label: "Units", value: "32", confidence: 0.93 },
    { key: "billed", label: "Billed", value: "640.00", confidence: 0.96 },
    { key: "allowed", label: "Allowed", value: "544.00", confidence: 0.94 },
    { key: "paid", label: "Paid", value: "489.60", confidence: 0.92 },
    { key: "adjustments", label: "Adjustment codes", value: "CO-45, PR-2", confidence: 0.88 },
    { key: "patient_responsibility", label: "Patient responsibility", value: "54.40", confidence: 0.9 },
  ],
);

// ------------------------------------------------------------------ session sheet
const session = build(
  {
    id: "doc-sess-1207",
    filename: "session_sheet_nguyen_1120.pdf",
    docType: "session_sheet",
    degradation: "mild",
    pages: 1,
    timingsMs: { reader: 800, extractor: 1100, rules: 80 },
    blocks: [
      { x: 48, y: 48, text: "Bright Path ABA · Session Data Sheet", size: 13, bold: true },
      { x: 48, y: 92, text: "Date:", size: 9, bold: true },
      { x: 84, y: 88, text: "11/20/2026", size: 13, hand: true, color: "#1f2937", field: "date" },
      { x: 250, y: 92, text: "Start:", size: 9, bold: true },
      { x: 286, y: 88, text: "3:00 pm", size: 13, hand: true, color: "#1f2937", field: "start" },
      { x: 380, y: 92, text: "End:", size: 9, bold: true },
      { x: 410, y: 88, text: "5:00 pm", size: 13, hand: true, color: "#1f2937", field: "end" },
      { x: 48, y: 122, text: "Client:", size: 9, bold: true },
      { x: 92, y: 122, text: "Noah Nguyen", size: 9, field: "client" },
      { x: 250, y: 122, text: "Technician:", size: 9, bold: true },
      { x: 316, y: 122, text: "J. Ramirez, RBT", size: 9, field: "technician" },
      { x: 48, y: 140, text: "Service:", size: 9, bold: true },
      { x: 100, y: 140, text: "97153", size: 9, field: "cpt" },
      { x: 48, y: 176, text: "Target", size: 8, bold: true },
      { x: 330, y: 176, text: "Correct / trials", size: 8, bold: true },
      { x: 48, y: 194, text: "Mand – preferred items", size: 9, field: "targets.1.name" },
      { x: 330, y: 190, text: "8 / 10", size: 12, hand: true, color: "#1f2937", field: "targets.1.trials" },
      { x: 48, y: 212, text: "Tact – animals", size: 9, field: "targets.2.name" },
      { x: 330, y: 208, text: "6 / 10", size: 12, hand: true, color: "#1f2937", field: "targets.2.trials" },
      { x: 48, y: 230, text: "Follow 1-step instructions", size: 9, field: "targets.3.name" },
      { x: 330, y: 226, text: "9 / 10", size: 12, hand: true, color: "#1f2937", field: "targets.3.trials" },
      { x: 48, y: 300, text: "Technician signature:", size: 9, bold: true },
      { x: 170, y: 292, text: "J. Ramirez", size: 15, hand: true, color: "#1f3a8a", field: "signature_present" },
    ],
  },
  [
    { key: "date", label: "Date", value: "2026-11-20", confidence: 0.92 },
    { key: "start", label: "Start", value: "15:00", confidence: 0.89 },
    { key: "end", label: "End", value: "17:00", confidence: 0.78, note: "Handwritten '5' could be '3'" },
    { key: "client", label: "Client", value: "Noah Nguyen", confidence: 0.98 },
    { key: "technician", label: "Technician", value: "J. Ramirez, RBT", confidence: 0.96 },
    { key: "cpt", label: "CPT", value: "97153", confidence: 0.98 },
    { key: "targets.1.name", label: "Target 1", value: "Mand – preferred items", confidence: 0.95 },
    { key: "targets.1.trials", label: "Target 1 · trials", value: "8/10", confidence: 0.88 },
    { key: "targets.2.name", label: "Target 2", value: "Tact – animals", confidence: 0.95 },
    { key: "targets.2.trials", label: "Target 2 · trials", value: "6/10", confidence: 0.86 },
    { key: "targets.3.name", label: "Target 3", value: "Follow 1-step instructions", confidence: 0.94 },
    { key: "targets.3.trials", label: "Target 3 · trials", value: "9/10", confidence: 0.9 },
    { key: "signature_present", label: "Signature present", value: "yes", confidence: 0.93 },
  ],
);

export const SAMPLE_DOCS: SampleDoc[] = [auth, plan, eob, session];

export function docById(id: string): SampleDoc {
  return SAMPLE_DOCS.find((d) => d.id === id) ?? SAMPLE_DOCS[0];
}

/** The API-shaped JSON the real POST /v1/extract will return (docs/API.md). */
export function toApiResponse(doc: SampleDoc, fields: ExtractedField[] = doc.fields) {
  return {
    doc_id: doc.id,
    doc_type: doc.docType,
    model_version: "extraction@v3",
    schema_version: "1",
    fields: Object.fromEntries(
      fields.map((f) => [
        f.key,
        {
          value: f.value,
          confidence: Number(f.confidence.toFixed(2)),
          page: f.page,
          bbox: f.bbox?.map((n) => Math.round(n)) ?? null,
          bbox_source: f.bboxSource,
          rule_failures: f.ruleFailures,
        },
      ]),
    ),
  };
}
