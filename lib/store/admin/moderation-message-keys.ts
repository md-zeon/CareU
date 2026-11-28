/** Fully qualified keys under the Admin translation namespace. */

export const MODERATION_MESSAGE_KEYS = {
  forbidden: "moderation.errors.forbidden",
  invalid: "moderation.errors.invalid",
  invalidDecision: "moderation.errors.invalidDecision",
  invalidReason: "moderation.errors.invalidReason",
  reasonNotAllowed: "moderation.errors.reasonNotAllowed",
  noteTooLong: "moderation.errors.noteTooLong",
  notFound: "moderation.errors.notFound",
  conflict: "moderation.errors.conflict",
  resubmitConflict: "moderation.errors.resubmitConflict",
  invalidLocale: "moderation.errors.invalidLocale",
} as const;

export const MODERATION_VALIDATION_MESSAGE_KEYS = {
  invalidDecision: MODERATION_MESSAGE_KEYS.invalidDecision,
  invalidReason: MODERATION_MESSAGE_KEYS.invalidReason,
  reasonNotAllowed: MODERATION_MESSAGE_KEYS.reasonNotAllowed,
  noteTooLong: MODERATION_MESSAGE_KEYS.noteTooLong,
} as const;
