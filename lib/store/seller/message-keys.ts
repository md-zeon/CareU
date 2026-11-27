/** Fully qualified message keys used by the seller browser store. */

export const SELLER_APPLICATION_MESSAGE_KEYS = {
  forbiddenMessage: "application.forbiddenMessage",
  invalidFormHint: "application.invalidFormHint",
} as const;

export const SELLER_SETUP_MESSAGE_KEYS = {
  forbiddenMessage: "setup.forbiddenMessage",
  invalidFormHint: "setup.invalidFormHint",
  shopExistsMessage: "setup.shopExistsMessage",
  shopTypeMismatch: "setup.shopTypeMismatch",
} as const;
