"use client";

/** Browser-only navigation presentation editor. No server, database or HTTP writes. */

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { AlertCircle, CheckCircle2, LockKeyhole } from "lucide-react";
import { NavLabel } from "@/components/navigation/NavLabel";
import { NavigationIcon } from "@/components/navigation/NavigationIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/routing";
import type { ContentScenario } from "@/lib/mock/platform-admin/content";
import { isNavigationGroupInArea } from "@/lib/navigation/groups.ts";
import {
  NavigationStoreProvider,
  useNavigationStore,
  useNavigationStoreContext,
} from "@/lib/navigation/provider.tsx";
import { navigationRegistry } from "@/lib/navigation/registry.ts";
import { resolveNavigation } from "@/lib/navigation/resolver.ts";
import {
  NAVIGATION_GROUP_OPTIONS,
  NAVIGATION_ICON_OPTIONS,
  NAVIGATION_REASON_CODES,
  type NavigationReasonCode,
} from "@/lib/navigation/store-types.ts";
import type {
  NavigationArea,
  NavigationGroupId,
  NavigationIconName,
  NavigationRegistryEntry,
  PresentationOverride,
} from "@/lib/navigation/types.ts";
import {
  ContentField,
  useContentPersonaId,
  useContentT,
} from "./content-form";
import {
  ContentBackLink,
  ContentPageHeader,
  ContentPanel,
  ContentPersonaGate,
  ContentPrototypeNote,
  ContentScenarioGate,
  ContentStateBanner,
} from "./content-ui";

type NavigationDefaultLabels = Record<string, { en: string; bn: string }>;

type NavigationViewProps = {
  locale: Locale;
  scenario: ContentScenario;
  defaultLabels: NavigationDefaultLabels;
};

type Feedback = { error?: string | null; success?: string | null };
type ReasonState = { reasonCode: NavigationReasonCode; reason: string };

const PREVIEW_AREAS: readonly NavigationArea[] = ["storefront", "seller", "admin"];
const PREVIEW_PERSONAS: Record<NavigationArea, string> = {
  storefront: "guest",
  seller: "seller-owner",
  admin: "platform_admin",
};

function NavigationSkeleton() {
  return <div className="h-64 animate-pulse rounded-xl border bg-muted/30" aria-busy="true" />;
}

export function ContentNavigationView({
  locale,
  scenario,
  defaultLabels,
}: NavigationViewProps) {
  const navT = useTranslations();
  const tr = useContentT();

  return (
    <div className="space-y-6">
      <ContentBackLink locale={locale} t={tr} />
      <ContentPageHeader
        eyebrow={tr("content.area.navigation.title")}
        title={navT("Navigation.editor.title")}
        intro={navT("Navigation.editor.intro")}
        actions={<Badge variant="secondary">{tr("content.prototypeBadge")}</Badge>}
      />
      <ContentPrototypeNote t={tr} />
      <ContentStateBanner scenario={scenario} t={tr} />
      <ContentPersonaGate locale={locale} area="navigation" scenario={scenario}>
        <ContentScenarioGate scenario={scenario} t={tr}>
          <NavigationStoreProvider>
            <NavigationEditor locale={locale} defaultLabels={defaultLabels} />
          </NavigationStoreProvider>
        </ContentScenarioGate>
      </ContentPersonaGate>
    </div>
  );
}

function NavigationEditor({
  locale,
  defaultLabels,
}: Pick<NavigationViewProps, "locale" | "defaultLabels">) {
  const navT = useTranslations();
  const personaId = useContentPersonaId();
  const { ready, store } = useNavigationStoreContext();
  const draft = useNavigationStore((state) => state.draft);
  const published = useNavigationStore((state) => state.published);
  const activity = useNavigationStore((state) => state.activity);
  const notice = useNavigationStore((state) => state.notice);
  const [areaFilter, setAreaFilter] = useState<"all" | NavigationArea>("all");
  const [query, setQuery] = useState("");
  const [feedback, setFeedback] = useState<Feedback>({});
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [publishReason, setPublishReason] = useState<ReasonState>({
    reasonCode: "bulk_publish",
    reason: "",
  });
  const [resetReason, setResetReason] = useState<ReasonState>({
    reasonCode: "reset_defaults",
    reason: "",
  });

  const entries = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase(locale);
    return navigationRegistry.filter((entry) => {
      if (areaFilter !== "all" && entry.area !== areaFilter) return false;
      if (!needle) return true;
      const defaults = defaultLabels[entry.routeId];
      return [entry.routeId, entry.href, defaults?.en, defaults?.bn].some((value) =>
        value?.toLocaleLowerCase(locale).includes(needle),
      );
    });
  }, [areaFilter, defaultLabels, locale, query]);

  const preview = useMemo(
    () =>
      PREVIEW_AREAS.map((area) => ({
        area,
        navigation: resolveNavigation(
          navigationRegistry,
          draft,
          PREVIEW_PERSONAS[area],
          area,
          "/",
          locale,
        ),
      })),
    [draft, locale],
  );

  if (!ready || !personaId) return <NavigationSkeleton />;
  const actorPersonaId = personaId;

  function clearRowError(routeId: string) {
    setRowErrors((current) => {
      if (!current[routeId]) return current;
      const next = { ...current };
      delete next[routeId];
      return next;
    });
  }

  function updateOverride(routeId: string, patch: PresentationOverride) {
    const override = { ...(draft[routeId] ?? {}), ...patch };
    const result = store.getState().setDraftOverride({ routeId, override }, actorPersonaId);
    if (!result.ok) {
      setFeedback({ error: navT(result.error.messageKey), success: null });
      return;
    }
    setFeedback({ error: null, success: null });
    clearRowError(routeId);
  }

  function clearOverride(routeId: string) {
    const result = store.getState().setDraftOverride({ routeId, override: null }, actorPersonaId);
    if (!result.ok) {
      setFeedback({ error: navT(result.error.messageKey), success: null });
      return;
    }
    setFeedback({ error: null, success: null });
    clearRowError(routeId);
  }

  function publish() {
    if (!publishReason.reasonCode || publishReason.reason.trim().length === 0) {
      setFeedback({ error: navT("Navigation.editor.reasonPlaceholder"), success: null });
      return;
    }
    const result = store.getState().publishNavigationDraft({
      draft,
      reason: publishReason.reason,
      reasonCode: publishReason.reasonCode,
    }, actorPersonaId);
    if (!result.ok) {
      const errors: Record<string, string> = {};
      for (const key of Object.keys(result.error.fieldErrors ?? {})) {
        if (key === "reason" || key === "reasonCode") continue;
        errors[key] = key.includes("locked")
          ? navT("Navigation.editor.locked")
          : navT("Navigation.editor.invalidConfig");
      }
      setRowErrors(errors);
      setFeedback({ error: navT(result.error.messageKey), success: null });
      return;
    }
    setRowErrors({});
    setFeedback({ error: null, success: navT("Navigation.editor.published") });
  }

  function resetAll() {
    if (!resetReason.reasonCode || resetReason.reason.trim().length === 0) {
      setFeedback({ error: navT("Navigation.editor.reasonPlaceholder"), success: null });
      return;
    }
    const result = store.getState().resetNavigationConfig({
      reason: resetReason.reason,
      reasonCode: resetReason.reasonCode,
    }, actorPersonaId);
    if (!result.ok) {
      setFeedback({ error: navT(result.error.messageKey), success: null });
      return;
    }
    setRowErrors({});
    setFeedback({ error: null, success: navT("Navigation.editor.resetDone") });
  }

  return (
    <div className="space-y-4">
      {notice ? (
        <div
          role={notice.kind === "storage" ? "alert" : "status"}
          className="flex items-start gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{navT(notice.messageKey)}</span>
        </div>
      ) : null}

      {feedback.error ? (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{feedback.error}</span>
        </div>
      ) : null}
      {feedback.success ? (
        <div role="status" className="flex items-start gap-2 rounded-lg border border-success/30 bg-success/5 px-3 py-2 text-xs text-success">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{feedback.success}</span>
        </div>
      ) : null}

      <ContentPanel
        title={navT("Navigation.editor.route")}
        description={navT("Navigation.editor.intro")}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label={navT("Navigation.editor.area")}>
            <Button
              type="button"
              variant={areaFilter === "all" ? "default" : "outline"}
              size="sm"
              aria-pressed={areaFilter === "all"}
              onClick={() => setAreaFilter("all")}
            >
              {navT("Navigation.editor.allAreas")}
            </Button>
            {PREVIEW_AREAS.map((area) => (
              <Button
                key={area}
                type="button"
                variant={areaFilter === area ? "default" : "outline"}
                size="sm"
                aria-pressed={areaFilter === area}
                onClick={() => setAreaFilter(area)}
              >
                {navT(`Navigation.editor.areas.${area}`)}
              </Button>
            ))}
          </div>
          <ContentField label={navT("Navigation.editor.search")} htmlFor="navigation-editor-search">
            <input
              id="navigation-editor-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            />
          </ContentField>

          {entries.length ? (
            <ol className="space-y-3">
              {entries.map((entry) => (
                <NavigationEntryRow
                  key={entry.routeId}
                  entry={entry}
                  defaults={defaultLabels[entry.routeId] ?? { en: "", bn: "" }}
                  override={draft[entry.routeId]}
                  error={rowErrors[entry.routeId]}
                  onUpdate={(patch) => updateOverride(entry.routeId, patch)}
                  onReset={() => clearOverride(entry.routeId)}
                />
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">{navT("Navigation.editor.previewEmpty")}</p>
          )}
        </div>
      </ContentPanel>

      <ContentPanel
        title={navT("Navigation.editor.previewTitle")}
        description={navT("Navigation.editor.previewNote")}
      >
        <p className="mb-4 text-xs text-muted-foreground">
          {navT("Navigation.editor.publishedNote")} · {Object.keys(published).length}
        </p>
        <div className="grid gap-4 lg:grid-cols-3">
          {preview.map(({ area, navigation }) => (
            <div key={area} className="space-y-3 rounded-lg border p-3">
              <h3 className="text-sm font-medium">{navT(`Navigation.editor.areas.${area}`)}</h3>
              {navigation.groups.length ? (
                navigation.groups.map((group) => (
                  <div key={group.id} className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">
                      <NavLabel descriptor={group.labelDescriptor} fallbackKey={`Navigation.groups.${group.id}`} />
                    </p>
                    <ul className="space-y-1">
                      {group.items.map((item) => (
                        <li
                          key={item.routeId}
                          className="flex items-center gap-2 rounded-md border bg-muted/30 px-2 py-1 text-xs"
                        >
                          <NavigationIcon name={item.icon} className="size-3.5 shrink-0 text-muted-foreground" />
                          <span className="min-w-0 flex-1 truncate">
                            <NavLabel descriptor={item.labelDescriptor} fallbackKey={item.fallbackLabelKey} />
                          </span>
                          <span className="tabular-nums text-muted-foreground">{item.order}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground">{navT("Navigation.editor.previewEmpty")}</p>
              )}
            </div>
          ))}
        </div>
      </ContentPanel>

      <ContentPanel title={navT("Navigation.editor.publish")} description={navT("Navigation.editor.reasonPlaceholder")}>
        <div className="space-y-3">
          <ReasonFields
            idPrefix="navigation-publish"
            state={publishReason}
            onChange={setPublishReason}
          />
          <Button type="button" onClick={publish} disabled={Object.keys(draft).length === 0}>
            {navT("Navigation.editor.publish")}
          </Button>
        </div>
      </ContentPanel>

      <ContentPanel title={navT("Navigation.editor.reset")} description={navT("Navigation.editor.reasonPlaceholder")}>
        <div className="space-y-3">
          <ReasonFields
            idPrefix="navigation-reset"
            state={resetReason}
            onChange={setResetReason}
          />
          <Button type="button" variant="outline" onClick={resetAll}>
            {navT("Navigation.editor.reset")}
          </Button>
        </div>
      </ContentPanel>

      <ContentPanel title={navT("Navigation.editor.activityTitle")} description={navT("Navigation.editor.reasonPlaceholder")}>
        {activity.length ? (
          <ol className="space-y-2">
            {activity
              .slice()
              .reverse()
              .map((event) => (
                <li key={event.id} className="rounded-lg border px-3 py-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">
                      {navT(
                        event.action === "publish"
                          ? "Navigation.editor.publish"
                          : "Navigation.editor.reset",
                      )}
                    </span>
                    <Badge variant="outline">
                      {navT(`Navigation.editor.reasonCodes.${event.reasonCode}`)}
                    </Badge>
                    <span className="ml-auto text-muted-foreground">{event.at}</span>
                  </div>
                  <p className="mt-1 text-muted-foreground">{event.reason}</p>
                </li>
              ))}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground">{navT("Navigation.editor.noActivity")}</p>
        )}
      </ContentPanel>
    </div>
  );
}

function ReasonFields({
  idPrefix,
  state,
  onChange,
}: {
  idPrefix: string;
  state: ReasonState;
  onChange: (next: ReasonState) => void;
}) {
  const navT = useTranslations();
  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <ContentField
        label={navT("Navigation.editor.reasonCodeLabel")}
        htmlFor={`${idPrefix}-reason-code`}
      >
        <select
          id={`${idPrefix}-reason-code`}
          value={state.reasonCode}
          onChange={(event) =>
            onChange({ ...state, reasonCode: event.target.value as NavigationReasonCode })
          }
          className="h-9 w-full rounded-md border bg-background px-2 text-sm"
        >
          {NAVIGATION_REASON_CODES.map((code) => (
            <option key={code} value={code}>
              {navT(`Navigation.editor.reasonCodes.${code}`)}
            </option>
          ))}
        </select>
      </ContentField>
      <ContentField label={navT("Navigation.editor.reasonLabel")} htmlFor={`${idPrefix}-reason`}>
        <textarea
          id={`${idPrefix}-reason`}
          value={state.reason}
          rows={2}
          maxLength={280}
          placeholder={navT("Navigation.editor.reasonPlaceholder")}
          onChange={(event) => onChange({ ...state, reason: event.target.value })}
          className="w-full rounded-md border bg-background px-3 py-2 text-sm"
        />
      </ContentField>
    </div>
  );
}

function NavigationEntryRow({
  entry,
  defaults,
  override,
  error,
  onUpdate,
  onReset,
}: {
  entry: NavigationRegistryEntry;
  defaults: { en: string; bn: string };
  override?: PresentationOverride;
  error?: string;
  onUpdate: (patch: PresentationOverride) => void;
  onReset: () => void;
}) {
  const navT = useTranslations();
  const labelEn = override?.label?.en ?? defaults.en;
  const labelBn = override?.label?.bn ?? defaults.bn;
  const order = override?.order ?? entry.defaultOrder;
  const group = override?.group ?? entry.defaultGroup;
  const enabled = override?.enabled ?? entry.defaultEnabled;
  const icon = override?.icon ?? entry.approvedIcon;
  const lockedEnabled = entry.lockedPresentationFields.includes("enabled");
  const hasOverride = Boolean(override && Object.keys(override).length > 0);
  const groupOptions = NAVIGATION_GROUP_OPTIONS.filter((option) =>
    isNavigationGroupInArea(entry.area, option.value),
  );
  const id = `nav-editor-${entry.routeId}`;

  return (
    <li className="space-y-3 rounded-lg border bg-muted/20 p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium">
            <NavLabel
              descriptor={{ kind: "literal", en: labelEn, bn: labelBn }}
              fallbackKey={entry.defaultLabelKey}
            />
          </p>
          <p className="text-xs text-muted-foreground">
            {entry.routeId} · {navT(`Navigation.editor.areas.${entry.area}`)}
          </p>
          <p className="break-all text-xs text-muted-foreground">{entry.href}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasOverride ? (
            <Badge variant="secondary">{navT("Navigation.editor.draft")}</Badge>
          ) : null}
          {lockedEnabled ? (
            <Badge variant="outline">
              <LockKeyhole className="mr-1 size-3" aria-hidden="true" />
              {navT("Navigation.editor.locked")}
            </Badge>
          ) : null}
          <Button type="button" variant="ghost" size="xs" disabled={!hasOverride} onClick={onReset}>
            {navT("Navigation.editor.resetRow")}
          </Button>
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <ContentField label={navT("Navigation.editor.labelEn")} htmlFor={`${id}-label-en`}>
          <input
            id={`${id}-label-en`}
            value={labelEn}
            onChange={(event) =>
              onUpdate({
                label: {
                  kind: "literal",
                  en: event.target.value || defaults.en,
                  bn: labelBn,
                },
              })
            }
            className="h-9 w-full rounded-md border bg-background px-3 text-sm"
          />
        </ContentField>
        <ContentField label={navT("Navigation.editor.labelBn")} htmlFor={`${id}-label-bn`}>
          <input
            id={`${id}-label-bn`}
            lang="bn"
            value={labelBn}
            onChange={(event) =>
              onUpdate({
                label: {
                  kind: "literal",
                  en: labelEn,
                  bn: event.target.value || defaults.bn,
                },
              })
            }
            className="h-9 w-full rounded-md border bg-background px-3 text-sm"
          />
        </ContentField>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <ContentField label={navT("Navigation.editor.order")} htmlFor={`${id}-order`}>
          <input
            id={`${id}-order`}
            type="number"
            min={0}
            max={9999}
            value={order}
            onChange={(event) => {
              const value = Number(event.target.value);
              onUpdate({ order: Number.isFinite(value) ? Math.min(9999, Math.max(0, value)) : 0 });
            }}
            className="h-9 w-full rounded-md border bg-background px-3 text-sm tabular-nums"
          />
        </ContentField>
        <ContentField label={navT("Navigation.editor.group")} htmlFor={`${id}-group`}>
          <select
            id={`${id}-group`}
            value={group}
            onChange={(event) => onUpdate({ group: event.target.value as NavigationGroupId })}
            className="h-9 w-full rounded-md border bg-background px-2 text-sm"
          >
            {groupOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {navT(option.labelKey)}
              </option>
            ))}
          </select>
        </ContentField>
        <ContentField label={navT("Navigation.editor.enabled")} htmlFor={`${id}-enabled`}>
          <div className="flex h-9 items-center gap-2">
            <input
              id={`${id}-enabled`}
              type="checkbox"
              checked={enabled}
              disabled={lockedEnabled}
              onChange={(event) => onUpdate({ enabled: event.target.checked })}
              className="size-4 rounded border bg-background"
            />
            <span className="text-xs text-muted-foreground">
              {enabled ? navT("Navigation.editor.enabled") : navT("Navigation.editor.hidden")}
            </span>
          </div>
        </ContentField>
        <ContentField label={navT("Navigation.editor.icon")} htmlFor={`${id}-icon`}>
          <div className="flex items-center gap-2">
            <NavigationIcon name={icon} className="size-4 shrink-0 text-muted-foreground" />
            <select
              id={`${id}-icon`}
              value={icon}
              onChange={(event) => onUpdate({ icon: event.target.value as NavigationIconName })}
              className="h-9 w-full rounded-md border bg-background px-2 text-sm"
            >
              {NAVIGATION_ICON_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {navT(option.labelKey)}
                </option>
              ))}
            </select>
          </div>
        </ContentField>
      </div>
    </li>
  );
}
