"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { pickText } from "@/components/storefront/home/home-utils";
import { CardContent, CardHeader, CardShell } from "@/components/storefront/primitives";
import { InlineHint, SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import { formatAccountDate } from "@/lib/mock/account";
import type { MockSellerShipmentDetail } from "@/lib/mock/orders";
import { getMockDeliveryAssignmentsForShipment } from "@/lib/mock/platform";
import {
  useSellerFulfillmentActions,
  useSellerFulfillmentReady,
  useSellerShipmentAssignment,
} from "@/lib/store/seller/fulfillment-hooks";
import type { FulfillmentAssigneeKey } from "@/lib/store/seller/fulfillment-types";
import { useSellerPersonaId } from "@/lib/store/seller/hooks";
import { useSellerShopId } from "@/lib/store/seller/shop-hooks";
import type { OrdersTranslator } from "./orders-helpers";

export function SellerDeliveryPanel({
  locale,
  detail,
  tr,
}: {
  locale: Locale;
  detail: MockSellerShipmentDetail;
  tr: OrdersTranslator;
}) {
  const ready = useSellerFulfillmentReady();
  const personaId = useSellerPersonaId();
  const shopId = useSellerShopId();
  const { assignDelivery } = useSellerFulfillmentActions();
  const storedAssignment = useSellerShipmentAssignment(detail.shipment.id);
  const [failure, setFailure] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const fixtureAssignment = getMockDeliveryAssignmentsForShipment(detail.shipment.id)[0] ?? null;
  const managedBy = detail.shipment.deliveryManagedBy ?? "seller";
  const isCareUManaged = managedBy === "careu";
  const displayedAssignment = storedAssignment
    ? {
        label: pickText(storedAssignment.assigneeLabel, locale),
        status: "assigned",
        scheduledAt: storedAssignment.scheduledAt,
        updatedAt: storedAssignment.updatedAt,
      }
    : fixtureAssignment
      ? {
          label: pickText(fixtureAssignment.assigneeLabel, locale),
          status: fixtureAssignment.status,
          scheduledAt: fixtureAssignment.scheduledAt,
          updatedAt: fixtureAssignment.updatedAt,
        }
      : null;

  const assign = (assigneeKey: FulfillmentAssigneeKey) => {
    if (!personaId || !shopId) return;
    setFailure(null);
    setSuccess(false);
    const result = assignDelivery(personaId, detail.shipment.id, assigneeKey);
    if (!result.ok) {
      setFailure(tr(result.error.messageKey));
      return;
    }
    setSuccess(true);
  };

  return (
    <CardShell>
      <CardHeader className="space-y-2">
        <h2 className="text-base font-semibold">{tr("delivery.title")}</h2>
        <p className="text-sm text-muted-foreground">{tr("delivery.intro")}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {tr("delivery.managementLabel")}
            </p>
            <Badge variant="outline">{tr(`orders.deliveryLabels.${managedBy}`)}</Badge>
          </div>
          <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {tr("delivery.trackingLabel")}
            </p>
            <p className="text-sm font-medium">
              {detail.shipment.trackingCode ?? tr("delivery.noTracking")}
            </p>
          </div>
          <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {tr("delivery.destinationLabel")}
            </p>
            <p className="text-sm font-medium">
              {pickText(detail.shipment.destinationLabel, locale) || tr("delivery.noDestination")}
            </p>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border p-4">
          <h3 className="text-sm font-semibold">{tr("delivery.assignmentTitle")}</h3>
          {displayedAssignment ? (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{displayedAssignment.label}</span>
                <Badge variant="outline">
                  {tr(`delivery.statusLabels.${displayedAssignment.status}`)}
                </Badge>
              </div>
              {displayedAssignment.scheduledAt ? (
                <p className="text-muted-foreground">
                  {tr("delivery.scheduledLabel")}: {formatAccountDate(displayedAssignment.scheduledAt, locale)}
                </p>
              ) : null}
              <p className="text-muted-foreground">
                {tr("delivery.updatedLabel")}: {formatAccountDate(displayedAssignment.updatedAt, locale)}
              </p>
            </div>
          ) : (
            <InlineHint>{tr("delivery.noAssignment")}</InlineHint>
          )}
        </div>

        {isCareUManaged ? (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={buttonVariants({ variant: "outline", size: "sm" })}
                disabled={!ready || !personaId || !shopId}
                onClick={() => assign("staff")}
              >
                {tr("delivery.assignStaff")}
              </button>
              <button
                type="button"
                className={buttonVariants({ variant: "outline", size: "sm" })}
                disabled={!ready || !personaId || !shopId}
                onClick={() => assign("courier")}
              >
                {tr("delivery.assignCourier")}
              </button>
            </div>
            {failure ? <InlineHint tone="error">{failure}</InlineHint> : null}
            {success ? (
              <SuccessState
                title={tr("delivery.assignedTitle")}
                message={tr("delivery.assignedMessage")}
              />
            ) : null}
            <InlineHint>{tr("delivery.localAssignmentNote")}</InlineHint>
          </div>
        ) : (
          <InlineHint>{tr("delivery.sellerManagedNote")}</InlineHint>
        )}
      </CardContent>
    </CardShell>
  );
}
