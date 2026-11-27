/** Fully qualified message keys used by the seller catalogue store. */

export const SELLER_CATALOG_DRAFT_MESSAGE_KEYS = {
  forbiddenMessage: "catalog.draft.forbiddenMessage",
  invalidFormHint: "catalog.draft.invalidFormHint",
  notFoundMessage: "catalog.draft.notFoundMessage",
  submitInvalidState: "catalog.draft.submitInvalidState",
} as const;

export const SELLER_CATALOG_STOCK_MESSAGE_KEYS = {
  forbiddenMessage: "catalog.stock.forbiddenMessage",
  notFoundMessage: "catalog.stock.notFoundMessage",
  invalidDelta: "catalog.stock.invalidDelta",
  negativeResult: "catalog.stock.negativeResult",
} as const;
