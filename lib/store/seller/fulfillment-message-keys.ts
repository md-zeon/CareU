/** Error message keys for the seller fulfillment store, shared with UI catalogs. */

export const SELLER_FULFILLMENT_MESSAGE_KEYS = {
  forbidden: "fulfillment.forbiddenMessage",
  notFound: "fulfillment.notFoundMessage",
  invalidStep: "fulfillment.invalidStepMessage",
  terminalStep: "fulfillment.terminalStepMessage",
  recipientRequired: "validation.fulfillmentRecipientRequired",
  confirmationRequired: "validation.fulfillmentConfirmationRequired",
  invalidAssignee: "fulfillment.invalidAssigneeMessage",
  notCareUManaged: "fulfillment.notCareUManagedMessage",
} as const;
