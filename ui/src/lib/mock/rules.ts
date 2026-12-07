import type { DocType, SampleDoc } from "./documents";

/** Validation rules from docs/SCHEMAS.md. Results here are mocked per sample document. */
export interface RuleResult {
  code: string;
  description: string;
  passed: boolean;
  detail: string;
}

const RULES: Record<DocType, Array<Omit<RuleResult, "passed" | "detail">>> = {
  authorization_letter: [
    { code: "DATE_PARSE", description: "All dates parse" },
    { code: "DATE_ORDER", description: "End date is after start date" },
    { code: "CPT_ALLOWED", description: "CPT codes are in the allowed list" },
    { code: "UNITS_POSITIVE", description: "Units are positive integers" },
    { code: "NPI_LUHN", description: "Provider NPI passes the Luhn check" },
  ],
  treatment_plan: [
    { code: "DATE_PARSE", description: "All dates parse" },
    { code: "CPT_ALLOWED", description: "CPT codes are in the allowed list" },
  ],
  eob_remit: [
    { code: "DATE_PARSE", description: "All dates parse" },
    { code: "CPT_ALLOWED", description: "CPT codes are in the allowed list" },
    { code: "UNITS_POSITIVE", description: "Units are positive integers" },
    { code: "MONEY_ORDER", description: "Paid ≤ allowed ≤ billed" },
    { code: "CARC_VALID", description: "Adjustment codes are valid CARC codes" },
  ],
  session_sheet: [
    { code: "DATE_PARSE", description: "All dates parse" },
    { code: "CPT_ALLOWED", description: "CPT codes are in the allowed list" },
  ],
};

const DETAIL: Record<string, string> = {
  DATE_PARSE: "Every date normalised to YYYY-MM-DD",
  DATE_ORDER: "2026-10-01 → 2027-03-31",
  CPT_ALLOWED: "All codes in {97151, 97153, 97155, 97156, 92507, 97530}",
  UNITS_POSITIVE: "All units are whole numbers above 0",
  MONEY_ORDER: "$489.60 ≤ $544.00 ≤ $640.00",
  CARC_VALID: "CO-45 and PR-2 are valid",
  NPI_LUHN: "1234567890 fails the check digit (expected …893). Confidence lowered and sent to review.",
};

export function rulesFor(doc: SampleDoc): RuleResult[] {
  const failed = new Set(doc.fields.flatMap((f) => f.ruleFailures));
  return RULES[doc.docType].map((r) => ({
    ...r,
    passed: !failed.has(r.code),
    detail: failed.has(r.code) ? DETAIL[r.code] : r.code === "NPI_LUHN" ? "Check digit valid" : DETAIL[r.code],
  }));
}
