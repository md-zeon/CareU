"use client";

import type { Locale } from "@/lib/i18n/routing";
import type { MockMediaPlaceholder } from "@/lib/mock/catalog";
import { pickText } from "@/components/storefront/home/home-utils";
import { CardContent, CardHeader, CardShell, ResponsiveGrid } from "@/components/storefront/primitives";
import { FormField, InlineHint } from "@/components/storefront/primitives";
import type { CatalogTranslator } from "./catalog-helpers";

export function MediaPlaceholderGrid({
  locale,
  placeholders,
  altText,
  readOnly,
  tr,
  onAltTextChange,
}: {
  locale: Locale;
  placeholders: MockMediaPlaceholder[];
  altText: Record<string, string>;
  readOnly: boolean;
  tr: CatalogTranslator;
  onAltTextChange?: (id: string, value: string) => void;
}) {
  return (
    <CardShell>
      <CardHeader className="space-y-1">
        <h3 className="text-base font-semibold">{tr("catalog.mediaTitle")}</h3>
        <p className="text-sm text-muted-foreground">{tr("catalog.mediaIntro")}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {placeholders.length === 0 ? (
          <InlineHint>{tr("catalog.mediaEmpty")}</InlineHint>
        ) : (
          <ResponsiveGrid>
            {placeholders.map((placeholder) => {
              const id = `media-alt-${placeholder.id}`;
              return (
                <div key={placeholder.id} className="space-y-3 rounded-xl border bg-muted/20 p-3">
                  <div className="flex size-20 items-center justify-center rounded-lg border border-dashed bg-muted text-xs text-muted-foreground" aria-hidden="true">
                    {tr(`catalog.slotLabels.${placeholder.slot}`)}
                  </div>
                  <p className="text-sm font-medium">{pickText(placeholder.label, locale)}</p>
                  {readOnly ? (
                    <div className="space-y-1">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        {tr("catalog.mediaAltLabel")}
                      </p>
                      <p className="text-sm">{altText[placeholder.id] ?? ""}</p>
                    </div>
                  ) : (
                    <FormField
                      label={tr("catalog.mediaAltLabel")}
                      htmlFor={id}
                    >
                      <input
                        id={id}
                        value={altText[placeholder.id] ?? ""}
                        onChange={(event) => onAltTextChange?.(placeholder.id, event.target.value)}
                        className="h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                      />
                    </FormField>
                  )}
                </div>
              );
            })}
          </ResponsiveGrid>
        )}
        <InlineHint>{tr("catalog.noUploadNote")}</InlineHint>
      </CardContent>
    </CardShell>
  );
}
