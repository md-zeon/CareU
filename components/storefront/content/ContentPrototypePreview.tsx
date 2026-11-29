"use client";

/**
 * Route-scoped storefront preview for the admin content prototype. It shares
 * the versioned browser store without adding a global client provider, applies
 * only whitelisted CSS variables, and renders sanitized published copy over
 * the existing public fixture. No metadata, sitemap or backend state changes.
 */

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { CSSProperties, ReactNode } from "react";
import type { Locale } from "@/lib/i18n/routing";
import {
  CONTENT_PAGE_KEYS,
  type ContentPageKey,
} from "@/lib/mock/platform-admin/content";
import { useContentStoreState } from "@/lib/store/admin/content-hooks";
import { ContentStoreProvider } from "@/lib/store/admin/content-provider";
import { sanitizeRichHtml, themePreviewStyle } from "@/lib/store/admin/content-sanitize";

const SLUG_PAGE_KEYS: Record<string, ContentPageKey> = {
  "/": "home",
  "/support": "help",
  "/policies/returns": "returns",
  "/policies/delivery": "delivery",
  "/policies/cash-on-delivery": "cash-on-delivery",
  "/policies/privacy": "privacy",
  "/policies/terms": "terms",
  "/policies/consent": "consent",
};

function pageKeyForPath(pathname: string): ContentPageKey | null {
  const withoutLocale = pathname.replace(/^\/(en|bn)(?=\/|$)/, "") || "/";
  const key = SLUG_PAGE_KEYS[withoutLocale];
  return key && CONTENT_PAGE_KEYS.includes(key) ? key : null;
}

function PreviewOverlay({
  locale,
  pageKey,
}: {
  locale: Locale;
  pageKey: ContentPageKey | null;
}) {
  const t = useTranslations("Admin");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const state = useContentStoreState();
  const overlay = state.previewOverlay;
  const visible = Boolean(
    overlay && pageKey && overlay.pageKey === pageKey && overlay.locale === locale,
  );

  if (!visible || !overlay) return null;

  return (
    <aside className="border-b border-dashed bg-primary/5 px-4 py-3 text-sm" aria-label={tr("content.preview.publishedOverlay")}>
      <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            {tr("content.preview.publishedOverlay")}
          </p>
          <p className="font-medium">{overlay.title}</p>
          <div
            className="prose prose-sm max-w-none dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(overlay.bodyHtml) }}
          />
          <p className="text-xs text-muted-foreground">{tr("content.preview.localOnly")}</p>
          <p className="text-xs text-muted-foreground">{tr("content.preview.staticFixture")}</p>
        </div>
        <button
          type="button"
          onClick={() => state.setPreviewOverlay(null)}
          className="rounded-md border bg-background px-2 py-1 text-xs"
        >
          {tr("content.preview.close")}
        </button>
      </div>
    </aside>
  );
}

function PreviewSurface({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const state = useContentStoreState();
  const style = themePreviewStyle(state.themeSetting.overrides) as CSSProperties;

  return (
    <div style={style} className="flex min-h-dvh flex-col">
      <PreviewOverlay locale={locale} pageKey={pageKeyForPath(pathname)} />
      {children}
    </div>
  );
}

export function ContentPrototypePreview({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  return (
    <ContentStoreProvider managePersona={false}>
      <PreviewSurface locale={locale}>{children}</PreviewSurface>
    </ContentStoreProvider>
  );
}
