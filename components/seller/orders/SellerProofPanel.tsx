"use client";

import { useState, type FormEvent } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { pickText } from "@/components/storefront/home/home-utils";
import { CardContent, CardHeader, CardShell } from "@/components/storefront/primitives";
import { FormField, InlineHint, SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import { formatAccountDate } from "@/lib/mock/account";
import type { MockSellerShipmentDetail } from "@/lib/mock/orders";
import { getMockDeliveryAssignmentsForShipment } from "@/lib/mock/platform";
import {
  useSellerFulfillmentActions,
  useSellerFulfillmentReady,
  useSellerShipmentAssignment,
  useSellerShipmentProof,
} from "@/lib/store/seller/fulfillment-hooks";
import { useSellerPersonaId } from "@/lib/store/seller/hooks";
import { useSellerShopId } from "@/lib/store/seller/shop-hooks";
import type { OrdersTranslator } from "./orders-helpers";

const checkboxClass =
  "size-4 rounded border border-input bg-transparent accent-primary focus-visible:outline-2 focus-visible:outline-ring";

export function SellerProofPanel({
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
  const { saveProof } = useSellerFulfillmentActions();
  const storedProof = useSellerShipmentProof(detail.shipment.id);
  const storedAssignment = useSellerShipmentAssignment(detail.shipment.id);
  const [recipientName, setRecipientName] = useState(storedProof?.recipientName ?? "");
  const [confirmed, setConfirmed] = useState(storedProof?.confirmed ?? false);
  const [photoPlaceholder, setPhotoPlaceholder] = useState(storedProof?.photoPlaceholder ?? false);
  const [signaturePlaceholder, setSignaturePlaceholder] = useState(storedProof?.signaturePlaceholder ?? false);
  const [failure, setFailure] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const fixtureAssignment = getMockDeliveryAssignmentsForShipment(detail.shipment.id)[0] ?? null;
  const identity = storedAssignment
    ? pickText(storedAssignment.assigneeLabel, locale)
    : fixtureAssignment
      ? pickText(fixtureAssignment.assigneeLabel, locale)
      : tr("proof.unknownIdentity");

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!personaId || !shopId) return;
    setFailure(null);
    setSuccess(false);
    if (!confirmed) {
      setFailure(tr("proof.confirmationRequired"));
      return;
    }
    const result = saveProof(personaId, detail.shipment.id, {
      recipientName,
      confirmed,
      photoPlaceholder,
      signaturePlaceholder,
      updatedAt: new Date().toISOString(),
    });
    if (!result.ok) {
      setFailure(tr(result.error.messageKey));
      return;
    }
    setSuccess(true);
  };

  return (
    <CardShell>
      <CardHeader className="space-y-2">
        <h2 className="text-base font-semibold">{tr("proof.title")}</h2>
        <p className="text-sm text-muted-foreground">{tr("proof.intro")}</p>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" noValidate onSubmit={save}>
          {failure ? <InlineHint tone="error">{failure}</InlineHint> : null}
          {success ? (
            <SuccessState title={tr("proof.savedTitle")} message={tr("proof.savedMessage")} />
          ) : null}

          <FormField
            label={tr("proof.recipientLabel")}
            htmlFor="seller-proof-recipient"
            help={tr("proof.recipientHelp")}
            error={failure ?? undefined}
          >
            <input
              id="seller-proof-recipient"
              type="text"
              value={recipientName}
              onChange={(event) => {
                setRecipientName(event.target.value);
                setFailure(null);
              }}
              aria-invalid={Boolean(failure)}
              className={cn(
                "h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
                failure && "border-destructive",
              )}
            />
          </FormField>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(event) => {
                  setConfirmed(event.target.checked);
                  setFailure(null);
                }}
                className={checkboxClass}
              />
              {tr("proof.confirmationLabel")}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={photoPlaceholder}
                onChange={(event) => setPhotoPlaceholder(event.target.checked)}
                className={checkboxClass}
              />
              {tr("proof.photoLabel")}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={signaturePlaceholder}
                onChange={(event) => setSignaturePlaceholder(event.target.checked)}
                className={checkboxClass}
              />
              {tr("proof.signatureLabel")}
            </label>
            <InlineHint>{tr("proof.placeholderNote")}</InlineHint>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {tr("proof.timestampLabel")}
              </p>
              <p className="text-sm font-medium">
                {storedProof ? formatAccountDate(storedProof.updatedAt, locale) : tr("proof.emptyDraft")}
              </p>
            </div>
            <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {tr("proof.identityLabel")}
              </p>
              <p className="text-sm font-medium">{identity}</p>
            </div>
          </div>

          <button type="submit" className={buttonVariants({ size: "sm" })} disabled={!ready || !personaId || !shopId}>
            {tr("proof.saveAction")}
          </button>
          <InlineHint>{tr("proof.noUploadNote")}</InlineHint>
        </form>
      </CardContent>
    </CardShell>
  );
}
