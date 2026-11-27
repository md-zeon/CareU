import type { LocalizedText } from "../types";

export type MockShop = {
  id: string;
  slug: string;
  name: LocalizedText;
  type: "careu" | "third_party";
  status: "active" | "paused" | "suspended" | "pending";
  logo?: string;
  rating?: number;
};

export type MockSellerApplicationStatus =
  | "draft"
  | "submitted"
  | "approved"
  | "rejected"
  | "needs_changes";

/** Representative applicant fields. Empty fields are simply absent in a fixture. */
export type MockSellerProfileFields = {
  fullName?: string;
  phone?: string;
  email?: string;
  businessName?: string;
  tradeLicense?: string;
  address?: string;
  taxId?: string;
};

export type MockSellerSubmissionEvent = {
  status: MockSellerApplicationStatus;
  at: string;
  note?: LocalizedText;
};

export type MockSellerApplication = {
  id: string;
  applicantPersonaId: string;
  type: "individual" | "business";
  status: MockSellerApplicationStatus;
  submittedAt?: string;
  documentRefs: string[];
  reviewNotes?: LocalizedText;
  profileFields: MockSellerProfileFields;
  rejectionReason?: LocalizedText;
  submissionHistory: MockSellerSubmissionEvent[];
};

export type MockSellerStaff = {
  id: string;
  shopId: string;
  personaId: string;
  roleLabel: LocalizedText;
  status: "active" | "invited" | "removed";
};
