"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { CardContent, CardHeader, CardShell, ListShell, ListItem } from "@/components/storefront/primitives";
import { InlineHint } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import type { MockSellerShipmentDetail } from "@/lib/mock/orders";
import { getSellerPartialAction, SELLER_PARTIAL_ACTIONS } from "@/lib/mock/seller";
import { formatOrderMoney, shipmentHref, type OrdersTranslator } from "./orders-helpers";

export function SellerPartialPanel({
  locale,
  detail,
  tr,
  partial,
}: {
  locale: Locale;
  detail: MockSellerShipmentDetail;
  tr: OrdersTranslator;
  partial?: string | string[] | null;
}) {
  const action = getSellerPartialAction(partial);

  return (
    <CardShell>
      <CardHeader className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{tr("partial.policyBadge")}</Badge>
          <Badge variant="outline">{tr("partial.readOnlyBadge")}</Badge>
        </div>
        <h2 className="text-base font-semibold">{tr("partial.title")}</h2>
        <p className="text-sm text-muted-foreground">{tr("partial.intro")}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <nav aria-label={tr("partial.eyebrow")} className="flex flex-wrap gap-2">
          {SELLER_PARTIAL_ACTIONS.map((item) => (
            <Link
              key={item}
              href={shipmentHref(locale, detail.shipment.id, { view: "partial", partial: item })}
              aria-current={action === item ? "page" : undefined}
              className={buttonVariants({ variant: action === item ? "default" : "outline", size: "sm" })}
            >
              {tr(`partial.actionLabels.${item}`)}
            </Link>
          ))}
        </nav>

        <div className="space-y-2 rounded-xl border bg-muted/30 p-4">
          <p className="text-sm font-medium">{tr(`partial.actionLabels.${action}`)}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">{tr(`partial.actionBodies.${action}`)}</p>
          <InlineHint>{tr("partial.policyNote")}</InlineHint>
          <InlineHint>{tr("partial.scopeNote")}</InlineHint>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold">{tr("orders.itemsTitle")}</h3>
          <ListShell>
            {detail.items.map((item) => (
              <ListItem key={item.id}>
                <div className="min-w-0 space-y-1">
                  <p className="font-medium">{locale === "bn" ? item.titleSnapshot.bn : item.titleSnapshot.en}</p>
                  <p className="text-sm text-muted-foreground">
                    {tr("orders.quantityLabel")}: {item.quantity} · {tr("orders.unitPriceLabel")}:{" "}
                    {formatOrderMoney(item.unitPriceBdt, locale)}
                  </p>
                </div>
                <p className="text-sm font-medium">{formatOrderMoney(item.lineTotalBdt, locale)}</p>
              </ListItem>
            ))}
          </ListShell>
        </div>
      </CardContent>
    </CardShell>
  );
}
