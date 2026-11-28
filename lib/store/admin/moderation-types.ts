/** State and actions for the browser only seller moderation prototype. */

import type {
  ModerationDecision,
  ModerationFlowId,
  ModerationRecord,
  ModerationReasonCode,
  MockListingReview,
  MockSellerApplicationReview,
  MockShopReview,
  MockTrustAction,
  MockTrustReview,
} from "../../mock/platform-admin/moderation/index.ts";

export const MODERATION_STORAGE_KEY = "careu.prototype.admin-moderation-v1";
export const MODERATION_STORAGE_VERSION = 1;

export type ModerationLocale = "en" | "bn";

export type ModerationStoredState = {
  personaId: string | null;
  applications: MockSellerApplicationReview[];
  shops: MockShopReview[];
  listings: MockListingReview[];
  trust: MockTrustReview[];
  trustActions: MockTrustAction[];
};

export type ModerationDecisionInput = {
  flow: ModerationFlowId;
  id: string;
  decision: ModerationDecision;
  reasonCode?: ModerationReasonCode;
  note?: string;
  locale: ModerationLocale;
};

export type ModerationResubmitInput = {
  flow: ModerationFlowId;
  id: string;
  locale: ModerationLocale;
};

export type ModerationErrorCode =
  | "invalid"
  | "forbidden"
  | "not_found"
  | "conflict";

export type ModerationError = {
  code: ModerationErrorCode;
  messageKey: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export type ModerationFailure = { ok: false; error: ModerationError };
export type ModerationResult<T> = { ok: true; data: T } | ModerationFailure;

export type ModerationActions = {
  resetForPersona: (personaId: string) => void;
  decide: (
    input: ModerationDecisionInput,
    activePersonaId: string,
  ) => ModerationResult<ModerationRecord>;
  resubmit: (
    input: ModerationResubmitInput,
    activePersonaId: string,
  ) => ModerationResult<ModerationRecord>;
  clear: () => void;
};

export type ModerationStore = ModerationStoredState & ModerationActions;
