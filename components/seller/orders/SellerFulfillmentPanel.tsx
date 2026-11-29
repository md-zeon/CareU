"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { CardContent, CardHeader, CardShell } from "@/components/storefront/primitives";
import { InlineHint, SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import { formatAccountDate } from "@/lib/mock/account";
import type { MockSellerShipmentDetail } from "@/lib/mock/orders";
import {
  FULFILLMENT_STEPS,
  NEXT_FULFILLMENT_STEPS,
  isTerminalStep,
  type FulfillmentHistoryEntry,
  type FulfillmentStep,
} from "@/lib/store/seller/fulfillment-types";
import {
  useSellerFulfillmentActions,
  useSellerFulfillmentReady,
} from "@/lib/store/seller/fulfillment-hooks";
import { useSellerPersonaId } from "@/lib/store/seller/hooks";
import { useSellerShopId } from "@/lib/store/seller/shop-hooks";
import { SellerScenarioState } from "../SellerScenarioState";
import { statusBadgeVariant, type OrdersTranslator } from "./orders-helpers";

export function SellerFulfillmentPanel({
  locale,
  detail,
  tr,
  currentStep,
  history,
}: {
  locale: Locale;
  detail: MockSellerShipmentDetail;
  tr: OrdersTranslator;
  currentStep: FulfillmentStep;
  history: FulfillmentHistoryEntry[];
}) {
  const ready = useSellerFulfillmentReady();
  const personaId = useSellerPersonaId();
  const shopId = useSellerShopId();
  const { advanceStep } = useSellerFulfillmentActions();
  const [previewState, setPreviewState] = useState<{
    shipmentId: string;
    currentStep: FulfillmentStep;
    step: FulfillmentStep;
  } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!ready) {
    return <SellerScenarioState scenario="loading" rows={3} />;
  }

  const preview =
    previewState?.shipmentId === detail.shipment.id && previewState.currentStep === currentStep
      ? previewState.step
      : null;
  const visibleStep = preview ?? currentStep;
  const nextSteps = NEXT_FULFILLMENT_STEPS[currentStep] ?? [];
  const disabled = !personaId || !shopId;

  const advance = (step: FulfillmentStep) => {
    if (!personaId || disabled) return;
    setFailure(null);
    setSuccess(false);
    const result = advanceStep(personaId, detail.shipment.id, step);
    if (!result.ok) {
      setFailure(tr(result.error.messageKey));
      return;
    }
    setSuccess(true);
  };

  return (
    <div className="space-y-4">
      <CardShell>
        <CardHeader className="space-y-2">
          <h2 className="text-base font-semibold">{tr("fulfillment.title")}</h2>
          <p className="text-sm text-muted-foreground">{tr("fulfillment.intro")}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {tr("fulfillment.currentLabel")}
              </p>
              <Badge variant={statusBadgeVariant(visibleStep)}>
                {tr(`fulfillment.stepLabels.${visibleStep}`)}
              </Badge>
            </div>
            <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {tr("fulfillment.fixtureLabel")}
              </p>
              <p className="text-sm font-medium">{tr(`fulfillment.stepLabels.${detail.shipment.status}`)}</p>
            </div>
            <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {tr("orders.paymentStatusLabel")}
              </p>
              <p className="text-sm font-medium">
                {tr(`orders.paymentLabels.${detail.payment?.status ?? "none"}`)}
              </p>
            </div>
          </div>

          {failure ? <InlineHint tone="error">{failure}</InlineHint> : null}
          {success ? (
            <SuccessState
              title={tr("fulfillment.advanceSuccessTitle")}
              message={tr("fulfillment.advanceSuccessMessage")}
            />
          ) : null}

          <div className="space-y-2">
            <p className="text-sm font-medium">{tr("fulfillment.advanceAction")}</p>
            {isTerminalStep(currentStep) ? <InlineHint>{tr("fulfillment.terminalNote")}</InlineHint> : null}
            <div className="flex flex-wrap gap-2">
              {nextSteps.map((step) => (
                <button
                  key={step}
                  type="button"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                  disabled={disabled}
                  onClick={() => advance(step)}
                >
                  {tr(`fulfillment.next.${step}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">{tr("fulfillment.previewLabel")}</p>
            <p className="text-sm text-muted-foreground">{tr("fulfillment.previewNote")}</p>
            <div className="flex flex-wrap gap-2">
              {FULFILLMENT_STEPS.map((step) => (
                <button
                  key={step}
                  type="button"
                  aria-pressed={preview === step}
                  className={buttonVariants({
                    variant: preview === step ? "default" : "outline",
                    size: "sm",
                  })}
                  onClick={() => {
                    setPreviewState({ shipmentId: detail.shipment.id, currentStep, step });
                    setSuccess(false);
                  }}
                >
                  {tr(`fulfillment.stepLabels.${step}`)}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </CardShell>

      <CardShell>
        <CardHeader>
          <h3 className="text-base font-semibold">{tr("fulfillment.historyTitle")}</h3>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <InlineHint>{tr("fulfillment.noHistory")}</InlineHint>
          ) : (
            <ol className="space-y-3">
              {history.map((entry, index) => (
                <li key={`${entry.status}-${entry.at}-${index}`} className="flex flex-col gap-1 border-l-2 pl-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={statusBadgeVariant(entry.status)}>
                      {tr(`fulfillment.stepLabels.${entry.status}`)}
                    </Badge>
                    <span className="text-sm text-muted-foreground">{formatAccountDate(entry.at, locale)}</span>
                  </div>
                  {entry.note ? <p className="text-sm">{locale === "bn" ? entry.note.bn : entry.note.en}</p> : null}
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </CardShell>
    </div>
  );
}
