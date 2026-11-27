import { l, withScenario, type LocalizedText, type ScenarioOptions, type ScenarioResult } from "../types";

export const MOCK_APPLICANT_TYPES = ["individual", "business"] as const;
export type MockApplicantType = (typeof MOCK_APPLICANT_TYPES)[number];

export const MOCK_DOCUMENT_KINDS = [
  "national_id",
  "verified_phone",
  "selfie",
  "trade_license",
  "address_proof",
  "authorized_person_id",
] as const;
export type MockDocumentKind = (typeof MOCK_DOCUMENT_KINDS)[number];

export type MockDocumentChecklistItem = {
  id: string;
  applicationId: string;
  label: LocalizedText;
  kind: MockDocumentKind;
  status: "missing" | "provided" | "in_review";
  private: true;
};

type ChecklistDefinition = {
  id: string;
  label: LocalizedText;
  kind: MockDocumentKind;
  status: MockDocumentChecklistItem["status"];
};

/** Provisional starter list from the project rules, not a confirmed final policy. */
const individualDocuments: ChecklistDefinition[] = [
  { id: "doc-national-id", label: l("National ID copy", "জাতীয় পরিচয়পত্রের কপি"), kind: "national_id", status: "provided" },
  { id: "doc-verified-phone", label: l("Verified phone number", "যাচাইকৃত ফোন নম্বর"), kind: "verified_phone", status: "provided" },
  { id: "doc-selfie", label: l("Selfie or profile photo", "সেলফি বা প্রোফাইল ছবি"), kind: "selfie", status: "missing" },
];

const businessDocuments: ChecklistDefinition[] = [
  { id: "doc-trade-license", label: l("Trade license", "ব্যবসায়িক লাইসেন্স"), kind: "trade_license", status: "in_review" },
  { id: "doc-address-proof", label: l("Business address proof", "ব্যবসায়িক ঠিকানার প্রমাণ"), kind: "address_proof", status: "missing" },
  { id: "doc-authorized-nid", label: l("Authorized person's national ID", "কর্তৃত্বপ্রাপ্ত ব্যক্তির জাতীয় পরিচয়পত্র"), kind: "authorized_person_id", status: "provided" },
];

const applicationIds: Record<MockApplicantType, string> = {
  individual: "app-2",
  business: "app-1",
};

export function resolveApplicantType(value: string | null | undefined): MockApplicantType {
  return value === "business" ? "business" : "individual";
}

export function getMockDocumentChecklist(
  type: MockApplicantType | string | null | undefined,
  options?: ScenarioOptions,
): ScenarioResult<MockDocumentChecklistItem[]> {
  const applicantType = resolveApplicantType(type);
  const definitions = applicantType === "business" ? businessDocuments : individualDocuments;
  const checklist: MockDocumentChecklistItem[] = definitions.map((definition) => ({
    id: definition.id,
    applicationId: applicationIds[applicantType],
    label: definition.label,
    kind: definition.kind,
    status: definition.status,
    private: true,
  }));
  return withScenario(checklist, { ...options, emptyData: [] });
}
