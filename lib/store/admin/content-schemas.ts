/** Shared zod validation for the browser only content prototype. */

import { z } from "zod";
import {
  ANALYTICS_PERIODS,
  CONTENT_BLOCK_KINDS,
  CONTENT_LOCALES,
  CONTENT_PAGE_KEYS,
  CONTENT_REASON_CODES,
  NOTIFICATION_CHANNELS,
  THEME_TOKEN_NAMES,
  isContentReasonAllowedForAction,
  type ContentActionId,
} from "../../mock/platform-admin/content/index.ts";
import type { ContentValidationMessages } from "./content-schemas-messages.ts";

const reasonSchema = z.enum(CONTENT_REASON_CODES);
const localizedTextSchema = z.object({ en: z.string(), bn: z.string() });
const pageKeySchema = z.enum(CONTENT_PAGE_KEYS);
const localeSchema = z.enum(CONTENT_LOCALES);
const channelSchema = z.enum(NOTIFICATION_CHANNELS);
const reasonCodeSchema = z.enum(CONTENT_REASON_CODES);

const blockSchema = z.object({
  id: z.string(),
  kind: z.enum(CONTENT_BLOCK_KINDS),
  order: z.number().int(),
  title: localizedTextSchema,
  body: localizedTextSchema,
  mediaLabel: localizedTextSchema.optional(),
  href: z.string().optional(),
});

const sectionSchema = z.object({
  id: z.string(),
  heading: localizedTextSchema,
  bodyHtml: z.string(),
});

const themeOverridesSchema = z.record(z.string(), z.string());

function withReasonRefinement<T extends z.ZodTypeAny>(
  schema: T,
  action: ContentActionId,
  messages: ContentValidationMessages,
) {
  return schema.superRefine((value, context) => {
    const candidate = value as { reasonCode?: string };
    if (candidate.reasonCode && !isContentReasonAllowedForAction(action, candidate.reasonCode as never)) {
      context.addIssue({
        code: "custom",
        path: ["reasonCode"],
        message: messages.reasonRequired,
      });
    }
  });
}

export function createContentDraftSchema(messages: ContentValidationMessages) {
  return withReasonRefinement(
    z
      .object({
        pageKey: pageKeySchema,
        locale: localeSchema,
        title: z.string().trim().min(1, messages.titleRequired),
        blocks: z.array(blockSchema).min(1, messages.blocksRequired),
        sections: z.array(sectionSchema),
        bodyHtml: z.string().trim().min(1, messages.bodyRequired),
        version: z.number().int().positive(messages.versionRequired),
        reasonCode: reasonCodeSchema,
        reason: z.string().trim().min(3, messages.reasonRequired).max(280, messages.reasonTooLong),
        stale: z.boolean().optional(),
      })
      .strict(),
    "save_content_draft",
    messages,
  );
}

export function createPreviewDraftSchema(messages: ContentValidationMessages) {
  return withReasonRefinement(
    z
      .object({
        pageKey: pageKeySchema,
        locale: localeSchema,
        version: z.number().int().positive(messages.versionRequired),
        reasonCode: reasonCodeSchema,
        reason: z.string().trim().min(3, messages.reasonRequired).max(280, messages.reasonTooLong),
        stale: z.boolean().optional(),
      })
      .strict(),
    "preview_content_draft",
    messages,
  );
}

export function createPublishDraftSchema(messages: ContentValidationMessages) {
  return withReasonRefinement(
    z
      .object({
        pageKey: pageKeySchema,
        locale: localeSchema,
        version: z.number().int().positive(messages.versionRequired),
        reasonCode: reasonCodeSchema,
        reason: z.string().trim().min(3, messages.reasonRequired).max(280, messages.reasonTooLong),
        stale: z.boolean().optional(),
      })
      .strict(),
    "publish_content_draft",
    messages,
  );
}

export function createApplyThemeSchema(messages: ContentValidationMessages) {
  return withReasonRefinement(
    z
      .object({
        presetId: z.string().trim().min(1, messages.presetRequired).optional(),
        paletteId: z.string().trim().min(1, messages.presetRequired).optional(),
        overrides: themeOverridesSchema,
        rawCss: z.string().max(4000, messages.rawCssTooLong),
        version: z.number().int().positive(messages.versionRequired),
        reasonCode: reasonCodeSchema,
        reason: z.string().trim().min(3, messages.reasonRequired).max(280, messages.reasonTooLong),
        stale: z.boolean().optional(),
      })
      .strict()
      .refine((data) => Boolean(data.presetId || data.paletteId), {
        path: ["presetId"],
        message: messages.presetRequired,
      }),
    "apply_theme",
    messages,
  );
}

export function createRestoreThemeSchema(messages: ContentValidationMessages) {
  return withReasonRefinement(
    z
      .object({
        versionId: z.string().min(1, messages.presetRequired),
        reasonCode: reasonCodeSchema,
        reason: z.string().trim().min(3, messages.reasonRequired).max(280, messages.reasonTooLong),
      })
      .strict(),
    "restore_theme",
    messages,
  );
}

export function createRestoreThemeDefaultSchema(messages: ContentValidationMessages) {
  return withReasonRefinement(
    z
      .object({
        version: z.number().int().positive(messages.versionRequired),
        reasonCode: reasonCodeSchema,
        reason: z.string().trim().min(3, messages.reasonRequired).max(280, messages.reasonTooLong),
      })
      .strict(),
    "restore_theme_default",
    messages,
  );
}

export function createSaveTemplateSchema(messages: ContentValidationMessages) {
  return withReasonRefinement(
    z
      .object({
        templateId: z.string().min(1, messages.presetRequired),
        subject: z.string().trim().min(1, messages.subjectRequired),
        body: z.string().trim().min(1, messages.templateBodyRequired),
        variables: z.array(z.string().trim().min(1, messages.variablesRequired)),
        version: z.number().int().positive(messages.versionRequired),
        reasonCode: reasonCodeSchema,
        reason: z.string().trim().min(3, messages.reasonRequired).max(280, messages.reasonTooLong),
        stale: z.boolean().optional(),
      })
      .strict(),
    "save_template",
    messages,
  );
}

export function createActivateTemplateSchema(messages: ContentValidationMessages) {
  return withReasonRefinement(
    z
      .object({
        templateId: z.string().min(1, messages.presetRequired),
        reasonCode: reasonCodeSchema,
        reason: z.string().trim().min(3, messages.reasonRequired).max(280, messages.reasonTooLong),
      })
      .strict(),
    "activate_template",
    messages,
  );
}

export function createSendNoticeSchema(messages: ContentValidationMessages) {
  return withReasonRefinement(
    z
      .object({
        templateId: z.string().min(1, messages.presetRequired),
        channel: channelSchema,
        variables: z.record(z.string(), z.string()),
        reasonCode: reasonCodeSchema,
        reason: z.string().trim().min(3, messages.reasonRequired).max(280, messages.reasonTooLong),
        outcome: z.enum(["QUEUED", "SENT", "FAILED"]).optional(),
      })
      .strict(),
    "send_test_notice",
    messages,
  );
}

export function createRetryDeliverySchema(messages: ContentValidationMessages) {
  return withReasonRefinement(
    z
      .object({
        deliveryId: z.string().min(1, messages.presetRequired),
        reasonCode: reasonCodeSchema,
        reason: z.string().trim().min(3, messages.reasonRequired).max(280, messages.reasonTooLong),
        outcome: z.enum(["QUEUED", "SENT", "FAILED"]).optional(),
      })
      .strict(),
    "retry_delivery",
    messages,
  );
}

export const contentLocaleSchema = localeSchema;

const contentPageSchema = z.object({
  pageKey: pageKeySchema,
  locale: localeSchema,
  kind: z.enum(["home", "help", "policy"]),
  slug: z.string(),
  title: z.string(),
  blocks: z.array(blockSchema),
  sections: z.array(sectionSchema),
  bodyHtml: z.string(),
  publishedAtLabel: localizedTextSchema,
  previewLabel: localizedTextSchema.optional(),
  publishedLabel: localizedTextSchema.optional(),
});

const contentDraftSchema = z.object({
  draftId: z.string(),
  pageKey: pageKeySchema,
  locale: localeSchema,
  kind: z.enum(["home", "help", "policy"]),
  title: z.string(),
  blocks: z.array(blockSchema),
  sections: z.array(sectionSchema),
  bodyHtml: z.string(),
  status: z.enum(["DRAFT", "PREVIEWED", "PUBLISHED"]),
  version: z.number().int().positive(),
  updatedAtLabel: localizedTextSchema,
  previewLabel: localizedTextSchema.optional(),
  publishedAtLabel: localizedTextSchema.optional(),
});

const themeSettingSchema = z.object({
  draftId: z.string(),
  basePresetId: z.string().nullable().optional().default(null),
  basePaletteId: z.string().nullable().optional().default(null),
  overrides: themeOverridesSchema,
  rawCss: z.string(),
  status: z.enum(["DRAFT", "APPLIED"]),
  version: z.number().int().positive(),
  appliedByPersonaId: z.string().nullable(),
  appliedAtLabel: localizedTextSchema,
});

const themeVersionSchema = z.object({
  versionId: z.string(),
  version: z.number().int().positive(),
  presetId: z.string().nullable().optional().default(null),
  paletteId: z.string().nullable().optional().default(null),
  sourceKind: z.enum(["preset", "palette", "restore_version", "restore_default", "custom"]).optional().default("preset"),
  overrides: themeOverridesSchema,
  rawCss: z.string(),
  appliedByPersonaId: z.string().nullable(),
  appliedAtLabel: localizedTextSchema,
});

const templateSchema = z.object({
  templateId: z.string(),
  key: z.string(),
  channel: channelSchema,
  locale: localeSchema,
  subject: z.string(),
  body: z.string(),
  variables: z.array(z.string()),
  status: z.enum(["DRAFT", "ACTIVE"]),
  version: z.number().int().positive(),
  updatedAtLabel: localizedTextSchema,
});

const templateVersionSchema = z.object({
  versionId: z.string(),
  templateId: z.string(),
  subject: z.string(),
  body: z.string(),
  variables: z.array(z.string()),
  status: z.enum(["DRAFT", "ACTIVE"]),
  version: z.number().int().positive(),
  updatedAtLabel: localizedTextSchema,
  actorPersonaId: z.string().nullable(),
});

const previewOverlaySchema = z.object({
  pageKey: pageKeySchema,
  locale: localeSchema,
  title: z.string(),
  bodyHtml: z.string(),
  publishedAtLabel: localizedTextSchema,
});

const deliverySchema = z.object({
  deliveryId: z.string(),
  templateId: z.string(),
  channel: channelSchema,
  recipientLabel: z.string(),
  variables: z.record(z.string(), z.string()),
  status: z.enum(["QUEUED", "SENT", "FAILED"]),
  reasonCode: reasonCodeSchema.optional(),
  reason: z.string().optional(),
  attemptedAtLabel: localizedTextSchema,
  activityId: z.string(),
  retryOf: z.string().optional(),
});

const metricSchema = z.object({
  id: z.string(),
  label: localizedTextSchema,
  value: z.string(),
  noteKey: z.string().optional(),
});

const seriesSchema = z.object({
  id: z.string(),
  label: localizedTextSchema,
  points: z.array(z.object({ label: z.string(), value: z.number() })),
});

const sourceLabelSchema = localizedTextSchema;
const pendingMarkerSchema = z.object({ id: z.string(), labelKey: z.string() });

const sellerReportSchema = z.object({
  reportId: z.string(),
  view: z.literal("seller"),
  periodKey: z.enum(ANALYTICS_PERIODS),
  metrics: z.array(metricSchema),
  series: z.array(seriesSchema),
  sourceLabels: z.array(sourceLabelSchema),
  pendingMarkers: z.array(pendingMarkerSchema),
});

const careUReportSchema = sellerReportSchema.omit({ view: true }).extend({
  view: z.literal("careu"),
  costMetrics: z.array(metricSchema),
  marginMetrics: z.array(metricSchema),
});

const activitySchema = z.object({
  id: z.string(),
  actorPersonaId: z.string(),
  action: z.enum([
    "save_content_draft",
    "preview_content_draft",
    "publish_content_draft",
    "apply_theme",
    "restore_theme",
    "restore_theme_default",
    "save_template",
    "activate_template",
    "send_test_notice",
    "retry_delivery",
  ]),
  entityType: z.enum(["content", "theme", "template", "delivery"]),
  entityId: z.string(),
  reasonCode: reasonCodeSchema,
  reason: z.string(),
  createdAtLabel: localizedTextSchema,
  previousValue: z.string(),
});

/** Corrupt persisted state falls back to seeded fixtures before merge. */
export const storedContentStateSchema = z.object({
  personaId: z.string().nullable(),
  pages: z.array(contentPageSchema),
  drafts: z.array(contentDraftSchema),
  themeSetting: themeSettingSchema,
  themeVersions: z.array(themeVersionSchema),
  templates: z.array(templateSchema),
  templateVersions: z.array(templateVersionSchema).default([]),
  previewOverlay: previewOverlaySchema.nullable().default(null),
  deliveries: z.array(deliverySchema),
  sellerReports: z.array(sellerReportSchema),
  careUReports: z.array(careUReportSchema),
  activity: z.array(activitySchema),
});

export const contentTokenNameSchema = z.enum(THEME_TOKEN_NAMES);
export const contentReasonSchema = reasonSchema;
