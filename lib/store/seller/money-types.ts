/** Browser only draft state for the seller money review prototype. */

export type SellerMoneyErrorCode = "forbidden" | "invalid" | "not_found";

export type SellerMoneyError = {
  code: SellerMoneyErrorCode;
  messageKey: string;
};

export type SellerMoneyResult<T> = { ok: true; data: T } | { ok: false; error: SellerMoneyError };

export type SellerMoneyFailure = { ok: false; error: SellerMoneyError };

export type SellerMoneyStoredState = {
  personaId: string | null;
  shopId: string | null;
  selectedPeriod: string | null;
  notes: Record<string, string>;
};

export type SellerMoneyActions = {
  resetForPersona: (personaId: string) => void;
  selectPeriod: (personaId: string, periodId: string | null) => SellerMoneyResult<string | null>;
  saveNote: (personaId: string, entityId: string, note: string) => SellerMoneyResult<string>;
  clearMoney: () => void;
};

/** Notes are review annotations only. They never change a payout or settlement. */
export type SellerMoneyStore = SellerMoneyStoredState & SellerMoneyActions;

export const SELLER_MONEY_MESSAGE_KEYS = {
  forbidden: "earnings.forbiddenMessage",
  invalidPeriod: "earnings.invalidPeriod",
  invalidNote: "earnings.invalidNote",
  notFound: "earnings.notFoundMessage",
} as const;

export const SELLER_MONEY_NOTE_MAX_LENGTH = 500;
