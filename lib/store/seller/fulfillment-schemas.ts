/** Validation for the browser only proof of delivery draft. */

import { z } from "zod";

export type SellerFulfillmentValidationMessages = {
  recipientRequired: string;
  confirmationRequired: string;
};

export function createProofDraftSchema(messages: SellerFulfillmentValidationMessages) {
  return z
    .object({
      recipientName: z.string().trim().min(2, messages.recipientRequired).max(80, messages.recipientRequired),
      confirmed: z.boolean().refine((value) => value, messages.confirmationRequired),
      photoPlaceholder: z.boolean(),
      signaturePlaceholder: z.boolean(),
      updatedAt: z.string(),
    })
    .strict();
}

export type ProofDraftSchema = ReturnType<typeof createProofDraftSchema>;
