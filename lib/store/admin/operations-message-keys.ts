/** Fully qualified keys under the Admin translation namespace. */

export const OPS_MESSAGE_KEYS = {
  forbidden: "operations.errors.forbidden",
  invalid: "operations.errors.invalid",
  invalidLocale: "operations.errors.invalidLocale",
  notFound: "operations.errors.notFound",
  conflict: "operations.errors.conflict",
  stale: "operations.errors.stale",
  duplicateReference: "operations.errors.duplicateReference",
  invalidTransition: "operations.errors.invalidTransition",
  terminal: "operations.errors.terminal",
  sellerManaged: "operations.errors.sellerManaged",
  codRequired: "operations.errors.codRequired",
  amountMismatch: "operations.errors.amountMismatch",
} as const;

export const OPS_VALIDATION_MESSAGE_KEYS = {
  reasonRequired: "operations.errors.reasonRequired",
  reasonTooLong: "operations.errors.reasonTooLong",
  invalidReason: "operations.errors.invalidReason",
  referenceRequired: "operations.errors.referenceRequired",
  invalidReference: "operations.errors.invalidReference",
  evidenceRequired: "operations.errors.evidenceRequired",
  invalidAmount: "operations.errors.invalidAmount",
  invalidTargetStatus: "operations.errors.invalidTargetStatus",
  invalidAssignee: "operations.errors.invalidAssignee",
  invalidAssigneeKind: "operations.errors.invalidAssigneeKind",
  invalidMethod: "operations.errors.invalidMethod",
  invalidSchedule: "operations.errors.invalidSchedule",
  recipientRequired: "operations.errors.recipientRequired",
  invalidConfirmation: "operations.errors.invalidConfirmation",
  noteTooLong: "operations.errors.noteTooLong",
} as const;
