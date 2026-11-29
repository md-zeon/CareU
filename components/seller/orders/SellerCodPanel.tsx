"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { CardContent, CardHeader, CardShell } from "@/components/storefront/primitives";
import { InlineHint } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import type { MockSellerShipmentDetail } from "@/lib/mock/orders";
import { getSellerCodStatus, SELLER_COD_STATUSES } from "@/lib/mock/seller";
import { formatOrderMoney, shipmentHref, statusBadgeVariant, type OrdersTranslator } from "./orders-helpers";

export function SellerCodPanel({
  locale,
  detail,
  tr,
  cod,
}: {
  locale: Locale;
  detail: MockSellerShipmentDetail;
  tr: OrdersTranslator;
  cod?: string | string[] | null;
}) {
  const collection = detail.codViews[0] ?? null;
  const preview = getSellerCodStatus(cod, collection?.collectionStatus ?? "pending");

  return (
    <div className="space-y-4">
      <CardShell className="border-primary/30 bg-primary/5">
        <CardHeader className="space-y-2">
          <Badge variant="outline">{tr("cod.eyebrow")}</Badge>
          <h2 className="text-base font-semibold">{tr("cod.ownershipTitle")}</h2>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed">{tr("cod.ownershipBody")}</p>
        </CardContent>
      </CardShell>

      <CardShell>
        <CardHeader className="space-y-2">
          <h2 className="text-base font-semibold">{tr("cod.title")}</h2>
          <p className="text-sm text-muted-foreground">{tr("cod.intro")}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {collection ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {tr("cod.currentLabel")}
                </p>
                <Badge variant={statusBadgeVariant(collection.collectionStatus)}>
                  {tr(`cod.statusLabels.${collection.collectionStatus}`)}
                </Badge>
              </div>
              <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {tr("cod.amountLabel")}
                </p>
                <p className="text-sm font-medium">{formatOrderMoney(collection.amountBdt, locale)}</p>
              </div>
              <div className="space-y-1 rounded-xl border bg-muted/30 p-3 sm:col-span-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {tr("cod.notesLabel")}
                </p>
                <p className="text-sm leading-relaxed">
                  {collection.notes ? (locale === "bn" ? collection.notes.bn : collection.notes.en) : tr("cod.noCollection")}
                </p>
              </div>
            </div>
          ) : (
            <InlineHint>{tr("cod.noCollection")}</InlineHint>
          )}

          <div className="space-y-2">
            <p className="text-sm font-medium">{tr("cod.statusPreviewLabel")}</p>
            <p className="text-sm text-muted-foreground">{tr("cod.statusPreviewNote")}</p>
            <div className="flex flex-wrap gap-2">
              {SELLER_COD_STATUSES.map((status) => {
                const href = shipmentHref(locale, detail.shipment.id, { view: "cod", cod: status });
                return (
                  <Link
                    key={status}
                    href={href}
                    aria-current={preview === status ? "page" : undefined}
                    className={buttonVariants({ variant: preview === status ? "default" : "outline", size: "sm" })}
                  >
                    {tr(`cod.statusLabels.${status}`)}
                  </Link>
                );
              })}
            </div>
            <p className="text-sm">
              {tr("cod.currentLabel")}: {tr(`cod.statusLabels.${preview}`)}
            </p>
          </div>

          <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
            <p className="text-sm font-medium">{tr("cod.pendingPolicyTitle")}</p>
            <p className="text-sm text-muted-foreground">{tr("cod.pendingPolicyBody")}</p>
            <p className="text-sm text-muted-foreground">{tr("cod.returnNote")}</p>
          </div>
        </CardContent>
      </CardShell>
    </div>
  );
}
