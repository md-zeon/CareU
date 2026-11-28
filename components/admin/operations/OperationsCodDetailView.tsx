"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CardContent, CardHeader, DetailShell } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getCollectionForShipment,
  getDiscrepancyForShipment,
  getOrder,
  getRemittanceForShipment,
  getShipment,
  OPS_REMITTANCE_METHODS,
  type OpsReasonCode,
  type OpsRemittanceMethod,
  type OpsScenario,
} from "@/lib/mock/platform-admin/operations";
import { useOpsActions, useOpsData, useOpsPersonaId } from "@/lib/store/admin/operations-hooks";
import type { OpsError } from "@/lib/store/admin/operations-types";
import {
  OpsActionForm,
  OpsActivityList,
  OpsAreaGate,
  OpsDetailGrid,
  OpsField,
  OpsInput,
  OpsListState,
  OpsNotFound,
  OpsPolicyNote,
  OpsReasonFields,
  OpsScenarioNotice,
  OpsSelect,
  OpsStack,
  OpsStatusChip,
  opsDetailHref,
  opsMoney,
  opsQueryHref,
  opsText,
  useOpsT,
} from "./operations-ui";

const PATH = "/admin/orders/cod";

type CollectionForm = {
  reference: string;
  amountBdt: string;
  holderKind: "careu_staff" | "courier" | "";
  evidenceLabel: string;
  reasonCode: OpsReasonCode | "";
  reason: string;
};

type RemittanceForm = {
  destinationReference: string;
  amountBdt: string;
  method: OpsRemittanceMethod | "";
  reasonCode: OpsReasonCode | "";
  reason: string;
};

type DiscrepancyForm = {
  adjustmentAmountBdt: string;
  evidenceLabel: string;
  reasonCode: OpsReasonCode | "";
  reason: string;
};

function emptyCollectionForm(): CollectionForm {
  return { reference: "", amountBdt: "", holderKind: "", evidenceLabel: "", reasonCode: "", reason: "" };
}

function emptyRemittanceForm(amountBdt = ""): RemittanceForm {
  return { destinationReference: "", amountBdt, method: "", reasonCode: "", reason: "" };
}

function emptyDiscrepancyForm(): DiscrepancyForm {
  return { adjustmentAmountBdt: "", evidenceLabel: "", reasonCode: "", reason: "" };
}

function wholeBdt(poisha: string): string {
  try {
    return (BigInt(poisha) / 100n).toString();
  } catch {
    return "";
  }
}

export function OperationsCodDetailView({
  locale,
  id,
  scenario,
  status,
  page,
}: {
  locale: Locale;
  id: string;
  scenario: OpsScenario;
  status: string;
  page: number;
}) {
  return (
    <OpsAreaGate locale={locale} area="cod">
      <OperationsCodDetailContent locale={locale} id={id} scenario={scenario} status={status} page={page} />
    </OpsAreaGate>
  );
}

function OperationsCodDetailContent({
  locale,
  id,
  scenario,
  status,
  page,
}: {
  locale: Locale;
  id: string;
  scenario: OpsScenario;
  status: string;
  page: number;
}) {
  const tr = useOpsT();
  const router = useRouter();
  const data = useOpsData();
  const actions = useOpsActions();
  const personaId = useOpsPersonaId();

  const shipment = getShipment(data, id);
  const collection = getCollectionForShipment(data, id);
  const remittance = getRemittanceForShipment(data, id);
  const discrepancy = getDiscrepancyForShipment(data, id);
  const order = shipment ? getOrder(data, shipment.orderId) : null;
  const initialRemittanceAmount = collection ? wholeBdt(collection.amountPoisha) : "";

  const [collectionForm, setCollectionForm] = useState<CollectionForm>(emptyCollectionForm);
  const [collectionError, setCollectionError] = useState<OpsError | undefined>();
  const [collectionSaved, setCollectionSaved] = useState(false);
  const [remittanceForm, setRemittanceForm] = useState<RemittanceForm>(() => emptyRemittanceForm(initialRemittanceAmount));
  const [remittanceError, setRemittanceError] = useState<OpsError | undefined>();
  const [remittanceSaved, setRemittanceSaved] = useState(false);
  const [discrepancyForm, setDiscrepancyForm] = useState<DiscrepancyForm>(emptyDiscrepancyForm);
  const [discrepancyError, setDiscrepancyError] = useState<OpsError | undefined>();
  const [discrepancySaved, setDiscrepancySaved] = useState(false);

  const refreshHref = opsQueryHref(locale, PATH, { scenario: "default", status, page });
  const inlineScenario =
    scenario === "loading" || scenario === "error" || scenario === "empty" ? scenario : null;

  if (!shipment || shipment.paymentMethod !== "cod") {
    return (
      <OpsStack>
        <OpsScenarioNotice scenario={scenario} refreshHref={refreshHref} />
        {inlineScenario ? (
          <OpsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />
        ) : (
          <OpsNotFound />
        )}
      </OpsStack>
    );
  }

  const activeShipment = shipment;
  const collectionDisabled = Boolean(collection)
    ? "operations.detail.terminalNotice"
    : undefined;
  const remittanceDisabled = !collection
    ? "operations.detail.noCollection"
    : remittance || collection.status === "remitted"
      ? "operations.detail.terminalNotice"
      : undefined;
  const discrepancyDisabled = !discrepancy
    ? "operations.detail.noDiscrepancy"
    : discrepancy.status === "resolved"
      ? "operations.detail.terminalNotice"
      : undefined;

  function submitCollection() {
    if (!personaId) return;
    const result = actions.recordCodCollection(
      {
        locale,
        stale: scenario === "stale",
        shipmentId: activeShipment.id,
        reference: collectionForm.reference,
        amountBdt: collectionForm.amountBdt,
        holderKind: collectionForm.holderKind as "careu_staff" | "courier",
        evidenceLabel: collectionForm.evidenceLabel,
        reasonCode: collectionForm.reasonCode as OpsReasonCode,
        reason: collectionForm.reason,
      },
      personaId,
    );
    if (!result.ok) {
      setCollectionError(result.error);
      setCollectionSaved(false);
      return;
    }
    setCollectionError(undefined);
    setCollectionSaved(true);
    setCollectionForm(emptyCollectionForm());
  }

  function submitRemittance() {
    if (!personaId) return;
    const result = actions.recordCodRemittance(
      {
        locale,
        stale: scenario === "stale",
        shipmentId: activeShipment.id,
        destinationReference: remittanceForm.destinationReference,
        amountBdt: remittanceForm.amountBdt,
        method: remittanceForm.method as OpsRemittanceMethod,
        reasonCode: remittanceForm.reasonCode as OpsReasonCode,
        reason: remittanceForm.reason,
      },
      personaId,
    );
    if (!result.ok) {
      setRemittanceError(result.error);
      setRemittanceSaved(false);
      return;
    }
    setRemittanceError(undefined);
    setRemittanceSaved(true);
    setRemittanceForm(emptyRemittanceForm(initialRemittanceAmount));
  }

  function submitDiscrepancy() {
    if (!personaId || !discrepancy) return;
    const result = actions.resolveCodDiscrepancy(
      {
        locale,
        stale: scenario === "stale",
        discrepancyId: discrepancy.id,
        adjustmentAmountBdt: discrepancyForm.adjustmentAmountBdt,
        evidenceLabel: discrepancyForm.evidenceLabel,
        reasonCode: discrepancyForm.reasonCode as OpsReasonCode,
        reason: discrepancyForm.reason,
      },
      personaId,
    );
    if (!result.ok) {
      setDiscrepancyError(result.error);
      setDiscrepancySaved(false);
      return;
    }
    setDiscrepancyError(undefined);
    setDiscrepancySaved(true);
    setDiscrepancyForm(emptyDiscrepancyForm());
  }

  const activityIds = [shipment.id, collection?.id, remittance?.id, discrepancy?.id].filter(
    (value): value is string => Boolean(value),
  );
  const activity = data.activity.filter((item) => activityIds.includes(item.subjectId));

  return (
    <OpsStack>
      <header className="space-y-3">
        <Link href={opsQueryHref(locale, PATH, { status, page })} className="text-sm font-medium underline underline-offset-4">
          {tr("operations.common.backToHub")}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {shipment.trackingCode ?? shipment.id}
        </h1>
        <p className="text-sm text-muted-foreground">{shipment.id}</p>
        <div className="flex flex-wrap gap-2">
          <OpsStatusChip status={shipment.codStatus} />
          <OpsStatusChip status={shipment.status} />
          <OpsStatusChip status={shipment.sellerKind} />
        </div>
        <OpsPolicyNote kind="careuOwnedCod" />
        <OpsPolicyNote kind="separation" />
      </header>

      <OpsScenarioNotice scenario={scenario} refreshHref={refreshHref} />
      <OpsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />

      {inlineScenario === null ? (
        <>
          <section className="space-y-3" aria-labelledby="ops-cod-summary">
            <h2 id="ops-cod-summary" className="text-base font-semibold">{tr("operations.detail.codSummary")}</h2>
            <DetailShell>
              <CardHeader className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  {tr("operations.fields.shop")}: {opsText(shipment.shopLabel, locale)}
                </p>
                <div className="flex flex-wrap gap-2">
                  <OpsStatusChip status={shipment.method} />
                  <OpsStatusChip status={shipment.paymentMethod} />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <OpsDetailGrid>
                  <OpsField labelKey="operations.fields.order">
                    {order ? (
                      <Link href={opsDetailHref(locale, "orders", order.id)} className="underline underline-offset-4">
                        {order.orderNumber}
                      </Link>
                    ) : (
                      shipment.orderId
                    )}
                  </OpsField>
                  <OpsField labelKey="operations.fields.trackingCode">{shipment.trackingCode ?? tr("operations.common.none")}</OpsField>
                  <OpsField labelKey="operations.fields.deliveryFee">{opsMoney(shipment.deliveryFeePoisha, locale)}</OpsField>
                  <OpsField labelKey="operations.common.status"><OpsStatusChip status={shipment.codStatus} /></OpsField>
                </OpsDetailGrid>
              </CardContent>
            </DetailShell>
          </section>

          <section className="space-y-3" aria-labelledby="ops-cod-collection">
            <h2 id="ops-cod-collection" className="text-base font-semibold">{tr("operations.detail.collectionRecords")}</h2>
            {collection ? (
              <DetailShell>
                <CardContent className="space-y-4">
                  <OpsDetailGrid>
                    <OpsField labelKey="operations.common.reference">{collection.reference}</OpsField>
                    <OpsField labelKey="operations.fields.amount">{opsMoney(collection.amountPoisha, locale)}</OpsField>
                    <OpsField labelKey="operations.fields.holderKind">
                      <OpsStatusChip status={collection.holderKind} />
                    </OpsField>
                    <OpsField labelKey="operations.fields.assigneeLabel">{opsText(collection.holderLabel, locale)}</OpsField>
                    <OpsField labelKey="operations.fields.evidenceLabel">{opsText(collection.evidenceLabel, locale)}</OpsField>
                    <OpsField labelKey="operations.fields.recordedAt">{opsText(collection.createdAtLabel, locale)}</OpsField>
                  </OpsDetailGrid>
                  <p className="text-xs text-muted-foreground">
                    {tr("operations.fields.actor")}: <OpsActorLabel personaId={collection.actorPersonaId} />
                  </p>
                </CardContent>
              </DetailShell>
            ) : (
              <p className="text-sm text-muted-foreground">{tr("operations.detail.noCollection")}</p>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="ops-cod-remittance">
            <h2 id="ops-cod-remittance" className="text-base font-semibold">{tr("operations.detail.remittanceRecords")}</h2>
            {remittance ? (
              <DetailShell>
                <CardContent className="space-y-4">
                  <OpsDetailGrid>
                    <OpsField labelKey="operations.common.reference">{remittance.destinationReference}</OpsField>
                    <OpsField labelKey="operations.fields.amount">{opsMoney(remittance.amountPoisha, locale)}</OpsField>
                    <OpsField labelKey="operations.fields.remittanceMethod"><OpsStatusChip status={remittance.method} /></OpsField>
                    <OpsField labelKey="operations.common.status"><OpsStatusChip status={remittance.status} /></OpsField>
                    <OpsField labelKey="operations.fields.recordedAt">{opsText(remittance.createdAtLabel, locale)}</OpsField>
                    <OpsField labelKey="operations.fields.actor"><OpsActorLabel personaId={remittance.actorPersonaId} /></OpsField>
                  </OpsDetailGrid>
                </CardContent>
              </DetailShell>
            ) : (
              <p className="text-sm text-muted-foreground">{tr("operations.detail.noRemittance")}</p>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="ops-cod-discrepancy">
            <h2 id="ops-cod-discrepancy" className="text-base font-semibold">{tr("operations.detail.discrepancyRecords")}</h2>
            <OpsPolicyNote kind="careuOwnedCod" />
            {discrepancy ? (
              <DetailShell>
                <CardContent className="space-y-4">
                  <OpsDetailGrid>
                    <OpsField labelKey="operations.common.reference">{discrepancy.id}</OpsField>
                    <OpsField labelKey="operations.fields.amount">{opsMoney(discrepancy.amountPoisha, locale)}</OpsField>
                    <OpsField labelKey="operations.common.status"><OpsStatusChip status={discrepancy.status} /></OpsField>
                    <OpsField labelKey="operations.fields.discrepancy">{opsText(discrepancy.reasonLabel, locale)}</OpsField>
                    <OpsField labelKey="operations.fields.evidenceLabel">{opsText(discrepancy.evidenceLabel, locale)}</OpsField>
                    <OpsField labelKey="operations.fields.recordedAt">{opsText(discrepancy.createdAtLabel, locale)}</OpsField>
                    {discrepancy.resolvedAtLabel ? (
                      <OpsField labelKey="operations.fields.updatedAt">{opsText(discrepancy.resolvedAtLabel, locale)}</OpsField>
                    ) : null}
                    {discrepancy.adjustmentAmountPoisha ? (
                      <OpsField labelKey="operations.fields.adjustmentAmountBdt">
                        {opsMoney(discrepancy.adjustmentAmountPoisha, locale)}
                      </OpsField>
                    ) : null}
                  </OpsDetailGrid>
                  {discrepancy.status === "open" ? (
                    <p className="text-sm text-muted-foreground">{tr("operations.detail.shortfallNotice")}</p>
                  ) : null}
                </CardContent>
              </DetailShell>
            ) : (
              <p className="text-sm text-muted-foreground">{tr("operations.detail.noDiscrepancy")}</p>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="ops-cod-collection-form">
            <h2 id="ops-cod-collection-form" className="text-base font-semibold">{tr("operations.form.recordCollection")}</h2>
            <OpsActionForm
              action="record_cod_collection"
              submitLabelKey="operations.form.recordCollection"
              onSubmit={submitCollection}
              error={collectionError}
              successMessage={collectionSaved ? tr("operations.form.recorded") : undefined}
              disabledReasonKey={collectionDisabled}
            >
              <OpsInput
                labelKey="operations.common.reference"
                value={collectionForm.reference}
                onChange={(value) => setCollectionForm((current) => ({ ...current, reference: value }))}
              />
              <OpsInput
                labelKey="operations.fields.amountBdt"
                value={collectionForm.amountBdt}
                onChange={(value) => setCollectionForm((current) => ({ ...current, amountBdt: value }))}
              />
              <OpsSelect
                labelKey="operations.fields.holderKind"
                value={collectionForm.holderKind}
                options={["", "careu_staff", "courier"] as const}
                onChange={(value) => setCollectionForm((current) => ({ ...current, holderKind: value }))}
              />
              <OpsInput
                labelKey="operations.fields.evidenceLabel"
                value={collectionForm.evidenceLabel}
                onChange={(value) => setCollectionForm((current) => ({ ...current, evidenceLabel: value }))}
              />
              <OpsReasonFields
                action="record_cod_collection"
                reasonCode={collectionForm.reasonCode}
                reason={collectionForm.reason}
                onReasonCodeChange={(value) => setCollectionForm((current) => ({ ...current, reasonCode: value }))}
                onReasonChange={(value) => setCollectionForm((current) => ({ ...current, reason: value }))}
              />
            </OpsActionForm>
          </section>

          <section className="space-y-3" aria-labelledby="ops-cod-remittance-form">
            <h2 id="ops-cod-remittance-form" className="text-base font-semibold">{tr("operations.form.recordRemittance")}</h2>
            <OpsActionForm
              action="record_cod_remittance"
              submitLabelKey="operations.form.recordRemittance"
              onSubmit={submitRemittance}
              error={remittanceError}
              successMessage={remittanceSaved ? tr("operations.form.recorded") : undefined}
              disabledReasonKey={remittanceDisabled}
            >
              <OpsInput
                labelKey="operations.fields.destinationReference"
                value={remittanceForm.destinationReference}
                onChange={(value) => setRemittanceForm((current) => ({ ...current, destinationReference: value }))}
              />
              <OpsInput
                labelKey="operations.fields.amountBdt"
                value={remittanceForm.amountBdt}
                onChange={(value) => setRemittanceForm((current) => ({ ...current, amountBdt: value }))}
              />
              <OpsSelect
                labelKey="operations.fields.remittanceMethod"
                value={remittanceForm.method}
                options={["", ...OPS_REMITTANCE_METHODS] as const}
                onChange={(value) => setRemittanceForm((current) => ({ ...current, method: value }))}
              />
              <OpsReasonFields
                action="record_cod_remittance"
                reasonCode={remittanceForm.reasonCode}
                reason={remittanceForm.reason}
                onReasonCodeChange={(value) => setRemittanceForm((current) => ({ ...current, reasonCode: value }))}
                onReasonChange={(value) => setRemittanceForm((current) => ({ ...current, reason: value }))}
              />
            </OpsActionForm>
          </section>

          <section className="space-y-3" aria-labelledby="ops-cod-discrepancy-form">
            <h2 id="ops-cod-discrepancy-form" className="text-base font-semibold">{tr("operations.form.resolveDiscrepancy")}</h2>
            <OpsActionForm
              action="resolve_cod_discrepancy"
              submitLabelKey="operations.form.resolveDiscrepancy"
              onSubmit={submitDiscrepancy}
              error={discrepancyError}
              successMessage={discrepancySaved ? tr("operations.form.recorded") : undefined}
              disabledReasonKey={discrepancyDisabled}
            >
              <OpsInput
                labelKey="operations.fields.adjustmentAmountBdt"
                value={discrepancyForm.adjustmentAmountBdt}
                onChange={(value) => setDiscrepancyForm((current) => ({ ...current, adjustmentAmountBdt: value }))}
              />
              <OpsInput
                labelKey="operations.fields.evidenceLabel"
                value={discrepancyForm.evidenceLabel}
                onChange={(value) => setDiscrepancyForm((current) => ({ ...current, evidenceLabel: value }))}
              />
              <OpsReasonFields
                action="resolve_cod_discrepancy"
                reasonCode={discrepancyForm.reasonCode}
                reason={discrepancyForm.reason}
                onReasonCodeChange={(value) => setDiscrepancyForm((current) => ({ ...current, reasonCode: value }))}
                onReasonChange={(value) => setDiscrepancyForm((current) => ({ ...current, reason: value }))}
              />
            </OpsActionForm>
          </section>

          <section className="space-y-3" aria-labelledby="ops-cod-activity">
            <h2 id="ops-cod-activity" className="text-base font-semibold">{tr("operations.hub.activityTitle")}</h2>
            <OpsActivityList events={activity} locale={locale} />
          </section>
        </>
      ) : null}
    </OpsStack>
  );
}

function OpsActorLabel({ personaId }: { personaId: string }) {
  const tr = useOpsT();
  const allowed = ["persona-platform-admin", "persona-platform-delivery", "persona-platform-finance", "persona-platform-support"];
  return <>{allowed.includes(personaId) ? tr(`operations.actor.${personaId}`) : tr("operations.actor.unknown")}</>;
}
