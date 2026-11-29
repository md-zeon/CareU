/** Fully qualified keys under the Admin translation namespace. */

export const CONTENT_MESSAGE_KEYS = {
  invalid: "content.errors.invalid",
  forbidden: "content.errors.forbidden",
  notFound: "content.errors.notFound",
  conflict: "content.errors.conflict",
  stale: "content.errors.stale",
  storageError: "content.errors.storageError",
  invalidLocale: "content.errors.invalidLocale",
  invalidPage: "content.errors.invalidPage",
  missingLocales: "content.errors.missingLocales",
  missingReason: "content.errors.missingReason",
  invalidCss: "content.errors.invalidCss",
  invalidToken: "content.errors.invalidToken",
  missingVariables: "content.errors.missingVariables",
  duplicateSuccess: "content.errors.duplicateSuccess",
  notFailed: "content.errors.notFailed",
  notActive: "content.errors.notActive",
} as const;

export const CONTENT_VALIDATION_MESSAGE_KEYS = {
  titleRequired: "content.validation.titleRequired",
  blocksRequired: "content.validation.blocksRequired",
  bodyRequired: "content.validation.bodyRequired",
  reasonRequired: "content.validation.reasonRequired",
  reasonTooLong: "content.validation.reasonTooLong",
  versionRequired: "content.validation.versionRequired",
  subjectRequired: "content.validation.subjectRequired",
  templateBodyRequired: "content.validation.templateBodyRequired",
  variablesRequired: "content.validation.variablesRequired",
  presetRequired: "content.validation.presetRequired",
  rawCssTooLong: "content.validation.rawCssTooLong",
} as const;
