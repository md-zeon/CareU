"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CardShell, CardContent, CardHeader, DetailShell } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getAssignmentForShipment,
  getOrder,
  getProofForShipment,
  getShipment,
  type OpsReasonCode,
  type OpsScenario,
} from "@/lib/mock/platform-admin/operations";
import { useOpsActions, useOpsData, useOpsPersonaId } from "@/lib/store/admin/operations-hooks";
import type { OpsError } from "@/lib/store/admin/operations-types";
import {
  OpsActionForm,
  OpsActivityList,
  OpsActor,
  OpsAreaGate,
  OpsDetailGrid,
  OpsField,
  OpsInput,
  OpsListState,
  OpsNotFound,
  OpsPolicyList,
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

const PATH = "/admin/orders/delivery";
const PROOF_LABEL_KEYS = new Set([
  "operations.proof.photoPlaceholder",
  "operations.proof.signaturePlaceholder",
]);

type AssignForm = {
  assigneeLabel: string;
  assigneeKind: "careu_staff" | "courier" | "";
  scheduledAtLabel: string;
  reasonCode: OpsReasonCode | "";
  reason: string;
};

type ProofForm = {
  recipientLabel: string;
  confirmation: boolean;
  photoLabel: string;
  signatureLabel: string;
  reasonCode: OpsReasonCode | "";
  reason: string;
};

function emptyAssignForm(): AssignForm {
  return { assigneeLabel: "", assigneeKind: "", scheduledAtLabel: "", reasonCode: "", reason: "" };
}

function emptyProofForm(): ProofForm {
  return { recipientLabel: "", confirmation: false, photoLabel: "", signatureLabel: "", reasonCode: "", reason: "" };
}

export function OperationsDeliveryDetailView({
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
    <OpsAreaGate locale={locale} area="delivery">
      <OperationsDeliveryDetailContent locale={locale} id={id} scenario={scenario} status={status} page={page} />
    </OpsAreaGate>
  );
}

function OperationsDeliveryDetailContent({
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
  const assignment = getAssignmentForShipment(data, id);
  const proof = getProofForShipment(data, id);
  const order = shipment ? getOrder(data, shipment.orderId) : null;

  const [assignForm, setAssignForm] = useState<AssignForm>(emptyAssignForm);
  const [assignError, setAssignError] = useState<OpsError | undefined>();
  const [assignSaved, setAssignSaved] = useState(false);
  const [reassignForm, setReassignForm] = useState<AssignForm>(emptyAssignForm);
  const [reassignError, setReassignError] = useState<OpsError | undefined>();
  const [reassignSaved, setReassignSaved] = useState(false);
  const [proofForm, setProofForm] = useState<ProofForm>(emptyProofForm);
  const [proofError, setProofError] = useState<OpsError | undefined>();
  const [proofSaved, setProofSaved] = useState(false);

  const refreshHref = opsQueryHref(locale, PATH, { scenario: "default", status, page });
  const inlineScenario =
    scenario === "loading" || scenario === "error" || scenario === "empty" ? scenario : null;

  if (!shipment) {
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
  const sellerManaged = shipment.method === "seller_managed";
  const assignDisabled = sellerManaged
    ? "operations.detail.sellerManagedNotice"
    : assignment && assignment.status !== "unassigned"
      ? "operations.detail.terminalNotice"
      : undefined;
  const reassignDisabled = sellerManaged
    ? "operations.detail.sellerManagedNotice"
    : !assignment || assignment.status !== "assigned"
      ? "operations.detail.noAssignment"
      : undefined;
  const proofDisabled = sellerManaged
    ? "operations.detail.sellerManagedNotice"
    : !assignment
      ? "operations.detail.noAssignment"
      : proof || assignment.status !== "assigned"
        ? "operations.detail.terminalNotice"
        : undefined;

  function submitAssign() {
    if (!personaId) return;
    const result = actions.assignDelivery(
      {
        locale,
        stale: scenario === "stale",
        shipmentId: activeShipment.id,
        assigneeLabel: assignForm.assigneeLabel,
        assigneeKind: assignForm.assigneeKind as "careu_staff" | "courier",
        scheduledAtLabel: assignForm.scheduledAtLabel,
        reasonCode: assignForm.reasonCode as OpsReasonCode,
        reason: assignForm.reason,
      },
      personaId,
    );
    if (!result.ok) {
      setAssignError(result.error);
      setAssignSaved(false);
      return;
    }
    setAssignError(undefined);
    setAssignSaved(true);
    setAssignForm(emptyAssignForm());
  }

  function submitReassign() {
    if (!personaId) return;
    const result = actions.reassignDelivery(
      {
        locale,
        stale: scenario === "stale",
        shipmentId: activeShipment.id,
        assigneeLabel: reassignForm.assigneeLabel,
        assigneeKind: reassignForm.assigneeKind as "careu_staff" | "courier",
        scheduledAtLabel: reassignForm.scheduledAtLabel,
        reasonCode: reassignForm.reasonCode as OpsReasonCode,
        reason: reassignForm.reason,
      },
      personaId,
    );
    if (!result.ok) {
      setReassignError(result.error);
      setReassignSaved(false);
      return;
    }
    setReassignError(undefined);
    setReassignSaved(true);
    setReassignForm(emptyAssignForm());
  }

  function submitProof() {
    if (!personaId) return;
    const result = actions.recordProof(
      {
        locale,
        stale: scenario === "stale",
        shipmentId: activeShipment.id,
        recipientLabel: proofForm.recipientLabel,
        confirmation: proofForm.confirmation,
        photoLabel: proofForm.photoLabel || undefined,
        signatureLabel: proofForm.signatureLabel || undefined,
        reasonCode: proofForm.reasonCode as OpsReasonCode,
        reason: proofForm.reason,
      },
      personaId,
    );
    if (!result.ok) {
      setProofError(result.error);
      setProofSaved(false);
      return;
    }
    setProofError(undefined);
    setProofSaved(true);
    setProofForm(emptyProofForm());
  }

  function assignmentActionLabel(action: string): string {
    if (action === "assigned") return tr("operations.action.assign_delivery");
    if (action === "reassigned") return tr("operations.action.reassign_delivery");
    if (action === "proof_recorded") return tr("operations.action.record_proof");
    return tr("operations.status.unknown");
  }

  function proofLabel(value: string): string {
    return PROOF_LABEL_KEYS.has(value) ? tr(value) : value;
  }

  const activityIds = [shipment.id, assignment?.id, proof?.id].filter(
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
          <OpsStatusChip status={shipment.status} />
          <OpsStatusChip status={shipment.method} />
          <OpsStatusChip status={assignment?.status ?? "unassigned"} />
        </div>
        <OpsPolicyList kinds={["noCourierApi", "separation", "snapshots"]} />
      </header>

      <OpsScenarioNotice scenario={scenario} refreshHref={refreshHref} />
      <OpsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />

      {inlineScenario === null ? (
        <>
          <section className="space-y-3" aria-labelledby="ops-delivery-summary">
            <h2 id="ops-delivery-summary" className="text-base font-semibold">{tr("operations.detail.deliverySummary")}</h2>
            <DetailShell>
              <CardHeader className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  {tr("operations.fields.shop")}: {opsText(shipment.shopLabel, locale)}
                </p>
                <div className="flex flex-wrap gap-2">
                  <OpsStatusChip status={shipment.sellerKind} />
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
                  <OpsField labelKey="operations.fields.assignee">
                    {assignment?.assigneeLabel ?? tr("operations.common.none")}
                  </OpsField>
                  <OpsField labelKey="operations.fields.assigneeKind">
                    {assignment?.assigneeKind ? (
                      <OpsStatusChip status={assignment.assigneeKind} />
                    ) : (
                      tr("operations.common.none")
                    )}
                  </OpsField>
                  <OpsField labelKey="operations.fields.schedule">
                    {assignment ? opsText(assignment.scheduledAtLabel, locale) : tr("operations.common.none")}
                  </OpsField>
                  <OpsField labelKey="operations.fields.updatedAt">
                    {assignment ? opsText(assignment.updatedAtLabel, locale) : tr("operations.common.none")}
                  </OpsField>
                  <OpsField labelKey="operations.common.status">
                    <OpsStatusChip status={assignment?.status ?? "unassigned"} />
                  </OpsField>
                </OpsDetailGrid>
                {sellerManaged ? (
                  <p className="text-sm text-muted-foreground">{tr("operations.detail.sellerManagedNotice")}</p>
                ) : null}
              </CardContent>
            </DetailShell>
          </section>

          <section className="space-y-3" aria-labelledby="ops-delivery-shipment-history">
            <h2 id="ops-delivery-shipment-history" className="text-base font-semibold">{tr("operations.fields.statusHistory")}</h2>
            {shipment.statusHistory.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tr("operations.detail.noHistory")}</p>
            ) : (
              <CardShell className="overflow-hidden">
                <ul className="divide-y">
                  {shipment.statusHistory.map((event) => (
                    <li key={event.id} className="flex flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1">
                        <OpsStatusChip status={event.status} />
                        {event.note ? <p className="text-xs text-muted-foreground">{event.note}</p> : null}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <p>{opsText(event.atLabel, locale)}</p>
                        <p><OpsActor personaId={event.actorPersonaId} /></p>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardShell>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="ops-delivery-assignment-history">
            <h2 id="ops-delivery-assignment-history" className="text-base font-semibold">{tr("operations.fields.assignmentHistory")}</h2>
            {!assignment || assignment.history.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tr("operations.detail.noHistory")}</p>
            ) : (
              <CardShell className="overflow-hidden">
                <ul className="divide-y">
                  {assignment.history.map((event) => (
                    <li key={event.id} className="flex flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1">
                        <p className="font-medium">{assignmentActionLabel(event.action)}</p>
                        <p className="text-xs text-muted-foreground">
                          {event.assigneeLabel ?? tr("operations.common.none")}
                          {event.assigneeKind ? ` · ${tr(`operations.status.${event.assigneeKind}`)}` : ""}
                        </p>
                        {event.reason ? <p className="text-xs text-muted-foreground">{event.reason}</p> : null}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <p>{opsText(event.atLabel, locale)}</p>
                        <p><OpsActor personaId={event.actorPersonaId} /></p>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardShell>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="ops-delivery-proof">
            <h2 id="ops-delivery-proof" className="text-base font-semibold">{tr("operations.detail.proofRecords")}</h2>
            {proof ? (
              <DetailShell>
                <CardContent className="space-y-4">
                  <OpsDetailGrid>
                    <OpsField labelKey="operations.common.reference">{proof.id}</OpsField>
                    <OpsField labelKey="operations.fields.recipientLabel">{proof.recipientLabel}</OpsField>
                    <OpsField labelKey="operations.fields.confirmation">
                      <OpsStatusChip status="proof_recorded" />
                    </OpsField>
                    <OpsField labelKey="operations.fields.photoLabel">{proofLabel(proof.photoLabel)}</OpsField>
                    <OpsField labelKey="operations.fields.signatureLabel">{proofLabel(proof.signatureLabel)}</OpsField>
                    <OpsField labelKey="operations.fields.identityLabel">{opsText(proof.identityLabel, locale)}</OpsField>
                    <OpsField labelKey="operations.fields.recordedAt">{opsText(proof.recordedAtLabel, locale)}</OpsField>
                    <OpsField labelKey="operations.fields.actor"><OpsActor personaId={proof.actorPersonaId} /></OpsField>
                  </OpsDetailGrid>
                  <OpsPolicyNote kind="snapshots" />
                </CardContent>
              </DetailShell>
            ) : (
              <p className="text-sm text-muted-foreground">{tr("operations.detail.noProof")}</p>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="ops-delivery-assign-form">
            <h2 id="ops-delivery-assign-form" className="text-base font-semibold">{tr("operations.form.assign")}</h2>
            <OpsActionForm
              action="assign_delivery"
              submitLabelKey="operations.form.assign"
              onSubmit={submitAssign}
              error={assignError}
              successMessage={assignSaved ? tr("operations.form.recorded") : undefined}
              disabledReasonKey={assignDisabled}
            >
              <AssignmentFields form={assignForm} setForm={setAssignForm} action="assign_delivery" />
            </OpsActionForm>
          </section>

          <section className="space-y-3" aria-labelledby="ops-delivery-reassign-form">
            <h2 id="ops-delivery-reassign-form" className="text-base font-semibold">{tr("operations.form.reassign")}</h2>
            <OpsActionForm
              action="reassign_delivery"
              submitLabelKey="operations.form.reassign"
              onSubmit={submitReassign}
              error={reassignError}
              successMessage={reassignSaved ? tr("operations.form.recorded") : undefined}
              disabledReasonKey={reassignDisabled}
            >
              <AssignmentFields form={reassignForm} setForm={setReassignForm} action="reassign_delivery" />
            </OpsActionForm>
          </section>

          <section className="space-y-3" aria-labelledby="ops-delivery-proof-form">
            <h2 id="ops-delivery-proof-form" className="text-base font-semibold">{tr("operations.form.recordProof")}</h2>
            <OpsActionForm
              action="record_proof"
              submitLabelKey="operations.form.recordProof"
              onSubmit={submitProof}
              error={proofError}
              successMessage={proofSaved ? tr("operations.form.recorded") : undefined}
              disabledReasonKey={proofDisabled}
            >
              <OpsInput
                labelKey="operations.fields.recipientLabel"
                value={proofForm.recipientLabel}
                onChange={(value) => setProofForm((current) => ({ ...current, recipientLabel: value }))}
              />
              <div className="flex items-center gap-2">
                <input
                  id="ops-proof-confirmation"
                  type="checkbox"
                  checked={proofForm.confirmation}
                  onChange={(event) => setProofForm((current) => ({ ...current, confirmation: event.target.checked }))}
                  className="size-4 rounded border"
                />
                <label htmlFor="ops-proof-confirmation" className="text-sm">{tr("operations.form.confirmationLabel")}</label>
              </div>
              <OpsInput
                labelKey="operations.fields.photoLabel"
                value={proofForm.photoLabel}
                onChange={(value) => setProofForm((current) => ({ ...current, photoLabel: value }))}
              />
              <OpsInput
                labelKey="operations.fields.signatureLabel"
                value={proofForm.signatureLabel}
                onChange={(value) => setProofForm((current) => ({ ...current, signatureLabel: value }))}
              />
              <p className="text-xs text-muted-foreground">{tr("operations.form.noFileNote")}</p>
              <OpsReasonFields
                action="record_proof"
                reasonCode={proofForm.reasonCode}
                reason={proofForm.reason}
                onReasonCodeChange={(value) => setProofForm((current) => ({ ...current, reasonCode: value }))}
                onReasonChange={(value) => setProofForm((current) => ({ ...current, reason: value }))}
              />
            </OpsActionForm>
          </section>

          <section className="space-y-3" aria-labelledby="ops-delivery-activity">
            <h2 id="ops-delivery-activity" className="text-base font-semibold">{tr("operations.hub.activityTitle")}</h2>
            <OpsActivityList events={activity} locale={locale} />
          </section>
        </>
      ) : null}
    </OpsStack>
  );
}

function AssignmentFields({
  form,
  setForm,
  action,
}: {
  form: AssignForm;
  setForm: React.Dispatch<React.SetStateAction<AssignForm>>;
  action: "assign_delivery" | "reassign_delivery";
}) {
  return (
    <>
      <OpsInput
        labelKey="operations.fields.assigneeLabel"
        value={form.assigneeLabel}
        onChange={(value) => setForm((current) => ({ ...current, assigneeLabel: value }))}
      />
      <OpsSelect
        labelKey="operations.fields.assigneeKind"
        value={form.assigneeKind}
        options={["", "careu_staff", "courier"] as const}
        onChange={(value) => setForm((current) => ({ ...current, assigneeKind: value }))}
      />
      <OpsInput
        labelKey="operations.fields.schedule"
        value={form.scheduledAtLabel}
        onChange={(value) => setForm((current) => ({ ...current, scheduledAtLabel: value }))}
      />
      <OpsReasonFields
        action={action}
        reasonCode={form.reasonCode}
        reason={form.reason}
        onReasonCodeChange={(value) => setForm((current) => ({ ...current, reasonCode: value }))}
        onReasonChange={(value) => setForm((current) => ({ ...current, reason: value }))}
      />
    </>
  );
}
