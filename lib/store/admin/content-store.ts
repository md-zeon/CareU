/**
 * Browser only content store. Actions change mock state in memory and
 * localStorage; no Prisma query, HTTP call, server action, audit row,
 * email provider or SMS provider is used.
 */

import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { z } from "zod";
import {
  CANONICAL_CAREU_THEME_TOKENS,
  CONTENT_MOCK_RECIPIENT_LABEL,
  THEME_TOKEN_NAMES,
  contentFixturePalettes,
  contentFixturePresets,
  fixtureContentState,
  roleKeyForContentPersona,
  contentActionAllowed,
  type ContentActionId,
  type ContentActivityEvent,
  type ContentPage,
  type ContentReasonCode,
  type ContentDraft,
  type NotificationDelivery,
  type NotificationTemplate,
  type ThemeSetting,
  type ThemeTokenOverrides,
  type ThemeVersion,
  type TemplateVersion,
} from "../../mock/platform-admin/content/index.ts";
import { l, type LocalizedText } from "../../mock/types.ts";
import { CONTENT_MESSAGE_KEYS, CONTENT_VALIDATION_MESSAGE_KEYS } from "./content-message-keys.ts";
import { isPersonalDataLike, sanitizeRichHtml, validateThemeInput } from "./content-sanitize.ts";
import {
  createActivateTemplateSchema,
  createApplyThemeSchema,
  createContentDraftSchema,
  createPreviewDraftSchema,
  createPublishDraftSchema,
  createRestoreThemeDefaultSchema,
  createRestoreThemeSchema,
  createRetryDeliverySchema,
  createSaveTemplateSchema,
  createSendNoticeSchema,
  storedContentStateSchema,
} from "./content-schemas.ts";
import type { ContentValidationMessages } from "./content-schemas-messages.ts";
import { CONTENT_STORAGE_KEY, CONTENT_STORAGE_VERSION } from "./content-types.ts";
import { publishPrototypeThemeOverrides } from "./prototype-theme.ts";
import type {
  ActivateTemplateInput,
  ApplyThemeInput,
  ContentDraftInput,
  ContentError,
  ContentFailure,
  ContentResult,
  ContentStoredState,
  ContentStore,
  PreviewContentDraftInput,
  PublishContentDraftInput,
  RestoreThemeDefaultInput,
  RestoreThemeInput,
  RetryDeliveryInput,
  SaveTemplateInput,
  SendNoticeInput,
} from "./content-types.ts";

const validationMessages: ContentValidationMessages = CONTENT_VALIDATION_MESSAGE_KEYS;
const draftSchema = createContentDraftSchema(validationMessages);
const previewSchema = createPreviewDraftSchema(validationMessages);
const publishSchema = createPublishDraftSchema(validationMessages);
const applyThemeSchema = createApplyThemeSchema(validationMessages);
const restoreThemeSchema = createRestoreThemeSchema(validationMessages);
const restoreThemeDefaultSchema = createRestoreThemeDefaultSchema(validationMessages);
const saveTemplateSchema = createSaveTemplateSchema(validationMessages);
const activateTemplateSchema = createActivateTemplateSchema(validationMessages);
const sendNoticeSchema = createSendNoticeSchema(validationMessages);
const retryDeliverySchema = createRetryDeliverySchema(validationMessages);

const fixedTimeLabel: LocalizedText = l("Prototype · fixed time", "প্রোটোটাইপ · নির্ধারিত সময়");

function nextId(prefix: string, state: ContentStoredState): string {
  const marker = `${prefix}-local-`;
  const usedIds = [
    ...state.drafts.map((item) => item.draftId),
    ...state.themeVersions.map((item) => item.versionId),
    ...state.templateVersions.map((item) => item.versionId),
    ...state.deliveries.map((item) => item.deliveryId),
    ...state.activity.map((item) => item.id),
  ];
  const highest = usedIds.reduce((current, id) => {
    if (!id.startsWith(marker)) return current;
    const suffix = Number(id.slice(marker.length));
    return Number.isSafeInteger(suffix) ? Math.max(current, suffix) : current;
  }, 0);
  return `${marker}${highest + 1}`;
}

function fixtureState(): ContentStoredState {
  return { ...fixtureContentState(), personaId: null };
}

export const initialContentState = fixtureState();

function failure(
  code: ContentError["code"],
  messageKey: string,
  fieldErrors?: ContentError["fieldErrors"],
): ContentFailure {
  return { ok: false, error: { code, messageKey, fieldErrors } };
}

function fieldErrors(error: z.ZodError): Record<string, string[]> {
  return z.flattenError(error).fieldErrors as Record<string, string[]>;
}

function normalizeThemeOverrides(overrides: ThemeTokenOverrides): ThemeTokenOverrides {
  const complete: ThemeTokenOverrides = { ...CANONICAL_CAREU_THEME_TOKENS };
  for (const token of THEME_TOKEN_NAMES) {
    const value = overrides[token];
    if (typeof value === "string" && value.trim()) {
      complete[token] = value;
    }
  }
  return complete;
}

function normalizeThemeSetting(setting: ThemeSetting): ThemeSetting {
  const overrides = normalizeThemeOverrides(setting.overrides);
  return { ...setting, overrides, rawCss: themeCssFor(overrides) };
}

function normalizeThemeVersion(version: ThemeVersion): ThemeVersion {
  const overrides = normalizeThemeOverrides(version.overrides);
  return { ...version, overrides, rawCss: themeCssFor(overrides) };
}

function normalizeState(persisted: unknown): ContentStoredState {
  const parsed = storedContentStateSchema.safeParse(persisted);
  if (!parsed.success) return fixtureState();
  const personaId = roleKeyForContentPersona(parsed.data.personaId) ? parsed.data.personaId : null;
  return {
    ...parsed.data,
    personaId,
    themeSetting: normalizeThemeSetting(parsed.data.themeSetting),
    themeVersions: parsed.data.themeVersions.map(normalizeThemeVersion),
  };
}

export function guardContentAction(
  state: ContentStoredState,
  activePersonaId: string,
  action: ContentActionId,
): ContentFailure | null {
  if (state.personaId !== activePersonaId || !roleKeyForContentPersona(activePersonaId)) {
    return failure("forbidden", CONTENT_MESSAGE_KEYS.forbidden);
  }
  if (!contentActionAllowed(activePersonaId, action)) {
    return failure("forbidden", CONTENT_MESSAGE_KEYS.forbidden);
  }
  return null;
}

function makeEvent(
  state: ContentStoredState,
  action: ContentActionId,
  entityType: ContentActivityEvent["entityType"],
  entityId: string,
  actorPersonaId: string,
  reasonCode: ContentReasonCode,
  reason: string,
  previousValue: string,
): ContentActivityEvent {
  return {
    id: nextId("evt", state),
    actorPersonaId,
    action,
    entityType,
    entityId,
    reasonCode,
    reason,
    createdAtLabel: fixedTimeLabel,
    previousValue,
  };
}

function themeCssFor(overrides: Record<string, string>): string {
  const declarations = Object.entries(overrides).map(([name, value]) => `  ${name}: ${value};`);
  return declarations.length ? `:root {\n${declarations.join("\n")}\n}` : "";
}

/** Notify the locale-level theme scope without mounting another content store. */
function publishThemeChange(overrides: ThemeTokenOverrides): void {
  if (typeof window === "undefined") return;
  publishPrototypeThemeOverrides(overrides);
}

function findDraft(state: ContentStoredState, pageKey: string, locale: string): ContentDraft | null {
  return state.drafts.find((draft) => draft.pageKey === pageKey && draft.locale === locale) ?? null;
}

function draftsCompleteForPair(
  drafts: readonly ContentDraft[],
  pageKey: string,
): boolean {
  return (["en", "bn"] as const).every((locale) => {
    const draft = drafts.find((item) => item.pageKey === pageKey && item.locale === locale);
    return Boolean(draft && draft.title.trim() && (draft.bodyHtml.trim() || draft.blocks.length || draft.sections.length));
  });
}

function variablesMatch(delivery: NotificationDelivery, variables: Record<string, string>): boolean {
  return JSON.stringify(delivery.variables) === JSON.stringify(variables);
}

export function createContentStore() {
  return createStore<ContentStore>()(
    persist<ContentStore, [], [], ContentStoredState>(
      (set, get) => ({
        ...initialContentState,

        resetForPersona: (personaId) => {
          const base = fixtureState();
          const state = get();
          /* Applied preview survives persona changes by design. */
          const appliedTheme = {
            themeSetting: state.themeSetting,
            themeVersions: state.themeVersions,
          };
          if (!roleKeyForContentPersona(personaId)) {
            set({ ...base, personaId: null, ...appliedTheme });
            return;
          }
          set({
            ...base,
            personaId,
            ...appliedTheme,
          });
        },

        setPreviewOverlay: (overlay) => set({ previewOverlay: overlay }),

        saveContentDraft: (input: ContentDraftInput, activePersonaId): ContentResult<ContentDraft> => {
          const state = get();
          const blocked = guardContentAction(state, activePersonaId, "save_content_draft");
          if (blocked) return blocked;
          if (input.stale) return failure("stale", CONTENT_MESSAGE_KEYS.stale);
          const parsed = draftSchema.safeParse(input);
          if (!parsed.success) {
            return failure("invalid", CONTENT_MESSAGE_KEYS.invalid, fieldErrors(parsed.error));
          }
          const existing = findDraft(state, parsed.data.pageKey, parsed.data.locale);
          if (existing && existing.version !== parsed.data.version) {
            return failure("stale", CONTENT_MESSAGE_KEYS.stale);
          }

          const version = existing ? existing.version + 1 : 1;
          const draft: ContentDraft = {
            draftId: existing?.draftId ?? nextId("draft", state),
            pageKey: parsed.data.pageKey,
            locale: parsed.data.locale,
            kind: existing?.kind ?? (parsed.data.pageKey === "home" ? "home" : parsed.data.pageKey === "help" ? "help" : "policy"),
            title: parsed.data.title,
            blocks: parsed.data.blocks.map((block) => ({ ...block })),
            sections: parsed.data.sections.map((section) => ({ ...section })),
            bodyHtml: sanitizeRichHtml(parsed.data.bodyHtml),
            status: "DRAFT",
            version,
            updatedAtLabel: fixedTimeLabel,
          };
          const event = makeEvent(
            state,
            "save_content_draft",
            "content",
            draft.draftId,
            activePersonaId,
            parsed.data.reasonCode,
            parsed.data.reason,
            existing ? `v${existing.version} ${existing.status}` : "no draft",
          );
          set({
            drafts: existing
              ? state.drafts.map((item) => (item.draftId === existing.draftId ? draft : item))
              : [...state.drafts, draft],
            activity: [...state.activity, event],
          });
          return { ok: true, data: draft };
        },

        previewContentDraft: (input: PreviewContentDraftInput, activePersonaId): ContentResult<ContentDraft> => {
          const state = get();
          const blocked = guardContentAction(state, activePersonaId, "preview_content_draft");
          if (blocked) return blocked;
          if (input.stale) return failure("stale", CONTENT_MESSAGE_KEYS.stale);
          const parsed = previewSchema.safeParse(input);
          if (!parsed.success) {
            return failure("invalid", CONTENT_MESSAGE_KEYS.invalid, fieldErrors(parsed.error));
          }
          const draft = findDraft(state, parsed.data.pageKey, parsed.data.locale);
          if (!draft) return failure("not_found", CONTENT_MESSAGE_KEYS.notFound);
          if (draft.version !== parsed.data.version) return failure("stale", CONTENT_MESSAGE_KEYS.stale);

          const updated: ContentDraft = {
            ...draft,
            status: "PREVIEWED",
            previewLabel: fixedTimeLabel,
          };
          const event = makeEvent(
            state,
            "preview_content_draft",
            "content",
            draft.draftId,
            activePersonaId,
            parsed.data.reasonCode,
            parsed.data.reason,
            `v${draft.version} ${draft.status}`,
          );
          set({
            drafts: state.drafts.map((item) => (item.draftId === draft.draftId ? updated : item)),
            activity: [...state.activity, event],
          });
          return { ok: true, data: updated };
        },

        publishContentDraft: (input: PublishContentDraftInput, activePersonaId): ContentResult<ContentPage> => {
          const state = get();
          const blocked = guardContentAction(state, activePersonaId, "publish_content_draft");
          if (blocked) return blocked;
          if (input.stale) return failure("stale", CONTENT_MESSAGE_KEYS.stale);
          const parsed = publishSchema.safeParse(input);
          if (!parsed.success) {
            return failure("invalid", CONTENT_MESSAGE_KEYS.invalid, fieldErrors(parsed.error));
          }
          const draft = findDraft(state, parsed.data.pageKey, parsed.data.locale);
          if (!draft) return failure("not_found", CONTENT_MESSAGE_KEYS.notFound);
          if (draft.version !== parsed.data.version) return failure("stale", CONTENT_MESSAGE_KEYS.stale);
          if (draft.status === "PUBLISHED") return failure("conflict", CONTENT_MESSAGE_KEYS.conflict);
          if (!draftsCompleteForPair(state.drafts, parsed.data.pageKey)) {
            return failure("invalid", CONTENT_MESSAGE_KEYS.missingLocales, {
              locales: [CONTENT_MESSAGE_KEYS.missingLocales],
            });
          }
          const currentPage = state.pages.find(
            (page) => page.pageKey === parsed.data.pageKey && page.locale === parsed.data.locale,
          );
          if (!currentPage) return failure("not_found", CONTENT_MESSAGE_KEYS.notFound);

          const published: ContentPage = {
            ...currentPage,
            title: draft.title,
            blocks: draft.blocks.map((block) => ({ ...block })),
            sections: draft.sections.map((section) => ({ ...section })),
            bodyHtml: sanitizeRichHtml(draft.bodyHtml),
            publishedAtLabel: fixedTimeLabel,
            publishedLabel: fixedTimeLabel,
          };
          const updatedDraft: ContentDraft = {
            ...draft,
            status: "PUBLISHED",
            version: draft.version + 1,
            publishedAtLabel: fixedTimeLabel,
          };
          const event = makeEvent(
            state,
            "publish_content_draft",
            "content",
            draft.draftId,
            activePersonaId,
            parsed.data.reasonCode,
            parsed.data.reason,
            `v${draft.version} ${draft.status}`,
          );
          set({
            pages: state.pages.map((page) =>
              page.pageKey === published.pageKey && page.locale === published.locale ? published : page,
            ),
            drafts: state.drafts.map((item) => (item.draftId === draft.draftId ? updatedDraft : item)),
            previewOverlay: {
              pageKey: published.pageKey,
              locale: published.locale,
              title: published.title,
              bodyHtml: published.bodyHtml,
              publishedAtLabel: fixedTimeLabel,
            },
            activity: [...state.activity, event],
          });
          return { ok: true, data: published };
        },

        applyTheme: (input: ApplyThemeInput, activePersonaId): ContentResult<ThemeSetting> => {
          const state = get();
          const blocked = guardContentAction(state, activePersonaId, "apply_theme");
          if (blocked) return blocked;
          if (input.stale) return failure("stale", CONTENT_MESSAGE_KEYS.stale);
          const parsed = applyThemeSchema.safeParse(input);
          if (!parsed.success) {
            return failure("invalid", CONTENT_MESSAGE_KEYS.invalid, fieldErrors(parsed.error));
          }
          const preset = parsed.data.presetId
            ? contentFixturePresets.find((item) => item.presetId === parsed.data.presetId) ?? null
            : null;
          if (parsed.data.presetId && !preset) return failure("not_found", CONTENT_MESSAGE_KEYS.notFound);
          const palette = parsed.data.paletteId
            ? contentFixturePalettes.find((item) => item.paletteId === parsed.data.paletteId) ?? null
            : null;
          if (parsed.data.paletteId && !palette) return failure("not_found", CONTENT_MESSAGE_KEYS.notFound);
          if (parsed.data.version !== state.themeSetting.version) {
            return failure("stale", CONTENT_MESSAGE_KEYS.stale);
          }
          const baseTokens = palette?.tokens ?? preset?.tokens ?? CANONICAL_CAREU_THEME_TOKENS;
          const validated = validateThemeInput(parsed.data.overrides, parsed.data.rawCss);
          if (!validated.ok) {
            const errors: Record<string, string[]> = {};
            for (const issue of validated.issues) {
              const key = issue.token ? `${issue.field}.${issue.token}` : issue.field;
              errors[key] = [...(errors[key] ?? []), issue.messageKey];
            }
            return failure("invalid", CONTENT_MESSAGE_KEYS.invalidCss, errors);
          }

          const version = state.themeSetting.version + 1;
          const overrides = { ...baseTokens, ...validated.overrides };
          const rawCss = themeCssFor(overrides);
          const sourceKind = palette ? "palette" : preset ? "preset" : "custom";
          const setting: ThemeSetting = {
            draftId: state.themeSetting.draftId,
            basePresetId: preset?.presetId ?? null,
            basePaletteId: palette?.paletteId ?? null,
            overrides,
            rawCss,
            status: "APPLIED",
            version,
            appliedByPersonaId: activePersonaId,
            appliedAtLabel: fixedTimeLabel,
          };
          const versionRecord: ThemeVersion = {
            versionId: nextId("theme-version", state),
            version,
            presetId: preset?.presetId ?? null,
            paletteId: palette?.paletteId ?? null,
            sourceKind,
            overrides,
            rawCss,
            appliedByPersonaId: activePersonaId,
            appliedAtLabel: fixedTimeLabel,
          };
          const event = makeEvent(
            state,
            "apply_theme",
            "theme",
            setting.draftId,
            activePersonaId,
            parsed.data.reasonCode,
            parsed.data.reason,
            `v${state.themeSetting.version} ${state.themeSetting.basePresetId ?? state.themeSetting.basePaletteId ?? "custom"}`,
          );
          set({
            themeSetting: setting,
            themeVersions: [...state.themeVersions, versionRecord],
            activity: [...state.activity, event],
          });
          publishThemeChange(setting.overrides);
          return { ok: true, data: setting };
        },

        restoreThemeVersion: (input: RestoreThemeInput, activePersonaId): ContentResult<ThemeSetting> => {
          const state = get();
          const blocked = guardContentAction(state, activePersonaId, "restore_theme");
          if (blocked) return blocked;
          const parsed = restoreThemeSchema.safeParse(input);
          if (!parsed.success) {
            return failure("invalid", CONTENT_MESSAGE_KEYS.invalid, fieldErrors(parsed.error));
          }
          const target = state.themeVersions.find((item) => item.versionId === parsed.data.versionId);
          if (!target) return failure("not_found", CONTENT_MESSAGE_KEYS.notFound);
          if (target.version >= state.themeSetting.version) {
            return failure("conflict", CONTENT_MESSAGE_KEYS.conflict);
          }
          const validated = validateThemeInput(target.overrides, target.rawCss);
          if (!validated.ok) return failure("invalid", CONTENT_MESSAGE_KEYS.invalidCss);

          const version = state.themeSetting.version + 1;
          const overrides = { ...target.overrides, ...validated.overrides };
          const rawCss = themeCssFor(overrides);
          const setting: ThemeSetting = {
            draftId: state.themeSetting.draftId,
            basePresetId: target.presetId ?? null,
            basePaletteId: target.paletteId ?? null,
            overrides,
            rawCss,
            status: "APPLIED",
            version,
            appliedByPersonaId: activePersonaId,
            appliedAtLabel: fixedTimeLabel,
          };
          const versionRecord: ThemeVersion = {
            versionId: nextId("theme-version", state),
            version,
            presetId: target.presetId ?? null,
            paletteId: target.paletteId ?? null,
            sourceKind: "restore_version",
            overrides,
            rawCss,
            appliedByPersonaId: activePersonaId,
            appliedAtLabel: fixedTimeLabel,
          };
          const event = makeEvent(
            state,
            "restore_theme",
            "theme",
            setting.draftId,
            activePersonaId,
            parsed.data.reasonCode,
            parsed.data.reason,
            `v${state.themeSetting.version} ${state.themeSetting.basePresetId ?? state.themeSetting.basePaletteId ?? "custom"}`,
          );
          set({
            themeSetting: setting,
            themeVersions: [...state.themeVersions, versionRecord],
            activity: [...state.activity, event],
          });
          publishThemeChange(setting.overrides);
          return { ok: true, data: setting };
        },

        restoreThemeDefault: (input: RestoreThemeDefaultInput, activePersonaId): ContentResult<ThemeSetting> => {
          const state = get();
          const blocked = guardContentAction(state, activePersonaId, "restore_theme_default");
          if (blocked) return blocked;
          const parsed = restoreThemeDefaultSchema.safeParse(input);
          if (!parsed.success) {
            return failure("invalid", CONTENT_MESSAGE_KEYS.invalid, fieldErrors(parsed.error));
          }
          if (parsed.data.version !== state.themeSetting.version) {
            return failure("stale", CONTENT_MESSAGE_KEYS.stale);
          }
          const overrides = { ...CANONICAL_CAREU_THEME_TOKENS };
          const rawCss = themeCssFor(overrides);
          const version = state.themeSetting.version + 1;
          const setting: ThemeSetting = {
            draftId: state.themeSetting.draftId,
            basePresetId: "preset-careu-default",
            basePaletteId: "palette-careu-calm-teal",
            overrides,
            rawCss,
            status: "APPLIED",
            version,
            appliedByPersonaId: activePersonaId,
            appliedAtLabel: fixedTimeLabel,
          };
          const versionRecord: ThemeVersion = {
            versionId: nextId("theme-version", state),
            version,
            presetId: "preset-careu-default",
            paletteId: "palette-careu-calm-teal",
            sourceKind: "restore_default",
            overrides,
            rawCss,
            appliedByPersonaId: activePersonaId,
            appliedAtLabel: fixedTimeLabel,
          };
          const event = makeEvent(
            state,
            "restore_theme_default",
            "theme",
            setting.draftId,
            activePersonaId,
            parsed.data.reasonCode,
            parsed.data.reason,
            `v${state.themeSetting.version} ${state.themeSetting.basePresetId ?? state.themeSetting.basePaletteId ?? "custom"}`,
          );
          set({
            themeSetting: setting,
            themeVersions: [...state.themeVersions, versionRecord],
            activity: [...state.activity, event],
          });
          publishThemeChange(setting.overrides);
          return { ok: true, data: setting };
        },

        saveTemplate: (input: SaveTemplateInput, activePersonaId): ContentResult<NotificationTemplate> => {
          const state = get();
          const blocked = guardContentAction(state, activePersonaId, "save_template");
          if (blocked) return blocked;
          if (input.stale) return failure("stale", CONTENT_MESSAGE_KEYS.stale);
          const parsed = saveTemplateSchema.safeParse(input);
          if (!parsed.success) {
            return failure("invalid", CONTENT_MESSAGE_KEYS.invalid, fieldErrors(parsed.error));
          }
          const template = state.templates.find((item) => item.templateId === parsed.data.templateId);
          if (!template) return failure("not_found", CONTENT_MESSAGE_KEYS.notFound);
          if (template.version !== parsed.data.version) return failure("stale", CONTENT_MESSAGE_KEYS.stale);
          if (
            isPersonalDataLike(parsed.data.subject) ||
            isPersonalDataLike(parsed.data.body) ||
            parsed.data.variables.some(isPersonalDataLike)
          ) {
            return failure("invalid", CONTENT_MESSAGE_KEYS.invalid, {
              body: [CONTENT_MESSAGE_KEYS.invalid],
            });
          }

          const updated: NotificationTemplate = {
            ...template,
            subject: parsed.data.subject,
            body: parsed.data.body,
            variables: parsed.data.variables,
            version: template.version + 1,
            updatedAtLabel: fixedTimeLabel,
          };
          const event = makeEvent(
            state,
            "save_template",
            "template",
            template.templateId,
            activePersonaId,
            parsed.data.reasonCode,
            parsed.data.reason,
            `v${template.version} ${template.status}`,
          );
          const versionRecord: TemplateVersion = {
            versionId: nextId("template-version", state),
            templateId: updated.templateId,
            subject: updated.subject,
            body: updated.body,
            variables: [...updated.variables],
            status: updated.status,
            version: updated.version,
            updatedAtLabel: fixedTimeLabel,
            actorPersonaId: activePersonaId,
          };
          set({
            templates: state.templates.map((item) => (item.templateId === template.templateId ? updated : item)),
            templateVersions: [...state.templateVersions, versionRecord],
            activity: [...state.activity, event],
          });
          return { ok: true, data: updated };
        },

        activateTemplate: (input: ActivateTemplateInput, activePersonaId): ContentResult<NotificationTemplate> => {
          const state = get();
          const blocked = guardContentAction(state, activePersonaId, "activate_template");
          if (blocked) return blocked;
          const parsed = activateTemplateSchema.safeParse(input);
          if (!parsed.success) {
            return failure("invalid", CONTENT_MESSAGE_KEYS.invalid, fieldErrors(parsed.error));
          }
          const template = state.templates.find((item) => item.templateId === parsed.data.templateId);
          if (!template) return failure("not_found", CONTENT_MESSAGE_KEYS.notFound);
          if (template.status === "ACTIVE") return failure("conflict", CONTENT_MESSAGE_KEYS.conflict);
          const pair = state.templates.filter((item) => item.key === template.key);
          const complete = (["en", "bn"] as const).every((locale) => {
            const item = pair.find((candidate) => candidate.locale === locale);
            return Boolean(item?.subject.trim() && item?.body.trim());
          });
          if (!complete) {
            return failure("invalid", CONTENT_MESSAGE_KEYS.missingLocales, {
              locales: [CONTENT_MESSAGE_KEYS.missingLocales],
            });
          }
          const updated: NotificationTemplate = {
            ...template,
            status: "ACTIVE",
            version: template.version + 1,
            updatedAtLabel: fixedTimeLabel,
          };
          const event = makeEvent(
            state,
            "activate_template",
            "template",
            template.templateId,
            activePersonaId,
            parsed.data.reasonCode,
            parsed.data.reason,
            `v${template.version} ${template.status}`,
          );
          const versionRecord: TemplateVersion = {
            versionId: nextId("template-version", state),
            templateId: updated.templateId,
            subject: updated.subject,
            body: updated.body,
            variables: [...updated.variables],
            status: updated.status,
            version: updated.version,
            updatedAtLabel: fixedTimeLabel,
            actorPersonaId: activePersonaId,
          };
          set({
            templates: state.templates.map((item) => (item.templateId === template.templateId ? updated : item)),
            templateVersions: [...state.templateVersions, versionRecord],
            activity: [...state.activity, event],
          });
          return { ok: true, data: updated };
        },

        sendTestNotice: (input: SendNoticeInput, activePersonaId): ContentResult<NotificationDelivery> => {
          const state = get();
          const blocked = guardContentAction(state, activePersonaId, "send_test_notice");
          if (blocked) return blocked;
          const parsed = sendNoticeSchema.safeParse(input);
          if (!parsed.success) {
            return failure("invalid", CONTENT_MESSAGE_KEYS.invalid, fieldErrors(parsed.error));
          }
          const template = state.templates.find((item) => item.templateId === parsed.data.templateId);
          if (!template) return failure("not_found", CONTENT_MESSAGE_KEYS.notFound);
          if (template.status !== "ACTIVE") return failure("conflict", CONTENT_MESSAGE_KEYS.notActive);
          if (Object.values(parsed.data.variables).some(isPersonalDataLike)) {
            return failure("invalid", CONTENT_MESSAGE_KEYS.invalid, {
              variables: [CONTENT_MESSAGE_KEYS.invalid],
            });
          }
          const missing = template.variables.filter((name) => !parsed.data.variables[name]?.trim());
          if (missing.length) {
            return failure("invalid", CONTENT_MESSAGE_KEYS.missingVariables, {
              variables: [CONTENT_MESSAGE_KEYS.missingVariables],
            });
          }
          const status = parsed.data.outcome ?? "SENT";
          if (status === "SENT" && state.deliveries.some(
            (item) =>
              item.status === "SENT" &&
              item.templateId === template.templateId &&
              item.channel === parsed.data.channel &&
              variablesMatch(item, parsed.data.variables),
          )) {
            return failure("conflict", CONTENT_MESSAGE_KEYS.duplicateSuccess);
          }

          const deliveryId = nextId("delivery", state);
          const event = makeEvent(
            state,
            "send_test_notice",
            "delivery",
            deliveryId,
            activePersonaId,
            parsed.data.reasonCode,
            parsed.data.reason,
            "no delivery",
          );
          const delivery: NotificationDelivery = {
            deliveryId,
            templateId: template.templateId,
            channel: parsed.data.channel,
            recipientLabel: CONTENT_MOCK_RECIPIENT_LABEL,
            variables: { ...parsed.data.variables },
            status,
            reasonCode: status === "FAILED" ? parsed.data.reasonCode : undefined,
            reason: status === "FAILED" ? parsed.data.reason : undefined,
            attemptedAtLabel: fixedTimeLabel,
            activityId: event.id,
          };
          set({
            deliveries: [...state.deliveries, delivery],
            activity: [...state.activity, event],
          });
          return { ok: true, data: delivery };
        },

        retryDelivery: (input: RetryDeliveryInput, activePersonaId): ContentResult<NotificationDelivery> => {
          const state = get();
          const blocked = guardContentAction(state, activePersonaId, "retry_delivery");
          if (blocked) return blocked;
          const parsed = retryDeliverySchema.safeParse(input);
          if (!parsed.success) {
            return failure("invalid", CONTENT_MESSAGE_KEYS.invalid, fieldErrors(parsed.error));
          }
          const previous = state.deliveries.find((item) => item.deliveryId === parsed.data.deliveryId);
          if (!previous) return failure("not_found", CONTENT_MESSAGE_KEYS.notFound);
          if (previous.status !== "FAILED") return failure("conflict", CONTENT_MESSAGE_KEYS.notFailed);
          const status = parsed.data.outcome ?? "SENT";
          if (status === "SENT" && state.deliveries.some(
            (item) =>
              item.status === "SENT" &&
              item.templateId === previous.templateId &&
              item.channel === previous.channel &&
              variablesMatch(item, previous.variables),
          )) {
            return failure("conflict", CONTENT_MESSAGE_KEYS.duplicateSuccess);
          }

          const deliveryId = nextId("delivery", state);
          const event = makeEvent(
            state,
            "retry_delivery",
            "delivery",
            deliveryId,
            activePersonaId,
            parsed.data.reasonCode,
            parsed.data.reason,
            `${previous.deliveryId} FAILED`,
          );
          const delivery: NotificationDelivery = {
            deliveryId,
            templateId: previous.templateId,
            channel: previous.channel,
            recipientLabel: CONTENT_MOCK_RECIPIENT_LABEL,
            variables: { ...previous.variables },
            status,
            attemptedAtLabel: fixedTimeLabel,
            activityId: event.id,
            retryOf: previous.deliveryId,
          };
          set({
            deliveries: [...state.deliveries, delivery],
            activity: [...state.activity, event],
          });
          return { ok: true, data: delivery };
        },

        clear: () => {
          const fixture = fixtureState();
          set(fixture);
          publishThemeChange(fixture.themeSetting.overrides);
        },
      }),
      {
        name: CONTENT_STORAGE_KEY,
        version: CONTENT_STORAGE_VERSION,
        skipHydration: true,
        partialize: (state): ContentStoredState => ({
          personaId: state.personaId,
          pages: state.pages,
          drafts: state.drafts,
          themeSetting: state.themeSetting,
          themeVersions: state.themeVersions,
          templates: state.templates,
          templateVersions: state.templateVersions,
          previewOverlay: state.previewOverlay,
          deliveries: state.deliveries,
          sellerReports: state.sellerReports,
          careUReports: state.careUReports,
          activity: state.activity,
        }),
        merge: (persisted, current) => ({ ...current, ...normalizeState(persisted) }),
      },
    ),
  );
}

export type ContentStoreApi = ReturnType<typeof createContentStore>;
