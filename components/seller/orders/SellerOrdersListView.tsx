"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { withLocale } from "@/components/storefront/home/home-utils";
import { CardContent, CardHeader, CardShell, ListShell, ListItem } from "@/components/storefront/primitives";
import { SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import { formatAccountDate } from "@/lib/mock/account";
import { getMockSellerShipments } from "@/lib/mock/orders";
import {
  getSellerScenario,
  getSellerShipmentStatus,
  SELLER_SHIPMENT_STATUSES,
} from "@/lib/mock/seller";
import { useSellerShopAccess, useSellerShopId } from "@/lib/store/seller/shop-hooks";
import { SellerPageHeader } from "../SellerShell";
import { SellerScenarioState } from "../SellerScenarioState";
import { formatOrderMoney, statusBadgeVariant, type OrdersTranslator } from "./orders-helpers";

export function SellerOrdersListView({
  locale,
  scenario,
  status,
}: {
  locale: Locale;
  scenario?: string | string[] | null;
  status?: string | string[] | null;
}) {
  const t = useTranslations("Seller");
  const tr: OrdersTranslator = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const shopId = useSellerShopId();
  const access = useSellerShopAccess();
  const [errorDismissed, setErrorDismissed] = useState(false);
  const requestedScenario = getSellerScenario(scenario);
  const activeScenario = errorDismissed && requestedScenario === "error" ? "default" : requestedScenario;
  const activeStatus = getSellerShipmentStatus(status);

  const header = (
    <SellerPageHeader
      eyebrow={tr("orders.eyebrow")}
      title={tr("orders.title")}
      description={tr("orders.intro")}
    />
  );

  const filters = (
    <nav aria-label={tr("orders.filtersTitle")} className="flex flex-wrap gap-2">
      {SELLER_SHIPMENT_STATUSES.map((item) => {
        const href = withLocale(locale, `/seller/orders?status=${item}`);
        const active = item === activeStatus;
        return (
          <Link
            key={item}
            href={href}
            aria-current={active ? "page" : undefined}
            className={buttonVariants({ variant: active ? "default" : "outline", size: "sm" })}
          >
            {tr(`orders.filterLabels.${item}`)}
          </Link>
        );
      })}
    </nav>
  );

  if (!shopId || activeScenario === "loading") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="loading" rows={6} />
      </div>
    );
  }

  if (activeScenario === "error") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="error" rows={6} onRetry={() => setErrorDismissed(true)} />
      </div>
    );
  }

  const scoped = getMockSellerShipments(shopId, { scenario: activeScenario, status: activeStatus });
  const rows = scoped.scenario === "default" || scoped.scenario === "success" ? scoped.data : [];

  return (
    <div className="space-y-6">
      {header}
      {access === "first_party" ? <p className="text-sm text-muted-foreground">{tr("firstPartyNote")}</p> : null}
      {activeScenario === "success" ? (
        <SuccessState title={tr("orders.successTitle")} message={tr("orders.successMessage")} />
      ) : null}
      {filters}
      <p className="text-sm text-muted-foreground">{tr("orders.scopeNote")}</p>

      {activeScenario === "empty" || rows.length === 0 ? (
        <SellerScenarioState scenario="empty" rows={5} />
      ) : (
        <CardShell>
          <CardHeader className="space-y-2">
            <h2 className="text-base font-semibold">{tr("orders.listTitle")}</h2>
            <p className="text-sm text-muted-foreground">
              {rows.length} {tr("orders.countLabel")}
            </p>
          </CardHeader>
          <CardContent>
            <ListShell>
              {rows.map((row) => {
                const deliveryLabel = row.shipment.deliveryManagedBy ?? "seller";
                return (
                  <ListItem key={row.shipment.id}>
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{row.order.orderNumber}</p>
                        <Badge variant={statusBadgeVariant(row.shipment.status)}>
                          {tr(`orders.statusLabels.${row.shipment.status}`)}
                        </Badge>
                        <Badge variant="outline">{tr(`orders.deliveryLabels.${deliveryLabel}`)}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {tr("orders.shipmentLabel")}: {row.shipment.id} · {tr("orders.placedAtLabel")}:{" "}
                        {formatAccountDate(row.order.placedAt, locale)}
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        <span>
                          {tr("orders.paymentColumn")}: {tr(`orders.paymentLabels.${row.paymentStatus ?? "none"}`)}
                        </span>
                        <span>
                          {tr("orders.codColumn")}: {tr(`orders.codLabels.${row.codCollectionStatus ?? "none"}`)}
                        </span>
                        <span>
                          {tr("orders.deliveryFeeColumn")}: {formatOrderMoney(row.shipment.deliveryFeeBdt, locale)}
                        </span>
                      </div>
                    </div>
                    <Link
                      href={withLocale(locale, `/seller/orders/${row.shipment.id}`)}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      {tr("orders.viewShipment")}
                    </Link>
                  </ListItem>
                );
              })}
            </ListShell>
            <p className="mt-4 text-sm text-muted-foreground">{tr("orders.noCodNote")}</p>
          </CardContent>
        </CardShell>
      )}
    </div>
  );
}
