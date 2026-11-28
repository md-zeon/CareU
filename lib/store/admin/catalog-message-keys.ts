/** Fully qualified keys under the Admin translation namespace. */

export const CATALOG_MESSAGE_KEYS = {
  forbidden: "catalog.errors.forbidden",
  invalid: "catalog.errors.invalid",
  invalidLocale: "catalog.errors.invalidLocale",
  notFound: "catalog.errors.notFound",
  conflict: "catalog.errors.conflict",
  duplicateSlug: "catalog.errors.duplicateSlug",
  duplicateReference: "catalog.errors.duplicateReference",
  negativeStock: "catalog.errors.negativeStock",
  missingReason: "catalog.errors.missingReason",
  stale: "catalog.errors.stale",
  invalidAction: "catalog.errors.invalidAction",
} as const;

export const CATALOG_VALIDATION_MESSAGE_KEYS = {
  invalidName: "catalog.errors.invalidName",
  invalidSlug: "catalog.errors.invalidSlug",
  attributeRequired: "catalog.errors.attributeRequired",
  attributeKeyRequired: "catalog.errors.attributeKeyRequired",
  invalidReason: "catalog.errors.invalidReason",
  reasonRequired: "catalog.errors.reasonRequired",
  invalidAmount: "catalog.errors.invalidAmount",
  invalidReference: "catalog.errors.invalidReference",
  invalidSupplier: "catalog.errors.invalidSupplier",
  invalidDate: "catalog.errors.invalidDate",
  invalidLines: "catalog.errors.invalidLines",
  invalidQuantity: "catalog.errors.invalidQuantity",
  invalidUnitCost: "catalog.errors.invalidUnitCost",
  noteTooLong: "catalog.errors.noteTooLong",
} as const;
