/** Browser only contracts for the admin content, theme, notice and report prototype. */

import type { LocalizedText } from "../../../mock/types.ts";

export const CONTENT_AREAS = ["hub", "site", "theme", "notifications", "analytics", "navigation"] as const;
export type ContentAreaId = (typeof CONTENT_AREAS)[number];

export const CONTENT_ACTIONS = [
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
] as const;
export type ContentActionId = (typeof CONTENT_ACTIONS)[number];

export const CONTENT_REASON_CODES = [
  "content_update",
  "locale_complete",
  "policy_review",
  "theme_review",
  "theme_restore",
  "template_update",
  "template_activation",
  "notice_rehearsal",
  "delivery_retry",
  "other",
] as const;
export type ContentReasonCode = (typeof CONTENT_REASON_CODES)[number];

export const CONTENT_SCENARIOS = [
  "default",
  "empty",
  "loading",
  "error",
  "success",
  "validation",
  "stale",
  "not_found",
  "no_access",
] as const;
export type ContentScenario = (typeof CONTENT_SCENARIOS)[number];

export const CONTENT_LOCALES = ["en", "bn"] as const;
export type ContentLocale = (typeof CONTENT_LOCALES)[number];

export const CONTENT_PAGE_KINDS = ["home", "help", "policy"] as const;
export type ContentPageKind = (typeof CONTENT_PAGE_KINDS)[number];

export const CONTENT_PAGE_KEYS = [
  "home",
  "help",
  "returns",
  "delivery",
  "cash-on-delivery",
  "privacy",
  "terms",
  "consent",
] as const;
export type ContentPageKey = (typeof CONTENT_PAGE_KEYS)[number];

export const CONTENT_BLOCK_KINDS = [
  "hero",
  "trust",
  "featured_categories",
  "campaigns",
  "featured_products",
  "featured_brands",
  "editorial",
  "closing_links",
] as const;
export type ContentBlockKind = (typeof CONTENT_BLOCK_KINDS)[number];

export type ContentBlock = {
  id: string;
  kind: ContentBlockKind;
  order: number;
  title: LocalizedText;
  body: LocalizedText;
  mediaLabel?: LocalizedText;
  href?: string;
};

export type PolicySection = {
  id: string;
  heading: LocalizedText;
  /** Sanitized HTML only. Produced by the editor and cleaned again before render. */
  bodyHtml: string;
};

export type ContentDraftStatus = "DRAFT" | "PREVIEWED" | "PUBLISHED";

export type ContentDraft = {
  draftId: string;
  pageKey: ContentPageKey;
  locale: ContentLocale;
  kind: ContentPageKind;
  title: string;
  blocks: ContentBlock[];
  sections: PolicySection[];
  bodyHtml: string;
  status: ContentDraftStatus;
  version: number;
  updatedAtLabel: LocalizedText;
  previewLabel?: LocalizedText;
  publishedAtLabel?: LocalizedText;
};

export type ContentPage = {
  pageKey: ContentPageKey;
  locale: ContentLocale;
  kind: ContentPageKind;
  slug: string;
  title: string;
  blocks: ContentBlock[];
  sections: PolicySection[];
  bodyHtml: string;
  publishedAtLabel: LocalizedText;
  publishedLabel?: LocalizedText;
};

export const THEME_TOKEN_NAMES = [
  "--background",
  "--foreground",
  "--card",
  "--card-foreground",
  "--popover",
  "--popover-foreground",
  "--primary",
  "--primary-foreground",
  "--secondary",
  "--secondary-foreground",
  "--accent",
  "--accent-foreground",
  "--muted",
  "--muted-foreground",
  "--border",
  "--input",
  "--ring",
  "--sidebar",
  "--sidebar-foreground",
  "--sidebar-primary",
  "--sidebar-primary-foreground",
  "--sidebar-accent",
  "--sidebar-accent-foreground",
  "--sidebar-border",
  "--sidebar-ring",
  "--radius",
] as const;
export type ThemeTokenName = (typeof THEME_TOKEN_NAMES)[number];

export type ThemeTokenOverrides = Partial<Record<ThemeTokenName, string>>;

export type ThemePreset = {
  presetId: string;
  label: LocalizedText;
  description: LocalizedText;
  tokens: ThemeTokenOverrides;
  rawCss: string;
  sortOrder: number;
};

export type ThemePalette = {
  paletteId: string;
  label: LocalizedText;
  description: LocalizedText;
  tokens: ThemeTokenOverrides;
  sortOrder: number;
  isDefault?: boolean;
};

export type ThemeSettingStatus = "DRAFT" | "APPLIED";
export type ThemeVersionSourceKind = "preset" | "palette" | "restore_version" | "restore_default" | "custom";

export type ThemeSetting = {
  draftId: string;
  basePresetId: string | null;
  basePaletteId: string | null;
  overrides: ThemeTokenOverrides;
  rawCss: string;
  status: ThemeSettingStatus;
  version: number;
  appliedByPersonaId: string | null;
  appliedAtLabel: LocalizedText;
};

export type ThemeVersion = {
  versionId: string;
  version: number;
  presetId: string | null;
  paletteId: string | null;
  sourceKind: ThemeVersionSourceKind;
  overrides: ThemeTokenOverrides;
  rawCss: string;
  appliedByPersonaId: string | null;
  appliedAtLabel: LocalizedText;
};

export const NOTIFICATION_CHANNELS = ["email", "in_app"] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export type NotificationTemplateStatus = "DRAFT" | "ACTIVE";

export type NotificationTemplate = {
  templateId: string;
  key: string;
  channel: NotificationChannel;
  locale: ContentLocale;
  subject: string;
  body: string;
  variables: string[];
  status: NotificationTemplateStatus;
  version: number;
  updatedAtLabel: LocalizedText;
};

/** Immutable snapshot kept in the browser when a template is edited or activated. */
export type TemplateVersion = {
  versionId: string;
  templateId: string;
  subject: string;
  body: string;
  variables: string[];
  status: NotificationTemplateStatus;
  version: number;
  updatedAtLabel: LocalizedText;
  actorPersonaId: string | null;
};

/** Local published copy shown over an existing public fixture, never written to a backend. */
export type ContentPreviewOverlay = {
  pageKey: ContentPageKey;
  locale: ContentLocale;
  title: string;
  bodyHtml: string;
  publishedAtLabel: LocalizedText;
};

export type NotificationDeliveryStatus = "QUEUED" | "SENT" | "FAILED";

export type NotificationDelivery = {
  deliveryId: string;
  templateId: string;
  channel: NotificationChannel;
  recipientLabel: string;
  variables: Record<string, string>;
  status: NotificationDeliveryStatus;
  reasonCode?: ContentReasonCode;
  reason?: string;
  attemptedAtLabel: LocalizedText;
  activityId: string;
  retryOf?: string;
};

export const ANALYTICS_VIEWS = ["seller", "careu"] as const;
export type AnalyticsViewKind = (typeof ANALYTICS_VIEWS)[number];

export const ANALYTICS_PERIODS = ["last_7_days", "last_30_days", "last_90_days"] as const;
export type AnalyticsPeriodKey = (typeof ANALYTICS_PERIODS)[number];

export type AnalyticsMetric = {
  id: string;
  label: LocalizedText;
  value: string;
  noteKey?: string;
};

export type AnalyticsSeriesPoint = {
  label: string;
  value: number;
};

export type AnalyticsSeries = {
  id: string;
  label: LocalizedText;
  points: AnalyticsSeriesPoint[];
};

export type PendingMarker = {
  id: string;
  labelKey: string;
};

export type AnalyticsReport = {
  reportId: string;
  view: "seller";
  periodKey: AnalyticsPeriodKey;
  metrics: AnalyticsMetric[];
  series: AnalyticsSeries[];
  sourceLabels: LocalizedText[];
  pendingMarkers: PendingMarker[];
};

/** CareU reporting is a superset. No seller contract carries cost or margin. */
export type CareUAnalyticsReport = Omit<AnalyticsReport, "view"> & {
  view: "careu";
  costMetrics: AnalyticsMetric[];
  marginMetrics: AnalyticsMetric[];
};

export type ContentActivityEvent = {
  id: string;
  actorPersonaId: string;
  action: ContentActionId;
  entityType: "content" | "theme" | "template" | "delivery";
  entityId: string;
  reasonCode: ContentReasonCode;
  reason: string;
  createdAtLabel: LocalizedText;
  previousValue: string;
};

export const CONTENT_PERSONA_ROLES = [
  "super_admin",
  "platform_admin",
  "catalogue_pricing",
  "customer_support",
  "finance_settlements",
  "restricted",
] as const;
export type ContentPersonaRole = (typeof CONTENT_PERSONA_ROLES)[number];

export type ContentPersonaScope = {
  roleKey: ContentPersonaRole;
  label: LocalizedText;
  visibleAreaIds: ContentAreaId[];
  allowedActions: ContentActionId[];
  readOnly: boolean;
  canViewCareUAnalytics: boolean;
};

/** Stable prototype persona identifiers are mapped to local content roles. */
export const CONTENT_PERSONA_IDS = [
  "persona-platform-super-admin",
  "persona-platform-admin",
  "persona-platform-catalog",
  "persona-platform-support",
  "persona-platform-finance",
] as const;
export type ContentPersonaId = (typeof CONTENT_PERSONA_IDS)[number];

export type ContentHubSummary = {
  publishedPages: number;
  drafts: number;
  presetCount: number;
  themeVersion: number;
  activeTemplates: number;
  deliveries: number;
  failedDeliveries: number;
  events: number;
};

export type ContentPendingNote = {
  id: string;
  labelKey: string;
  area: ContentAreaId;
};

export type ContentHubViewData = {
  summary: ContentHubSummary;
  pendingNotes: ContentPendingNote[];
  recentActivity: ContentActivityEvent[];
};

export type ContentSiteViewData = {
  pages: ContentPage[];
  drafts: ContentDraft[];
  selectedPage: ContentPage | null;
  selectedDraft: ContentDraft | null;
  publishedPreview: ContentPage | null;
};

export type ThemeWorkspaceData = {
  presets: ThemePreset[];
  setting: ThemeSetting;
  versions: ThemeVersion[];
  tokenNames: readonly ThemeTokenName[];
};

export type NotificationWorkspaceData = {
  templates: NotificationTemplate[];
  deliveries: NotificationDelivery[];
};

export type AnalyticsViewData = {
  periodKey: AnalyticsPeriodKey;
  report: AnalyticsReport | CareUAnalyticsReport;
};
