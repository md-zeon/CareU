/** Shared validation for the support case form and persisted drafts. */

import { z } from "zod";
import {
  SUPPORT_CATEGORY_IDS,
  SUPPORT_PRIORITIES,
  type SupportCategoryId,
  type SupportPriority,
} from "@/lib/mock/support";

export type SupportValidationMessages = {
  categoryRequired: string;
  priorityRequired: string;
  descriptionRequired: string;
  descriptionMin: string;
  descriptionMax: string;
};

export function createSupportCaseSchema(messages: SupportValidationMessages) {
  return z
    .object({
      category: z.enum(["delivery", "returns", "payment", "product", "other"], {
        error: messages.categoryRequired,
      }),
      priority: z.enum(["low", "normal", "high"], {
        error: messages.priorityRequired,
      }),
      description: z
        .string()
        .trim()
        .min(1, messages.descriptionRequired)
        .min(10, messages.descriptionMin)
        .max(1000, messages.descriptionMax),
    })
    .strict();
}

export type SupportCaseSchema = ReturnType<typeof createSupportCaseSchema>;

/** Form-facing schema: empty strings are valid inputs so selects can show a placeholder. */
export function createSupportFormSchema(messages: SupportValidationMessages) {
  return z
    .object({
      category: z
        .string()
        .refine(
          (value): value is SupportCategoryId =>
            (SUPPORT_CATEGORY_IDS as string[]).includes(value),
          messages.categoryRequired,
        )
        .transform((value) => value as SupportCategoryId),
      priority: z
        .string()
        .refine(
          (value): value is SupportPriority => (SUPPORT_PRIORITIES as string[]).includes(value),
          messages.priorityRequired,
        )
        .transform((value) => value as SupportPriority),
      description: z
        .string()
        .trim()
        .min(1, messages.descriptionRequired)
        .min(10, messages.descriptionMin)
        .max(1000, messages.descriptionMax),
    })
    .strict();
}

export type SupportFormSchema = ReturnType<typeof createSupportFormSchema>;
export type SupportFormValues = z.input<SupportFormSchema>;
export type SupportFormOutput = z.output<SupportFormSchema>;
