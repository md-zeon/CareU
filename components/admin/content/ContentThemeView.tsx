"use client";

import Image from "next/image";
import { useMemo, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n/routing";
import {
  contentFixturePalettes,
  contentFixturePresets,
  THEME_TOKEN_NAMES,
  type ContentReasonCode,
  type ContentScenario,
  type ThemePalette,
  type ThemePreset,
  type ThemeTokenName,
  type ThemeTokenOverrides,
  type ThemeVersion,
} from "@/lib/mock/platform-admin/content";
import { themePreviewStyle, validateThemeInput } from "@/lib/store/admin/content-sanitize";
import type { ContentError } from "@/lib/store/admin/content-types";
import {
  useContentReady,
  useContentStoreState,
} from "@/lib/store/admin/content-hooks";
import {
  ContentActionButton,
  ContentFeedback,
  ContentField,
  ContentReadOnlyNote,
  ContentReasonFields,
  useContentPersonaId,
  useContentT,
} from "./content-form";
import { contentText } from "./content-i18n";
import {
  ContentActivityList,
  ContentBackLink,
  ContentPageHeader,
  ContentPanel,
  ContentPersonaGate,
  ContentPrototypeNote,
  ContentScenarioGate,
  ContentStateBanner,
} from "./content-ui";

type Translator = (key: string) => string;

const presetImages: Record<string, string> = {
  "preset-careu-default": "/content/content-hero.svg",
  "preset-vega": "/content/content-hero.svg",
  "preset-mint": "/content/content-mint.svg",
  "preset-sunset": "/content/content-sunset.svg",
};

function presetImage(presetId: string): string {
  return presetImages[presetId] ?? "/content/content-hero.svg";
}

const THEME_TOKEN_LABEL_KEYS: Record<ThemeTokenName, string> = {
  "--background": "content.theme.tokens.background",
  "--foreground": "content.theme.tokens.foreground",
  "--card": "content.theme.tokens.card",
  "--card-foreground": "content.theme.tokens.cardForeground",
  "--popover": "content.theme.tokens.popover",
  "--popover-foreground": "content.theme.tokens.popoverForeground",
  "--primary": "content.theme.tokens.primary",
  "--primary-foreground": "content.theme.tokens.primaryForeground",
  "--secondary": "content.theme.tokens.secondary",
  "--secondary-foreground": "content.theme.tokens.secondaryForeground",
  "--accent": "content.theme.tokens.accent",
  "--accent-foreground": "content.theme.tokens.accentForeground",
  "--muted": "content.theme.tokens.muted",
  "--muted-foreground": "content.theme.tokens.mutedForeground",
  "--border": "content.theme.tokens.border",
  "--input": "content.theme.tokens.input",
  "--ring": "content.theme.tokens.ring",
  "--sidebar": "content.theme.tokens.sidebar",
  "--sidebar-foreground": "content.theme.tokens.sidebarForeground",
  "--sidebar-primary": "content.theme.tokens.sidebarPrimary",
  "--sidebar-primary-foreground": "content.theme.tokens.sidebarPrimaryForeground",
  "--sidebar-accent": "content.theme.tokens.sidebarAccent",
  "--sidebar-accent-foreground": "content.theme.tokens.sidebarAccentForeground",
  "--sidebar-border": "content.theme.tokens.sidebarBorder",
  "--sidebar-ring": "content.theme.tokens.sidebarRing",
  "--radius": "content.theme.tokens.radius",
};

function cssFromOverrides(overrides: ThemeTokenOverrides): string {
  const declarations = THEME_TOKEN_NAMES
    .filter((token) => typeof overrides[token] === "string" && overrides[token]?.trim())
    .map((token) => `  ${token}: ${overrides[token]};`);
  return declarations.length ? `:root {\n${declarations.join("\n")}\n}` : "";
}

function collectTokenErrors(
  overrides: ThemeTokenOverrides,
  rawCss: string,
): Record<string, string> {
  const result = validateThemeInput(overrides, rawCss);
  if (result.ok) return {};
  const errors: Record<string, string> = {};
  for (const issue of result.issues) {
    if (issue.field === "overrides" && issue.token) {
      errors[issue.token] = issue.messageKey;
    }
  }
  return errors;
}

function sortVersionsDesc(versions: readonly ThemeVersion[]): ThemeVersion[] {
  return [...versions].sort((a, b) => b.version - a.version);
}

function PreviewCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border bg-[var(--card,#fff)] p-4 text-[var(--foreground,#111827)] shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground,#71717a)]">
        {title}
      </p>
      <div className="mt-3 space-y-3">{children}</div>
    </div>
  );
}

function ThemePreview({
  tr,
  overrides,
}: {
  tr: Translator;
  overrides: ThemeTokenOverrides;
}) {
  const style = themePreviewStyle(overrides) as React.CSSProperties;
  return (
    <div
      style={style}
      className="grid gap-4 rounded-xl border bg-[var(--background,#fff)] p-4 lg:grid-cols-2"
    >
      <PreviewCard title={tr("content.theme.previewStorefront")}>
        <div className="rounded-md bg-[var(--accent,#f4f4f5)] p-3 text-sm">
          {tr("content.theme.previewOnly")}
        </div>
        <button
          type="button"
          className="inline-flex h-9 items-center rounded-md bg-[var(--primary,#111827)] px-3 text-sm font-medium text-[var(--primary-foreground,#fff)]"
        >
          {tr("content.common.preview")}
        </button>
        <div className="rounded-md border bg-[var(--card,#fff)] p-3 text-sm text-[var(--foreground,#111827)]">
          {tr("content.hub.eyebrow")}
        </div>
      </PreviewCard>
      <PreviewCard title={tr("content.theme.previewAdmin")}>
        <div className="rounded-md border bg-[var(--muted,#f4f4f5)] p-3 text-sm text-[var(--foreground,#111827)]">
          {tr("content.area.theme.title")}
        </div>
        <div className="flex gap-2">
          <span className="inline-flex rounded-md bg-[var(--primary,#111827)] px-2 py-1 text-xs text-[var(--primary-foreground,#fff)]">
            {tr("content.status.APPLIED")}
          </span>
          <span className="inline-flex rounded-md bg-[var(--accent,#f4f4f5)] px-2 py-1 text-xs text-[var(--foreground,#111827)]">
            {tr("content.common.readOnly")}
          </span>
        </div>
      </PreviewCard>
    </div>
  );
}

function RestoreRow({
  tr,
  locale,
  version,
  active,
  personaId,
  onRestore,
}: {
  tr: Translator;
  locale: Locale;
  version: ThemeVersion;
  active: boolean;
  personaId: string | null;
  onRestore: (input: { versionId: string; reasonCode: ContentReasonCode; reason: string }) => ContentError | null;
}) {
  const [reasonCode, setReasonCode] = useState<ContentReasonCode | "">("");
  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);

  const submit = () => {
    setFieldError(undefined);
    if (!reasonCode || reason.trim().length < 3) {
      setFieldError(tr("content.validation.reasonRequired"));
      return;
    }
    if (!personaId) return;
    const error = onRestore({ versionId: version.versionId, reasonCode, reason: reason.trim() });
    if (error) {
      setFieldError(tr(error.messageKey));
      return;
    }
    setReason("");
    setReasonCode("");
  };

  return (
    <li className="rounded-lg border p-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 text-sm">
          <p className="font-medium">
            {tr("content.common.version")} {version.version}
            {active ? (
              <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
                {tr("content.status.APPLIED")}
              </span>
            ) : null}
          </p>
          <p className="text-xs text-muted-foreground">
            {version.presetId} · {contentText(version.appliedAtLabel, locale)}
          </p>
          <p className="text-xs text-muted-foreground">
            {tr("content.common.actor")}: {version.appliedByPersonaId ?? tr("content.common.none")}
          </p>
        </div>
      </div>
      {!active ? (
        <div className="mt-3 space-y-3">
          <ContentReasonFields
            action="restore_theme"
            reasonCode={reasonCode}
            reason={reason}
            onReasonCodeChange={setReasonCode}
            onReasonChange={setReason}
            error={fieldError}
            idPrefix={`restore-${version.versionId}`}
          />
          <div className="flex flex-wrap items-center gap-2">
            <ContentActionButton action="restore_theme" onClick={submit}>
              {tr("content.theme.restore")}
            </ContentActionButton>
            <p className="text-xs text-muted-foreground">{tr("content.theme.restoreNotice")}</p>
          </div>
        </div>
      ) : null}
    </li>
  );
}

type ContentThemeViewProps = {
  locale: Locale;
  scenario: ContentScenario;
};

/** Remount the editor when the applied version or persona changes, so local
 * form state always starts from the current applied theme without an effect. */
export function ContentThemeView(props: ContentThemeViewProps) {
  const ready = useContentReady();
  const state = useContentStoreState();
  const personaId = useContentPersonaId();
  const remountKey = `${personaId ?? "none"}:${ready ? state.themeSetting.version : 0}`;

  return <ContentThemeViewBody key={remountKey} {...props} />;
}

function ContentThemeViewBody({ locale, scenario }: ContentThemeViewProps) {
  const tr = useContentT();
  const ready = useContentReady();
  const state = useContentStoreState();
  const personaId = useContentPersonaId();

  const appliedPresetId = state.themeSetting.basePresetId;
  const appliedPaletteId = state.themeSetting.basePaletteId;
  const appliedRawCss = state.themeSetting.rawCss;
  const appliedOverrides = state.themeSetting.overrides;

  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(appliedPresetId);
  const [selectedPaletteId, setSelectedPaletteId] = useState<string | null>(appliedPaletteId);
  const [overrides, setOverrides] = useState<ThemeTokenOverrides>({ ...appliedOverrides });
  const [rawCss, setRawCss] = useState(appliedRawCss);
  const [applyReasonCode, setApplyReasonCode] = useState<ContentReasonCode | "">("");
  const [applyReason, setApplyReason] = useState("");
  const [defaultReasonCode, setDefaultReasonCode] = useState<ContentReasonCode | "">("");
  const [defaultReason, setDefaultReason] = useState("");
  const [tokenErrors, setTokenErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<ContentError | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const presets = contentFixturePresets;
  const palettes = contentFixturePalettes;
  const versionsDesc = useMemo(() => sortVersionsDesc(state.themeVersions), [state.themeVersions]);
  const themeEvents = useMemo(
    () => state.activity.filter((event) => event.entityType === "theme"),
    [state.activity],
  );

  if (!ready) {
    return <div className="h-64 animate-pulse rounded-xl border bg-muted/30" aria-busy="true" />;
  }

  const selectPreset = (preset: ThemePreset) => {
    setSelectedPresetId(preset.presetId);
    setSelectedPaletteId(null);
    setOverrides({ ...preset.tokens });
    setRawCss(preset.rawCss);
    setTokenErrors({});
    setFormError(null);
    setSuccess(null);
  };

  const selectPalette = (palette: ThemePalette) => {
    setSelectedPaletteId(palette.paletteId);
    setSelectedPresetId(null);
    setOverrides({ ...palette.tokens });
    setRawCss("");
    setTokenErrors({});
    setFormError(null);
    setSuccess(null);
  };

  const updateToken = (token: ThemeTokenName, value: string) => {
    const next = { ...overrides, [token]: value };
    setOverrides(next);
    const validation = validateThemeInput(next, rawCss);
    if (validation.ok) {
      setTokenErrors((current) => {
        if (!current[token]) return current;
        const copy = { ...current };
        delete copy[token];
        return copy;
      });
      return;
    }
    const issue = validation.issues.find((item) => item.field === "overrides" && item.token === token);
    setTokenErrors((current) => {
      const copy = { ...current };
      if (issue) copy[token] = issue.messageKey;
      else delete copy[token];
      return copy;
    });
  };

  const handleApply = () => {
    setFormError(null);
    setSuccess(null);
    const validation = validateThemeInput(overrides, rawCss);
    if (!validation.ok) {
      const errors = collectTokenErrors(overrides, rawCss);
      setTokenErrors(errors);
      setFormError({
        code: "invalid",
        messageKey: "content.theme.invalidValue",
      });
      return;
    }
    if (!applyReasonCode || applyReason.trim().length < 3) {
      setFormError({
        code: "invalid",
        messageKey: "content.validation.reasonRequired",
        fieldErrors: { reason: ["content.validation.reasonRequired"] },
      });
      return;
    }
    if (!personaId) {
      setFormError({ code: "forbidden", messageKey: "content.errors.forbidden" });
      return;
    }

    const safeOverrides = validation.overrides;
    const canonicalRawCss = cssFromOverrides(safeOverrides);
    const result = state.applyTheme(
      {
        presetId: selectedPresetId ?? undefined,
        paletteId: selectedPaletteId ?? undefined,
        overrides: safeOverrides,
        rawCss: canonicalRawCss,
        version: state.themeSetting.version,
        reasonCode: applyReasonCode,
        reason: applyReason.trim(),
        stale: scenario === "stale",
      },
      personaId,
    );

    if (!result.ok) {
      setFormError(result.error);
      if (result.error.fieldErrors) {
        const nextErrors: Record<string, string> = {};
        for (const [key, messages] of Object.entries(result.error.fieldErrors)) {
          const message = messages?.[0];
          if (!message) continue;
          if (key.startsWith("overrides.")) nextErrors[key.slice("overrides.".length)] = message;
        }
        if (Object.keys(nextErrors).length > 0) setTokenErrors(nextErrors);
      }
      return;
    }

    setApplyReason("");
    setApplyReasonCode("");
    setTokenErrors({});
    setSuccess(tr("content.state.successMessage"));
  };

  const handleRestore = (input: {
    versionId: string;
    reasonCode: ContentReasonCode;
    reason: string;
  }): ContentError | null => {
    setFormError(null);
    setSuccess(null);
    if (!personaId) return { code: "forbidden", messageKey: "content.errors.forbidden" };
    const result = state.restoreThemeVersion(input, personaId);
    if (!result.ok) {
      setFormError(result.error);
      return result.error;
    }
    setSuccess(tr("content.state.successMessage"));
    return null;
  };

  const handleRestoreDefault = (): ContentError | null => {
    setFormError(null);
    setSuccess(null);
    if (!personaId) return { code: "forbidden", messageKey: "content.errors.forbidden" };
    if (!defaultReasonCode || defaultReason.trim().length < 3) {
      const err: ContentError = {
        code: "invalid",
        messageKey: "content.validation.reasonRequired",
        fieldErrors: { reason: ["content.validation.reasonRequired"] },
      };
      setFormError(err);
      return err;
    }
    const result = state.restoreThemeDefault(
      {
        version: state.themeSetting.version,
        reasonCode: defaultReasonCode,
        reason: defaultReason.trim(),
      },
      personaId,
    );
    if (!result.ok) {
      setFormError(result.error);
      return result.error;
    }
    setDefaultReason("");
    setDefaultReasonCode("");
    setSuccess(tr("content.state.successMessage"));
    return null;
  };

  const selectedPreset = presets.find((preset) => preset.presetId === selectedPresetId) ?? null;
  const previewOverrides = { ...appliedOverrides, ...overrides };
  const showEmptyHistory = scenario === "empty" || versionsDesc.length === 0;
  const scenarioForGate = scenario === "empty" ? "default" : scenario;

  return (
    <ContentPersonaGate locale={locale} area="theme" scenario={scenario}>
      <div className="space-y-6">
        <ContentBackLink locale={locale} t={tr} />
        <ContentPageHeader
          eyebrow={tr("content.area.theme.title")}
          title={tr("content.theme.title")}
          intro={tr("content.theme.intro")}
        />
        <ContentPrototypeNote t={tr} />
        <ContentStateBanner scenario={scenario} t={tr} />
        <ContentFeedback
          error={formError}
          success={success}
          onDismiss={() => {
            setFormError(null);
            setSuccess(null);
          }}
        />

        <ContentScenarioGate scenario={scenarioForGate} t={tr}>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <div className="space-y-6">
              <ContentPanel
                title={tr("content.theme.paletteTitle")}
                description={tr("content.theme.paletteHelp")}
              >
                <div className="grid gap-4 sm:grid-cols-3">
                  {palettes.map((palette) => {
                    const selected = palette.paletteId === selectedPaletteId;
                    const current = palette.paletteId === appliedPaletteId;
                    return (
                      <button
                        key={palette.paletteId}
                        type="button"
                        onClick={() => selectPalette(palette)}
                        className={`rounded-xl border p-3 text-left transition-colors ${
                          selected ? "border-primary ring-2 ring-primary/20" : "hover:bg-muted/30"
                        }`}
                      >
                        <div className="mb-3 flex gap-1.5">
                          {["--primary", "--accent", "--background", "--foreground"].map((token) => (
                            <span
                              key={token}
                              className="size-5 rounded-full border"
                              style={{ background: palette.tokens[token as ThemeTokenName] ?? "transparent" }}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {selected ? (
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-micro font-medium text-primary">
                              {tr("content.theme.selectedPreset")}
                            </span>
                          ) : null}
                          {current ? (
                            <span className="rounded-full bg-muted px-2 py-0.5 text-micro font-medium text-muted-foreground">
                              {tr("content.theme.currentPreset")}
                            </span>
                          ) : null}
                          {palette.isDefault ? (
                            <span className="rounded-full bg-secondary px-2 py-0.5 text-micro font-medium text-secondary-foreground">
                              {tr("content.theme.defaultBadge")}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-2 text-sm font-medium">{contentText(palette.label, locale)}</p>
                        <p className="text-xs text-muted-foreground">{contentText(palette.description, locale)}</p>
                      </button>
                    );
                  })}
                </div>
              </ContentPanel>

              <ContentPanel
                title={tr("content.theme.presetTitle")}
                description={tr("content.theme.selectedPreset")}
              >
                <div className="grid gap-4 sm:grid-cols-3">
                  {presets.map((preset) => {
                    const selected = preset.presetId === selectedPresetId;
                    const current = preset.presetId === appliedPresetId;
                    return (
                      <button
                        key={preset.presetId}
                        type="button"
                        onClick={() => selectPreset(preset)}
                        className={`rounded-xl border text-left transition-colors ${
                          selected ? "border-primary ring-2 ring-primary/20" : "hover:bg-muted/30"
                        }`}
                      >
                        <div className="relative overflow-hidden rounded-t-xl border-b bg-muted/20">
                          <Image
                            src={presetImage(preset.presetId)}
                            alt={contentText(preset.label, locale)}
                            width={640}
                            height={360}
                            className="h-28 w-full object-cover"
                          />
                        </div>
                        <div className="space-y-2 p-3">
                          <div className="flex flex-wrap gap-1">
                            {selected ? (
                              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-micro font-medium text-primary">
                                {tr("content.theme.selectedPreset")}
                              </span>
                            ) : null}
                            {current ? (
                              <span className="rounded-full bg-muted px-2 py-0.5 text-micro font-medium text-muted-foreground">
                                {tr("content.theme.currentPreset")}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-sm font-medium">{contentText(preset.label, locale)}</p>
                          <p className="text-xs text-muted-foreground">
                            {contentText(preset.description, locale)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </ContentPanel>

              <ContentPanel
                title={tr("content.theme.tokenTitle")}
                description={tr("content.theme.tokenHelp")}
                actions={<ContentReadOnlyNote action="apply_theme" />}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  {THEME_TOKEN_NAMES.map((token) => {
                    const issueKey = tokenErrors[token];
                    const error = issueKey
                      ? tr(issueKey === "content.errors.invalidCss" || issueKey === "content.errors.invalidToken" ? issueKey : "content.theme.invalidValue")
                      : undefined;
                    return (
                      <ContentField
                        key={token}
                        label={tr(THEME_TOKEN_LABEL_KEYS[token])}
                        htmlFor={`theme-token-${token}`}
                        hint={token}
                        error={error}
                      >
                        <input
                          id={`theme-token-${token}`}
                          value={overrides[token] ?? ""}
                          onChange={(event) => updateToken(token, event.target.value)}
                          className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                          aria-invalid={Boolean(error)}
                          inputMode="text"
                        />
                      </ContentField>
                    );
                  })}
                </div>

                <div className="mt-6 space-y-3">
                  <ContentField
                    label={tr("content.theme.rawTitle")}
                    htmlFor="theme-raw-css"
                    hint={tr("content.theme.rawNotice")}
                  >
                    <textarea
                      id="theme-raw-css"
                      value={rawCss}
                      onChange={(event) => setRawCss(event.target.value)}
                      rows={8}
                      className="w-full rounded-md border bg-background px-3 py-2 font-mono text-xs"
                    />
                  </ContentField>
                  <div className="space-y-2">
                    <p className="text-xs font-medium">{tr("content.common.previous")}</p>
                    <pre className="overflow-x-auto rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">
                      <code>{appliedRawCss || tr("content.common.none")}</code>
                    </pre>
                  </div>
                </div>

                <div className="mt-6 space-y-4 border-t pt-4">
                  <ContentReasonFields
                    action="apply_theme"
                    reasonCode={applyReasonCode}
                    reason={applyReason}
                    onReasonCodeChange={setApplyReasonCode}
                    onReasonChange={setApplyReason}
                    error={
                      formError?.fieldErrors?.reason?.[0]
                        ? tr(formError.fieldErrors.reason[0])
                        : undefined
                    }
                    idPrefix="theme-apply"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <ContentActionButton action="apply_theme" onClick={handleApply}>
                      {tr("content.common.apply")}
                    </ContentActionButton>
                    <p className="text-xs text-muted-foreground">
                      {tr("content.theme.appliedVersion")}: {state.themeSetting.version}
                      {selectedPreset ? ` · ${contentText(selectedPreset.label, locale)}` : ""}
                    </p>
                  </div>
                </div>
              </ContentPanel>
            </div>

            <div className="space-y-6">
              <ContentPanel
                title={tr("content.preview.title")}
                description={tr("content.theme.previewOnly")}
              >
                <ThemePreview tr={tr} overrides={previewOverrides} />
              </ContentPanel>

              <ContentPanel
                title={tr("content.theme.history")}
                description={tr("content.theme.restoreNotice")}
              >
                {showEmptyHistory ? (
                  <p className="text-sm text-muted-foreground">{tr("content.theme.noHistory")}</p>
                ) : (
                  <ul className="space-y-3">
                    {versionsDesc.map((version) => (
                      <RestoreRow
                        key={version.versionId}
                        tr={tr}
                        locale={locale}
                        version={version}
                        active={version.version === state.themeSetting.version}
                        personaId={personaId}
                        onRestore={handleRestore}
                      />
                    ))}
                  </ul>
                )}
              </ContentPanel>

              <ContentPanel
                title={tr("content.theme.restoreDefaultTitle")}
                description={tr("content.theme.restoreDefaultNotice")}
                actions={<ContentReadOnlyNote action="restore_theme_default" />}
              >
                <div className="space-y-4">
                  <ContentReasonFields
                    action="restore_theme_default"
                    reasonCode={defaultReasonCode}
                    reason={defaultReason}
                    onReasonCodeChange={setDefaultReasonCode}
                    onReasonChange={setDefaultReason}
                    error={
                      formError?.fieldErrors?.reason?.[0] && defaultReasonCode !== undefined
                        ? tr(formError.fieldErrors.reason[0])
                        : undefined
                    }
                    idPrefix="theme-restore-default"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <ContentActionButton action="restore_theme_default" onClick={handleRestoreDefault}>
                      {tr("content.theme.restoreDefault")}
                    </ContentActionButton>
                  </div>
                </div>
              </ContentPanel>

              <ContentPanel
                title={tr("content.hub.activityTitle")}
                description={tr("content.area.theme.intro")}
              >
                <ContentActivityList
                  events={themeEvents}
                  locale={locale}
                  t={tr}
                  limit={8}
                />
              </ContentPanel>
            </div>
          </div>
        </ContentScenarioGate>
      </div>
    </ContentPersonaGate>
  );
}
