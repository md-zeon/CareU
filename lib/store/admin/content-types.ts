/** State and actions for the browser only content, theme, notice and report prototype. */

import type {
  AnalyticsPeriodKey,
  AnalyticsReport,
  AnalyticsViewKind,
  CareUAnalyticsReport,
  ContentActivityEvent,
  ContentBlock,
  ContentDraft,
  ContentLocale,
  ContentPage,
  ContentPageKey,
  ContentReasonCode,
  NotificationChannel,
  NotificationDelivery,
  NotificationTemplate,
  PolicySection,
  ThemePreset,
  ThemeSetting,
  ThemeTokenOverrides,
  ThemeVersion,
  ContentPreviewOverlay,
  TemplateVersion,
} from "../../mock/platform-admin/content/index.ts";

export const CONTENT_STORAGE_KEY = "careu.prototype.admin-content-v1";
export const CONTENT_STORAGE_VERSION = 1;

export type ContentErrorCode =
  | "invalid"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "stale"
  | "storage_error";

export type ContentError = {
  code: ContentErrorCode;
  messageKey: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export type ContentFailure = { ok: false; error: ContentError };
export type ContentResult<T> = { ok: true; data: T } | ContentFailure;

export type ContentStoredState = {
  personaId: string | null;
  pages: ContentPage[];
  drafts: ContentDraft[];
  themeSetting: ThemeSetting;
  themeVersions: ThemeVersion[];
  templates: NotificationTemplate[];
  templateVersions: TemplateVersion[];
  previewOverlay: ContentPreviewOverlay | null;
  deliveries: NotificationDelivery[];
  sellerReports: AnalyticsReport[];
  careUReports: CareUAnalyticsReport[];
  activity: ContentActivityEvent[];
};

export type ContentDraftInput = {
  pageKey: ContentPageKey;
  locale: ContentLocale;
  title: string;
  blocks: ContentBlock[];
  sections: PolicySection[];
  bodyHtml: string;
  version: number;
  reasonCode: ContentReasonCode;
  reason: string;
  stale?: boolean;
};

export type PreviewContentDraftInput = Pick<ContentDraftInput, "pageKey" | "locale" | "version" | "reasonCode" | "reason"> & {
  stale?: boolean;
};

export type PublishContentDraftInput = PreviewContentDraftInput;

export type ApplyThemeInput = {
  presetId?: string;
  paletteId?: string;
  overrides: ThemeTokenOverrides;
  rawCss: string;
  version: number;
  reasonCode: ContentReasonCode;
  reason: string;
  stale?: boolean;
};

export type RestoreThemeInput = {
  versionId: string;
  reasonCode: ContentReasonCode;
  reason: string;
};

export type RestoreThemeDefaultInput = {
  version: number;
  reasonCode: ContentReasonCode;
  reason: string;
};

export type SaveTemplateInput = {
  templateId: string;
  subject: string;
  body: string;
  variables: string[];
  version: number;
  reasonCode: ContentReasonCode;
  reason: string;
  stale?: boolean;
};

export type ActivateTemplateInput = {
  templateId: string;
  reasonCode: ContentReasonCode;
  reason: string;
};

export type SendNoticeInput = {
  templateId: string;
  channel: NotificationChannel;
  variables: Record<string, string>;
  reasonCode: ContentReasonCode;
  reason: string;
  outcome?: "QUEUED" | "SENT" | "FAILED";
};

export type RetryDeliveryInput = {
  deliveryId: string;
  reasonCode: ContentReasonCode;
  reason: string;
  outcome?: "QUEUED" | "SENT" | "FAILED";
};

export type ContentActions = {
  resetForPersona: (personaId: string) => void;
  setPreviewOverlay: (overlay: ContentPreviewOverlay | null) => void;
  saveContentDraft: (input: ContentDraftInput, activePersonaId: string) => ContentResult<ContentDraft>;
  previewContentDraft: (input: PreviewContentDraftInput, activePersonaId: string) => ContentResult<ContentDraft>;
  publishContentDraft: (input: PublishContentDraftInput, activePersonaId: string) => ContentResult<ContentPage>;
  applyTheme: (input: ApplyThemeInput, activePersonaId: string) => ContentResult<ThemeSetting>;
  restoreThemeVersion: (input: RestoreThemeInput, activePersonaId: string) => ContentResult<ThemeSetting>;
  restoreThemeDefault: (input: RestoreThemeDefaultInput, activePersonaId: string) => ContentResult<ThemeSetting>;
  saveTemplate: (input: SaveTemplateInput, activePersonaId: string) => ContentResult<NotificationTemplate>;
  activateTemplate: (input: ActivateTemplateInput, activePersonaId: string) => ContentResult<NotificationTemplate>;
  sendTestNotice: (input: SendNoticeInput, activePersonaId: string) => ContentResult<NotificationDelivery>;
  retryDelivery: (input: RetryDeliveryInput, activePersonaId: string) => ContentResult<NotificationDelivery>;
  clear: () => void;
};

export type ContentStore = ContentStoredState & ContentActions;

export type ContentViewQuery = {
  scenario: import("../../mock/platform-admin/content/index.ts").ContentScenario;
  pageKey: ContentPageKey | null;
  periodKey: AnalyticsPeriodKey;
  view: AnalyticsViewKind;
  templateId: string;
};

export type ContentPresetRef = ThemePreset;
