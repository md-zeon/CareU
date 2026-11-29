/** Fully qualified keys under the Admin translation namespace. */

export const RETURNS_SUPPORT_MESSAGE_KEYS = {
  forbidden: "Admin.returnsSupport.errors.forbidden",
  invalid: "Admin.returnsSupport.errors.invalid",
  invalidLocale: "Admin.returnsSupport.errors.invalidLocale",
  notFound: "Admin.returnsSupport.errors.notFound",
  conflict: "Admin.returnsSupport.errors.conflict",
  stale: "Admin.returnsSupport.errors.stale",
  invalidTransition: "Admin.returnsSupport.errors.invalidTransition",
  terminal: "Admin.returnsSupport.errors.terminal",
  duplicateReference: "Admin.returnsSupport.errors.duplicateReference",
} as const;

export const RETURNS_SUPPORT_VALIDATION_MESSAGE_KEYS = {
  reasonRequired: "Admin.returnsSupport.errors.reasonRequired",
  reasonTooLong: "Admin.returnsSupport.errors.reasonTooLong",
  invalidReason: "Admin.returnsSupport.errors.invalidReason",
  invalidStatus: "Admin.returnsSupport.errors.invalidStatus",
  transactionRequired: "Admin.returnsSupport.errors.transactionRequired",
  failureReasonRequired: "Admin.returnsSupport.errors.failureReasonRequired",
  resolutionRequired: "Admin.returnsSupport.errors.resolutionRequired",
  eligibilityImpactRequired: "Admin.returnsSupport.errors.eligibilityImpactRequired",
  invalidMoney: "Admin.returnsSupport.errors.invalidMoney",
  invalidMethod: "Admin.returnsSupport.errors.invalidMethod",
  destinationRequired: "Admin.returnsSupport.errors.destinationRequired",
  invalidVisibility: "Admin.returnsSupport.errors.invalidVisibility",
  messageRequired: "Admin.returnsSupport.errors.messageRequired",
  noteTooLong: "Admin.returnsSupport.errors.noteTooLong",
} as const;
