"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { pickText, withLocale } from "@/components/storefront/home/home-utils";
import { CardContent, CardHeader, CardShell, ListShell, ListItem } from "@/components/storefront/primitives";
import { InlineHint, SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import { formatAccountDate } from "@/lib/mock/account";
import { getMockSellerShipmentById } from "@/lib/mock/orders";
import {
  getSellerScenario,
  getSellerShipmentView,
  SELLER_SHIPMENT_VIEWS,
} from "@/lib/mock/seller";
import {
  useSellerShipmentHistory,
  useSellerShipmentStep,
} from "@/lib/store/seller/fulfillment-hooks";
import type { FulfillmentHistoryEntry } from "@/lib/store/seller/fulfillment-types";
import { useSellerPersonaId } from "@/lib/store/seller/hooks";
import { useSellerShopAccess, useSellerShopId } from "@/lib/store/seller/shop-hooks";
import { SellerPageHeader } from "../SellerShell";
import { SellerNotFoundState, SellerScenarioState } from "../SellerScenarioState";
import { SellerCodPanel } from "./SellerCodPanel";
import { SellerDeliveryPanel } from "./SellerDeliveryPanel";
import { SellerFulfillmentPanel } from "./SellerFulfillmentPanel";
import { formatOrderMoney, shipmentHref, statusBadgeVariant, type OrdersTranslator } from "./orders-helpers";
import { SellerPartialPanel } from "./SellerPartialPanel";
import { SellerProofPanel } from "./SellerProofPanel";

export function SellerShipmentDetailView({
  locale,
  shipmentId,
  scenario,
  view,
  cod,
  partial,
}: {
  locale: Locale;
  shipmentId: string;
  scenario?: string | string[] | null;
  view?: string | string[] | null;
  cod?: string | string[] | null;
  partial?: string | string[] | null;
}) {
  const t = useTranslations("Seller");
  const tr: OrdersTranslator = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const shopId = useSellerShopId();
  const personaId = useSellerPersonaId();
  const access = useSellerShopAccess();
  const [errorDismissed, setErrorDismissed] = useState(false);
  const requestedScenario = getSellerScenario(scenario);
  const activeScenario = errorDismissed && requestedScenario === "error" ? "default" : requestedScenario;
  const activeView = getSellerShipmentView(view);
  const result = shopId
    ? getMockSellerShipmentById(shipmentId, {
        shopId,
        scenario: activeScenario,
      })
    : null;
  const detail = result && (result.scenario === "default" || result.scenario === "success") ? result.data : null;
  const currentStep = useSellerShipmentStep(shipmentId, detail?.shipment.status ?? "pending");
  const simulatedHistory = useSellerShipmentHistory(shipmentId, []);
  const history: FulfillmentHistoryEntry[] = [
    ...(detail?.shipment.statusHistory ?? []),
    ...simulatedHistory,
  ];

  const header = (
    <SellerPageHeader
      eyebrow={tr("orders.detailEyebrow")}
      title={tr("orders.detailTitle")}
      description={tr("orders.detailIntro")}
      actions={
        <Link href={withLocale(locale, "/seller/orders")} className={buttonVariants({ variant: "outline", size: "sm" })}>
          {tr("orders.backToList")}
        </Link>
      }
    />
  );

  if (!shopId || !personaId || activeScenario === "loading" || activeScenario === "error") {
    return (
      <div className="space-y-6">
        {header}
        {activeScenario === "error" ? (
          <SellerScenarioState scenario="error" rows={6} onRetry={() => setErrorDismissed(true)} />
        ) : (
          <SellerScenarioState scenario="loading" rows={6} />
        )}
      </div>
    );
  }

  if (activeScenario === "empty") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="empty" rows={5} />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="space-y-6">
        {header}
        <SellerNotFoundState />
      </div>
    );
  }

  const scenarioParam = requestedScenario === "default" ? undefined : requestedScenario;
  const deliveryLabel = detail.shipment.deliveryManagedBy ?? "seller";

  const tabs = (
    <nav aria-label={tr("orders.title")} className="flex flex-wrap gap-2">
      {SELLER_SHIPMENT_VIEWS.map((item) => (
        <Link
          key={item}
          href={shipmentHref(locale, detail.shipment.id, { view: item, scenario: scenarioParam })}
          aria-current={activeView === item ? "page" : undefined}
          className={buttonVariants({ variant: activeView === item ? "default" : "outline", size: "sm" })}
        >
          {tr(`orders.tabs.${item}`)}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="space-y-6">
      {header}
      {access === "first_party" ? <p className="text-sm text-muted-foreground">{tr("firstPartyNote")}</p> : null}
      {activeScenario === "success" ? (
        <SuccessState title={tr("orders.successTitle")} message={tr("orders.successMessage")} />
      ) : null}
      {tabs}

      <CardShell>
        <CardHeader className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{detail.order.orderNumber}</h2>
            <Badge variant={statusBadgeVariant(currentStep)}>
              {tr(`fulfillment.stepLabels.${currentStep}`)}
            </Badge>
            <Badge variant="outline">{tr(`orders.deliveryLabels.${deliveryLabel}`)}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {tr("orders.shipmentLabel")}: {detail.shipment.id} · {tr("orders.placedAtLabel")}:{" "}
            {formatAccountDate(detail.order.placedAt, locale)}
          </p>
        </CardHeader>
      </CardShell>

      {activeView === "fulfillment" ? (
        <SellerFulfillmentPanel
          locale={locale}
          detail={detail}
          tr={tr}
          currentStep={currentStep}
          history={history}
        />
      ) : null}
      {activeView === "delivery" ? <SellerDeliveryPanel locale={locale} detail={detail} tr={tr} /> : null}
      {activeView === "proof" ? (
        <SellerProofPanel
          key={`${personaId}-${detail.shipment.id}`}
          locale={locale}
          detail={detail}
          tr={tr}
        />
      ) : null}
      {activeView === "cod" ? <SellerCodPanel locale={locale} detail={detail} tr={tr} cod={cod} /> : null}
      {activeView === "partial" ? (
        <SellerPartialPanel locale={locale} detail={detail} tr={tr} partial={partial} />
      ) : null}

      {activeView === "overview" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <CardShell>
            <CardHeader>
              <h2 className="text-base font-semibold">{tr("orders.contextTitle")}</h2>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">{tr("orders.orderNumberLabel")}</span>
                <span className="font-medium">{detail.order.orderNumber}</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">{tr("orders.orderStatusLabel")}</span>
                <Badge variant="outline">
                  {tr(`orders.overallStatusLabels.${detail.order.overallStatus}`)}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">{tr("orders.paymentStatusLabel")}</span>
                <Badge variant={statusBadgeVariant(detail.payment?.status ?? "none")}>
                  {tr(`orders.paymentLabels.${detail.payment?.status ?? "none"}`)}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">{tr("orders.fulfillmentStatusLabel")}</span>
                <Badge variant={statusBadgeVariant(currentStep)}>
                  {tr(`fulfillment.stepLabels.${currentStep}`)}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">{tr("orders.paymentColumn")}</span>
                <span className="font-medium">{tr(`orders.paymentMethods.${detail.order.paymentMethod}`)}</span>
              </div>
              {detail.payment?.reference ? (
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">{tr("orders.paymentReferenceLabel")}</span>
                  <span className="font-medium">{detail.payment.reference}</span>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">{tr("orders.deliveryFeeColumn")}</span>
                <span className="font-medium">{formatOrderMoney(detail.shipment.deliveryFeeBdt, locale)}</span>
              </div>
              <InlineHint>{tr("orders.snapshotNote")}</InlineHint>
            </CardContent>
          </CardShell>

          <CardShell>
            <CardHeader>
              <h2 className="text-base font-semibold">{tr("orders.itemsTitle")}</h2>
            </CardHeader>
            <CardContent>
              <ListShell>
                {detail.items.map((item) => (
                  <ListItem key={item.id}>
                    <div className="min-w-0 space-y-1">
                      <p className="font-medium">{pickText(item.titleSnapshot, locale)}</p>
                      <p className="text-sm text-muted-foreground">
                        {tr("orders.quantityLabel")}: {item.quantity} · {tr("orders.unitPriceLabel")}:{" "}
                        {formatOrderMoney(item.unitPriceBdt, locale)}
                      </p>
                    </div>
                    <p className="text-sm font-medium">{formatOrderMoney(item.lineTotalBdt, locale)}</p>
                  </ListItem>
                ))}
              </ListShell>
            </CardContent>
          </CardShell>

          <CardShell className="lg:col-span-2">
            <CardHeader>
              <h2 className="text-base font-semibold">{tr("orders.historyTitle")}</h2>
            </CardHeader>
            <CardContent>
              {history.length === 0 ? (
                <InlineHint>{tr("orders.noHistory")}</InlineHint>
              ) : (
                <ol className="space-y-3">
                  {history.map((entry, index) => (
                    <li key={`${entry.status}-${entry.at}-${index}`} className="flex flex-wrap items-center gap-2 border-l-2 pl-3">
                      <Badge variant={statusBadgeVariant(entry.status)}>
                        {tr(`fulfillment.stepLabels.${entry.status}`)}
                      </Badge>
                      <span className="text-sm text-muted-foreground">{formatAccountDate(entry.at, locale)}</span>
                      {entry.note ? (
                        <span className="text-sm">{locale === "bn" ? entry.note.bn : entry.note.en}</span>
                      ) : null}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </CardShell>
        </div>
      ) : null}
    </div>
  );
}
