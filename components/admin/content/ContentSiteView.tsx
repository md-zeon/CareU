"use client";

/** Browser only site content editor. No Prisma, HTTP, backend or financial effect. */

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import {
  CONTENT_ACTION_REASON_CODES,
  CONTENT_LOCALES,
  CONTENT_PAGE_KEYS,
  buildSiteViewData,
  contentPreviewSlug,
  reasonCodesForContentAction,
  type ContentActionId,
  type ContentBlock,
  type ContentLocale,
  type ContentPage,
  type ContentPageKey,
  type ContentPreviewOverlay,
  type ContentReasonCode,
  type ContentScenario,
  type ContentSiteViewData,
  type PolicySection,
} from "@/lib/mock/platform-admin/content";
import {
  useContentReady,
  useContentStoreApi,
  useContentStoreState,
} from "@/lib/store/admin/content-hooks";
import { sanitizeRichHtml } from "@/lib/store/admin/content-sanitize";
import type { ContentError } from "@/lib/store/admin/content-types";
import {
  contentAction,
  contentStatus,
  contentText,
  type ContentT,
} from "./content-i18n";
import {
  ContentActionButton,
  ContentField,
  ContentFeedback,
  ContentReasonFields,
  translatedFieldError,
  useContentPersonaId,
} from "./content-form";
import {
  ContentActivityList,
  ContentPanel,
  ContentPageHeader,
  ContentPersonaGate,
  ContentPrototypeNote,
  ContentRichHtml,
  ContentScenarioGate,
  ContentStateBanner,
  contentHref,
} from "./content-ui";

type SiteProps = {
  locale: Locale;
  scenario: ContentScenario;
  pageKey: ContentPageKey;
  invalidPage?: boolean;
};

type SiteActionId = Extract<
  ContentActionId,
  "save_content_draft" | "preview_content_draft" | "publish_content_draft"
>;

type ReasonEntry = {
  reasonCode: ContentReasonCode | "";
  reason: string;
};

type ReasonMap = Record<SiteActionId, ReasonEntry>;

type FeedbackState = {
  error: ContentError | null;
  success: string | null;
};

type SiteStoreApi = ReturnType<typeof useContentStoreApi>;

const SITE_ACTIONS: readonly SiteActionId[] = [
  "save_content_draft",
  "preview_content_draft",
  "publish_content_draft",
];

const ACTION_LABEL_KEYS: Record<SiteActionId, string> = {
  save_content_draft: "content.site.saveDraft",
  preview_content_draft: "content.site.previewDraft",
  publish_content_draft: "content.site.publishDraft",
};

const ACTION_SUCCESS_KEYS: Record<SiteActionId, string> = {
  save_content_draft: "content.site.saved",
  preview_content_draft: "content.site.previewed",
  publish_content_draft: "content.site.published",
};

const LOCALE_LABEL_KEYS: Record<ContentLocale, string> = {
  en: "content.site.english",
  bn: "content.site.bangla",
};

function initialReasonMap(): ReasonMap {
  function entry(action: SiteActionId): ReasonEntry {
    return {
      reasonCode: CONTENT_ACTION_REASON_CODES[action]?.[0] ?? "other",
      reason: "",
    };
  }
  return {
    save_content_draft: entry("save_content_draft"),
    preview_content_draft: entry("preview_content_draft"),
    publish_content_draft: entry("publish_content_draft"),
  };
}

function RichTextEditorFallback() {
  const t = useTranslations("Admin");
  const tr: ContentT = (key, values) => t(key as never, values as never);
  return (
    <div
      className="min-h-24 animate-pulse rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground"
      aria-busy="true"
    >
      {tr("content.state.loadingTitle")}
    </div>
  );
}

const RichTextEditor = dynamic(
  () => import("./RichTextEditor").then((module) => module.RichTextEditor),
  { ssr: false, loading: () => <RichTextEditorFallback /> },
);

function ContentSiteSkeleton() {
  return <div className="h-64 animate-pulse rounded-xl border bg-muted/30" aria-busy="true" />;
}

function SiteWorkspace({
  locale,
  contentLocale,
  scenario,
  pageKey,
  view,
  publishedPage,
  previewOverlay,
  personaId,
  storeApi,
  feedback,
  onFeedbackChange,
  tr,
}: {
  locale: Locale;
  contentLocale: ContentLocale;
  scenario: ContentScenario;
  pageKey: ContentPageKey;
  view: ContentSiteViewData;
  publishedPage: ContentPage;
  previewOverlay: ContentPreviewOverlay | null;
  personaId: string | null;
  storeApi: SiteStoreApi;
  feedback: FeedbackState;
  onFeedbackChange: (next: FeedbackState) => void;
  tr: ContentT;
}) {
  const draft = view.selectedDraft;
  const published = publishedPage;
  const hasDraft = Boolean(draft) && scenario !== "empty";

  const [title, setTitle] = useState(draft?.title ?? published.title);
  const [bodyHtml, setBodyHtml] = useState(draft?.bodyHtml ?? published.bodyHtml);
  const [blocks, setBlocks] = useState<ContentBlock[]>(() =>
    (draft?.blocks ?? published.blocks).map((block) => ({
      ...block,
      title: { ...block.title },
      body: { ...block.body },
    })),
  );
  const [sections, setSections] = useState<PolicySection[]>(() =>
    (draft?.sections ?? published.sections).map((section) => ({
      ...section,
      heading: { ...section.heading },
    })),
  );
  const [reasons, setReasons] = useState<ReasonMap>(initialReasonMap);

  function setBlockField(index: number, field: "title" | "body", value: string) {
    setBlocks((current) =>
      current.map((block, position) =>
        position === index
          ? { ...block, [field]: { ...block[field], [contentLocale]: value } }
          : block,
      ),
    );
  }

  function moveBlock(index: number, delta: number) {
    setBlocks((current) => {
      const target = index + delta;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      const [moved] = next.splice(index, 1);
      if (!moved) return current;
      next.splice(target, 0, moved);
      return next.map((block, position) => ({ ...block, order: position + 1 }));
    });
  }

  function setSectionField(index: number, field: "heading" | "bodyHtml", value: string) {
    setSections((current) =>
      current.map((section, position) => {
        if (position !== index) return section;
        if (field === "heading") {
          return { ...section, heading: { ...section.heading, [contentLocale]: value } };
        }
        return { ...section, bodyHtml: value };
      }),
    );
  }

  function reasonErrorFor(): string | undefined {
    if (scenario === "validation") return tr("content.validation.reasonRequired");
    const errors = feedback.error?.fieldErrors;
    return (
      translatedFieldError(tr, errors, "reason") ??
      translatedFieldError(tr, errors, "reasonCode")
    );
  }

  function runAction(action: SiteActionId) {
    if (!personaId || !draft) return;
    const entry = reasons[action];
    if (!entry.reasonCode || !reasonCodesForContentAction(action).includes(entry.reasonCode)) {
      onFeedbackChange({
        error: {
          code: "invalid",
          messageKey: "content.validation.reasonRequired",
          fieldErrors: { reasonCode: [tr("content.validation.reasonRequired")] },
        },
        success: null,
      });
      return;
    }

    const currentDraft =
      storeApi.getState().drafts.find((item) => item.draftId === draft.draftId) ?? draft;
    const common = {
      pageKey,
      locale: contentLocale,
      version: currentDraft.version,
      reasonCode: entry.reasonCode,
      reason: entry.reason,
      stale: scenario === "stale",
    };
    const sanitizedSections = sections.map((section) => ({
      ...section,
      bodyHtml: sanitizeRichHtml(section.bodyHtml),
    }));

    if (action === "save_content_draft") {
      const result = storeApi.getState().saveContentDraft(
        {
          ...common,
          title,
          blocks,
          sections: sanitizedSections,
          bodyHtml: sanitizeRichHtml(bodyHtml),
        },
        personaId,
      );
      if (!result.ok) {
        onFeedbackChange({ error: result.error, success: null });
        return;
      }
      onFeedbackChange({ error: null, success: tr(ACTION_SUCCESS_KEYS[action]) });
      return;
    }

    if (action === "preview_content_draft") {
      const result = storeApi.getState().previewContentDraft(common, personaId);
      if (!result.ok) {
        onFeedbackChange({ error: result.error, success: null });
        return;
      }
      storeApi.getState().setPreviewOverlay({
        pageKey,
        locale: contentLocale,
        title,
        bodyHtml: sanitizeRichHtml(bodyHtml),
        publishedAtLabel: draft.updatedAtLabel,
      });
      onFeedbackChange({ error: null, success: tr(ACTION_SUCCESS_KEYS[action]) });
      return;
    }

    const result = storeApi.getState().publishContentDraft(common, personaId);
    if (!result.ok) {
      onFeedbackChange({ error: result.error, success: null });
      return;
    }
    onFeedbackChange({ error: null, success: tr(ACTION_SUCCESS_KEYS[action]) });
  }

  const titleError =
    scenario === "validation"
      ? tr("content.validation.titleRequired")
      : translatedFieldError(tr, feedback.error?.fieldErrors, "title");
  const bodyError =
    scenario === "validation"
      ? tr("content.validation.bodyRequired")
      : translatedFieldError(tr, feedback.error?.fieldErrors, "bodyHtml");

  return (
    <div className="space-y-4">
      <ContentFeedback error={feedback.error} success={feedback.success} />

      {hasDraft && draft ? (
        <>
          <ContentPanel
            title={tr("content.site.title")}
            description={tr("content.site.intro")}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{contentStatus(tr, draft.status)}</Badge>
                <span className="text-xs text-muted-foreground">
                  {tr("content.site.version")} {draft.version}
                </span>
                <span className="text-xs text-muted-foreground">
                  {contentText(draft.updatedAtLabel, locale)}
                </span>
              </div>
            }
          >
            <div className="space-y-4">
              <ContentField
                label={tr("content.site.blockTitle")}
                htmlFor="content-site-title"
                error={titleError}
              >
                <input
                  id="content-site-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                />
              </ContentField>

              <ContentField
                label={tr("content.site.richText")}
                htmlFor="content-site-body"
                hint={tr("content.site.richTextHelp")}
                error={bodyError}
              >
                <div id="content-site-body">
                  <RichTextEditor
                    value={bodyHtml}
                    onChange={setBodyHtml}
                    loadingLabel={tr("content.state.loadingTitle")}
                    placeholderLabel={tr("content.site.richText")}
                  />
                </div>
              </ContentField>

              {draft.kind === "policy" ? (
                <div className="space-y-3">
                  <h3 className="text-sm font-medium">{tr("content.site.sections")}</h3>
                  {sections.map((section, index) => (
                    <div key={section.id} className="space-y-3 rounded-lg border bg-muted/20 p-3">
                      <ContentField
                        label={tr("content.site.blockTitle")}
                        htmlFor={`content-site-section-${section.id}`}
                      >
                        <input
                          id={`content-site-section-${section.id}`}
                          value={section.heading[contentLocale]}
                          onChange={(event) =>
                            setSectionField(index, "heading", event.target.value)
                          }
                          className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                        />
                      </ContentField>
                      <ContentField
                        label={tr("content.site.richText")}
                        htmlFor={`content-site-section-body-${section.id}`}
                        hint={tr("content.site.richTextHelp")}
                      >
                        <textarea
                          id={`content-site-section-body-${section.id}`}
                          value={section.bodyHtml}
                          rows={5}
                          onChange={(event) =>
                            setSectionField(index, "bodyHtml", event.target.value)
                          }
                          className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                        />
                      </ContentField>
                      <div className="space-y-1">
                        <p className="text-xs font-medium">{tr("content.site.preview")}</p>
                        <ContentRichHtml html={section.bodyHtml} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </ContentPanel>

          <ContentPanel
            title={tr("content.site.blockEditor")}
            description={tr("content.site.blockEditorHelp")}
          >
            {blocks.length ? (
              <ol className="space-y-3">
                {blocks.map((block, index) => (
                  <li key={block.id} className="space-y-3 rounded-lg border bg-muted/20 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{tr(`content.block.${block.kind}`)}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {tr("content.site.blocksOrder")} {block.order}
                        </span>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          aria-label={tr("content.site.moveUp")}
                          disabled={index === 0}
                          onClick={() => moveBlock(index, -1)}
                        >
                          <ArrowUp aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          aria-label={tr("content.site.moveDown")}
                          disabled={index === blocks.length - 1}
                          onClick={() => moveBlock(index, 1)}
                        >
                          <ArrowDown aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                    <ContentField
                      label={tr("content.site.blockTitle")}
                      htmlFor={`content-site-block-title-${block.id}`}
                    >
                      <input
                        id={`content-site-block-title-${block.id}`}
                        value={block.title[contentLocale]}
                        onChange={(event) => setBlockField(index, "title", event.target.value)}
                        className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                      />
                    </ContentField>
                    <ContentField
                      label={tr("content.site.blockBody")}
                      htmlFor={`content-site-block-body-${block.id}`}
                    >
                      <textarea
                        id={`content-site-block-body-${block.id}`}
                        value={block.body[contentLocale]}
                        rows={3}
                        onChange={(event) => setBlockField(index, "body", event.target.value)}
                        className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                      />
                    </ContentField>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">{tr("content.state.emptyMessage")}</p>
            )}
          </ContentPanel>

          <ContentPanel
            title={tr("content.common.actions")}
            description={tr("content.site.publishRequiresBoth")}
          >
            <div className="space-y-3">
              {SITE_ACTIONS.map((action) => (
                <div key={action} className="space-y-3 rounded-lg border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">{contentAction(tr, action)}</p>
                    <ContentActionButton
                      action={action}
                      variant={action === "publish_content_draft" ? "default" : "outline"}
                      size="sm"
                      disabled={!draft}
                      onClick={() => runAction(action)}
                    >
                      {tr(ACTION_LABEL_KEYS[action])}
                    </ContentActionButton>
                  </div>
                  <ContentReasonFields
                    action={action}
                    reasonCode={reasons[action].reasonCode}
                    reason={reasons[action].reason}
                    onReasonCodeChange={(reasonCode) =>
                      setReasons((current) => ({
                        ...current,
                        [action]: { ...current[action], reasonCode },
                      }))
                    }
                    onReasonChange={(reason) =>
                      setReasons((current) => ({
                        ...current,
                        [action]: { ...current[action], reason },
                      }))
                    }
                    reasonError={reasonErrorFor()}
                    idPrefix={`content-site-${action}`}
                  />
                </div>
              ))}
            </div>
          </ContentPanel>
        </>
      ) : (
        <ContentPanel title={tr("content.site.title")} description={tr("content.site.noDraft")}>
          <p className="text-sm text-muted-foreground">{tr("content.site.noDraft")}</p>
        </ContentPanel>
      )}

      <ContentPanel title={tr("content.site.preview")} description={tr("content.preview.localOnly")}>
        {previewOverlay?.pageKey === pageKey &&
        previewOverlay.locale === contentLocale ? (
          <div className="mb-4 space-y-2 rounded-lg border bg-muted/30 p-3">
            <p className="text-xs font-medium">
              {tr("content.preview.publishedOverlay")} ·{" "}
              {contentText(previewOverlay.publishedAtLabel, locale)}
            </p>
            <ContentRichHtml html={previewOverlay.bodyHtml} />
            <p className="text-xs text-muted-foreground">{tr("content.preview.staticFixture")}</p>
          </div>
        ) : null}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <h3 className="text-sm font-medium">{tr("content.site.publishedPreview")}</h3>
            <p className="text-xs text-muted-foreground">
              {published.title} · {contentText(published.publishedAtLabel, locale)}
            </p>
            <p className="text-xs font-medium">{tr("content.preview.bodyTitle")}</p>
            <ContentRichHtml html={published.bodyHtml} />
            {published.sections.length ? (
              <div className="space-y-2">
                <p className="text-xs font-medium">{tr("content.preview.sectionsTitle")}</p>
                {published.sections.map((section) => (
                  <div key={section.id} className="space-y-1">
                    <p className="text-xs font-medium">{section.heading[contentLocale]}</p>
                    <ContentRichHtml html={section.bodyHtml} />
                  </div>
                ))}
              </div>
            ) : null}
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium">{tr("content.site.draftPreview")}</h3>
            <p className="text-xs text-muted-foreground">{title}</p>
            <p className="text-xs font-medium">{tr("content.site.bodyPreview")}</p>
            <ContentRichHtml html={sanitizeRichHtml(bodyHtml)} />
            {sections.length ? (
              <div className="space-y-2">
                <p className="text-xs font-medium">{tr("content.preview.sectionsTitle")}</p>
                {sections.map((section) => (
                  <div key={section.id} className="space-y-1">
                    <p className="text-xs font-medium">{section.heading[contentLocale]}</p>
                    <ContentRichHtml html={sanitizeRichHtml(section.bodyHtml)} />
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </ContentPanel>
    </div>
  );
}

export function ContentSiteView({
  locale,
  scenario,
  pageKey,
  invalidPage = false,
}: SiteProps) {
  const t = useTranslations("Admin");
  const tr: ContentT = (key, values) => t(key as never, values as never);
  const ready = useContentReady();
  const state = useContentStoreState();
  const storeApi = useContentStoreApi();
  const personaId = useContentPersonaId();
  const [selectedPageKey, setSelectedPageKey] = useState<ContentPageKey>(pageKey);
  const [contentLocale, setContentLocale] = useState<ContentLocale>("en");
  const [feedback, setFeedback] = useState<FeedbackState>({ error: null, success: null });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedPageKey(pageKey);
    setFeedback({ error: null, success: null });
  }, [pageKey]);

  const currentScenario: ContentScenario = invalidPage ? "not_found" : scenario;

  if (!ready || scenario === "loading") return <ContentSiteSkeleton />;

  const localePages = state.pages.filter((page) => page.locale === contentLocale);
  const pagesByKey = new Map(localePages.map((page) => [page.pageKey, page]));
  const view = buildSiteViewData(state, selectedPageKey, contentLocale);
  const slug = contentPreviewSlug(state.pages, selectedPageKey);
  const gateScenario: ContentScenario = currentScenario === "empty" ? "default" : currentScenario;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={contentHref(locale)}
          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          {tr("content.common.backToHub")}
        </Link>
        {slug ? (
          <Link
            href={withLocale(locale, slug)}
            className="inline-flex items-center gap-1 text-xs font-medium underline underline-offset-4"
          >
            {tr("content.site.publishedPreview")}
            <ExternalLink className="size-3" aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      <ContentPageHeader
        eyebrow={tr("content.area.site.title")}
        title={tr("content.site.title")}
        intro={tr("content.site.intro")}
        actions={
          <Badge variant="secondary">{tr("content.prototypeBadge")}</Badge>
        }
      />

      <ContentPrototypeNote t={tr} />
      <ContentStateBanner scenario={currentScenario} t={tr} />

      <ContentPersonaGate locale={locale} area="site" scenario={currentScenario}>
        <ContentScenarioGate scenario={gateScenario} t={tr}>
          {currentScenario === "not_found" ? null : (
            <div className="space-y-4">
              <ContentPanel
                title={tr("content.site.pagePicker")}
                description={tr("content.site.localeTabs")}
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2" role="group" aria-label={tr("content.site.localeTabs")}>
                    {CONTENT_LOCALES.map((code) => (
                      <Button
                        key={code}
                        type="button"
                        variant={contentLocale === code ? "default" : "outline"}
                        size="sm"
                        aria-pressed={contentLocale === code}
                        onClick={() => {
                          setContentLocale(code);
                          setFeedback({ error: null, success: null });
                        }}
                      >
                        {tr(LOCALE_LABEL_KEYS[code])}
                      </Button>
                    ))}
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="content-site-page" className="block text-xs font-medium">
                      {tr("content.site.pagePicker")}
                    </label>
                    <select
                      id="content-site-page"
                      value={selectedPageKey}
                      onChange={(event) => {
                        setSelectedPageKey(event.target.value as ContentPageKey);
                        setFeedback({ error: null, success: null });
                      }}
                      className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                    >
                      {CONTENT_PAGE_KEYS.map((key) => (
                        <option key={key} value={key}>
                          {pagesByKey.get(key)?.title ?? tr("content.errors.invalidPage")}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </ContentPanel>

              {view?.selectedPage ? (
                <SiteWorkspace
                  key={`${selectedPageKey}:${contentLocale}:${view.selectedDraft?.draftId ?? "none"}:${view.selectedDraft?.version ?? 0}:${scenario}`}
                  locale={locale}
                  contentLocale={contentLocale}
                  scenario={scenario}
                  pageKey={selectedPageKey}
                  view={view}
                  publishedPage={view.selectedPage}
                  previewOverlay={state.previewOverlay}
                  personaId={personaId}
                  storeApi={storeApi}
                  feedback={feedback}
                  onFeedbackChange={setFeedback}
                  tr={tr}
                />
              ) : (
                <ContentPanel title={tr("content.site.title")} description={tr("content.errors.invalidPage")}>
                  <p className="text-sm text-muted-foreground">{tr("content.errors.invalidPage")}</p>
                </ContentPanel>
              )}

              <ContentPanel
                title={tr("content.activity.title")}
                description={tr("content.hub.activityIntro")}
              >
                <ContentActivityList
                  events={state.activity.filter((event) => event.entityType === "content")}
                  locale={locale}
                  t={tr}
                  limit={6}
                />
              </ContentPanel>
            </div>
          )}
        </ContentScenarioGate>
      </ContentPersonaGate>
    </div>
  );
}
