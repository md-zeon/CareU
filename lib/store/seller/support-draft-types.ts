/** Browser only drafts for seller support and dispute entry. */

import type { SupportCategoryId } from "../../mock/support/types";
import type { SellerMoneyErrorCode } from "./money-types";

export type SellerSupportCaseType = SupportCategoryId | "dispute";

export const SELLER_SUPPORT_ATTACHMENT_KEYS = [
  "order_snapshot",
  "delivery_note",
  "previous_messages",
] as const;
export type SellerSupportAttachmentKey = (typeof SELLER_SUPPORT_ATTACHMENT_KEYS)[number];

export const SELLER_SUPPORT_CASE_TYPES: readonly SellerSupportCaseType[] = [
  "delivery",
  "returns",
  "payment",
  "product",
  "other",
  "dispute",
];

export type SellerSupportDraft = {
  caseType: SellerSupportCaseType;
  description: string;
  attachmentPlaceholderKeys: SellerSupportAttachmentKey[];
  updatedAt: string;
};

export type SellerSupportStoredState = {
  personaId: string | null;
  shopId: string | null;
  caseDraft: SellerSupportDraft | null;
  replyDrafts: Record<string, string>;
};

export type SellerSupportResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: SellerMoneyErrorCode; messageKey: string } };

export type SellerSupportActions = {
  resetForPersona: (personaId: string) => void;
  saveCaseDraft: (personaId: string, draft: SellerSupportDraft) => SellerSupportResult<SellerSupportDraft>;
  saveReplyDraft: (personaId: string, caseId: string, reply: string) => SellerSupportResult<string>;
  clearSupportDrafts: () => void;
};

/** No case is submitted and no attachment is uploaded from this store. */
export type SellerSupportStore = SellerSupportStoredState & SellerSupportActions;

export const SELLER_SUPPORT_MESSAGE_KEYS = {
  forbidden: "sellerSupport.forbiddenMessage",
  invalidDraft: "sellerSupport.invalidDraftMessage",
  notFound: "sellerSupport.notFoundMessage",
} as const;

export const SELLER_SUPPORT_DESCRIPTION_MAX_LENGTH = 1000;
export const SELLER_SUPPORT_REPLY_MAX_LENGTH = 600;
