"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { pickText } from "@/components/storefront/home/home-utils";
import { CardContent, CardHeader, CardShell } from "@/components/storefront/primitives";
import { InlineHint, SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import { mockOrders } from "@/lib/mock/orders";
import { getMockCodViewsForShop, getSellerScenario } from "@/lib/mock/seller";
import { useSellerShopId } from "@/lib/store/seller/shop-hooks";
import { SellerPageHeader } from "../SellerShell";
import { SellerScenarioState } from "../SellerScenarioState";
import { formatSellerMoney, statusVariant, type SellerTranslator } from "./money-helpers";

export function SellerCodStatusView({
  locale,
  scenario,
}: {
  locale: Locale;
  scenario?: string | string[] | null;
}) {
  const t = useTranslations("Seller");
  const tr: SellerTranslator = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const shopId = useSellerShopId();
  const [errorDismissed, setErrorDismissed] = useState(false);
  const requestedScenario = getSellerScenario(scenario);
  const activeScenario = errorDismissed && requestedScenario === "error" ? "default" : requestedScenario;
  const result = shopId && activeScenario !== "loading"
    ? getMockCodViewsForShop(shopId, { scenario: activeScenario })
    : null;
  const rows =
    result && (result.scenario === "default" || result.scenario === "success") ? result.data : [];

  const header = (
    <SellerPageHeader
      eyebrow={tr("sellerCod.eyebrow")}
      title={tr("sellerCod.title")}
      description={tr("sellerCod.intro")}
    />
  );

  if (!shopId || activeScenario === "loading") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="loading" rows={5} />
      </div>
    );
  }

  if (activeScenario === "error") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="error" rows={5} onRetry={() => setErrorDismissed(true)} />
      </div>
    );
  }

  if (activeScenario === "empty" || rows.length === 0) {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="empty" rows={5} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}
      {activeScenario === "success" ? (
        <SuccessState title={tr("states.successTitle")} message={tr("states.successMessage")} />
      ) : null}

      <CardShell className="border-primary/30 bg-primary/5">
        <CardHeader className="space-y-2">
          <Badge variant="outline">{tr("sellerCod.readOnlyBadge")}</Badge>
          <h2 className="text-base font-semibold">{tr("sellerCod.ownershipTitle")}</h2>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed">{tr("sellerCod.ownershipBody")}</p>
        </CardContent>
      </CardShell>

      <CardShell>
        <CardHeader className="space-y-1">
          <h2 className="text-base font-semibold">{tr("sellerCod.recordsTitle")}</h2>
          <p className="text-sm text-muted-foreground">{tr("sellerCod.recordsIntro")}</p>
        </CardHeader>
        <CardContent className="space-y-3">
          {rows.map((item) => {
            const order = item.orderId ? mockOrders.find((entry) => entry.id === item.orderId) : null;
            return (
              <div key={item.id} className="space-y-2 rounded-xl border bg-muted/30 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{order?.orderNumber ?? item.orderId ?? tr("sellerCod.noOrderContext")}</p>
                  <Badge variant={statusVariant(item.collectionStatus)}>
                    {tr(`sellerCod.statusLabels.${item.collectionStatus}`)}
                  </Badge>
                </div>
                <p className="text-sm">
                  <span className="text-muted-foreground">{tr("sellerCod.amountLabel")}: </span>
                  <span className="font-medium">{formatSellerMoney(item.amountBdt, locale)}</span>
                </p>
                <p className="text-sm">
                  <span className="text-muted-foreground">{tr("sellerCod.notesLabel")}: </span>
                  {item.notes ? pickText(item.notes, locale) : tr("sellerCod.noNote")}
                </p>
                {item.collectionStatus === "discrepancy" ? (
                  <div className="space-y-1 rounded-xl border bg-background/60 p-3">
                    <p className="text-sm font-medium">{tr("sellerCod.noDebtTitle")}</p>
                    <p className="text-sm text-muted-foreground">{tr("sellerCod.noDebtBody")}</p>
                  </div>
                ) : null}
              </div>
            );
          })}
          <InlineHint>{tr("sellerCod.readOnlyNote")}</InlineHint>
        </CardContent>
      </CardShell>
    </div>
  );
}
