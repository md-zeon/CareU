/** Shared validation for moderation decisions. Reason rules come from the spec. */

import { z } from "zod";
import {
  MODERATION_DECISIONS,
  MODERATION_FILTER_KEYS,
  MODERATION_FLOW_IDS,
  MODERATION_REASON_CODES,
  MODERATION_STATUSES,
  MODERATION_SUBJECT_KINDS,
  requiresReason,
} from "../../mock/platform-admin/moderation/index.ts";

export type ModerationValidationMessages = {
  invalidDecision: string;
  invalidReason: string;
  reasonNotAllowed: string;
  noteTooLong: string;
};

export function createModerationDecisionSchema(messages: ModerationValidationMessages) {
  return z
    .object({
      decision: z.enum(MODERATION_DECISIONS, { error: messages.invalidDecision }),
      reasonCode: z.enum(MODERATION_REASON_CODES, { error: messages.invalidReason }).optional(),
      note: z.string().trim().max(280, messages.noteTooLong).optional(),
    })
    .strict()
    .superRefine((value, context) => {
      if (requiresReason(value.decision) && !value.reasonCode) {
        context.addIssue({
          code: "custom",
          path: ["reasonCode"],
          message: messages.invalidReason,
        });
      }
      if (!requiresReason(value.decision) && value.reasonCode) {
        context.addIssue({
          code: "custom",
          path: ["reasonCode"],
          message: messages.reasonNotAllowed,
        });
      }
    });
}

export type ModerationDecisionSchema = ReturnType<typeof createModerationDecisionSchema>;

export const moderationLocaleSchema = z.enum(["en", "bn"]);

/** Persisted state is validated before merge, so corruption falls back to fixtures. */
const localizedTextSchema = z.object({
  en: z.string(),
  bn: z.string(),
});

const evidenceRefSchema = z.object({
  id: z.string(),
  label: localizedTextSchema,
});

const reviewEventSchema = z.object({
  id: z.string(),
  reviewId: z.string(),
  subjectKind: z.enum(MODERATION_SUBJECT_KINDS),
  subjectId: z.string(),
  eventType: z.enum(["created", "decision", "resubmission", "trust_action"]),
  actorPersonaId: z.string(),
  decision: z.enum(MODERATION_DECISIONS).optional(),
  reasonCode: z.enum(MODERATION_REASON_CODES).optional(),
  note: z.string().optional(),
  createdAtLabel: localizedTextSchema,
});

const recordBaseSchema = {
  id: z.string(),
  subjectId: z.string(),
  subjectKind: z.enum(MODERATION_SUBJECT_KINDS),
  subjectLabel: localizedTextSchema,
  subjectTypeLabel: localizedTextSchema,
  summary: localizedTextSchema,
  status: z.enum(MODERATION_STATUSES),
  risk: z.enum(["high", "standard"]),
  filterKey: z.enum(MODERATION_FILTER_KEYS),
  submittedAtLabel: localizedTextSchema,
  documentRefs: z.array(evidenceRefSchema),
  mediaRefs: z.array(evidenceRefSchema),
  flagCount: z.number().int().nonnegative(),
  resubmissionCount: z.number().int().nonnegative(),
  decision: z.enum(MODERATION_DECISIONS).optional(),
  reasonCode: z.enum(MODERATION_REASON_CODES).optional(),
  note: z.string().optional(),
  reviewerPersonaId: z.string().optional(),
  decidedAtLabel: localizedTextSchema.optional(),
  history: z.array(reviewEventSchema),
};

const storedRecordSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("applications"), ...recordBaseSchema }),
  z.object({ kind: z.literal("shops"), ...recordBaseSchema, listingVisibilityLabel: localizedTextSchema }),
  z.object({ kind: z.literal("listings"), ...recordBaseSchema, shopId: z.string() }),
  z.object({ kind: z.literal("trust"), ...recordBaseSchema }),
]);

export const storedModerationStateSchema = z.object({
  personaId: z.string().nullable(),
  applications: z.array(storedRecordSchema),
  shops: z.array(storedRecordSchema),
  listings: z.array(storedRecordSchema),
  trust: z.array(storedRecordSchema),
  trustActions: z.array(
    z.object({
      id: z.string(),
      subjectKind: z.enum(MODERATION_SUBJECT_KINDS),
      subjectId: z.string(),
      action: z.enum(MODERATION_DECISIONS),
      reasonCode: z.enum(MODERATION_REASON_CODES),
      note: z.string().optional(),
      reviewerPersonaId: z.string(),
      createdAtLabel: localizedTextSchema,
      evidenceRefs: z.array(evidenceRefSchema),
    }),
  ),
});

export const moderationFlowSchema = z.enum(MODERATION_FLOW_IDS);
