"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { CardShell, CardContent, CardHeader, DetailShell } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getAreaDetail,
  type PayoutBatchReview,
  type PayoutItemReview,
  type ReturnsSupportReasonCode,
  type ReturnsSupportScenario,
} from "@/lib/mock/platform-admin/returns-support";
import {
  useReturnsSupportActions,
  useReturnsSupportData,
  useReturnsSupportPersonaId,
} from "@/lib/store/admin/returns-support-hooks";
import type { ReturnsSupportError } from "@/lib/store/admin/returns-support-types";
import {
  RsActionForm,
  RsActivityList,
  RsActor,
  RsAreaGate,
  RsDetailGrid,
  RsField,
  RsInput,
  RsListState,
  RsMoney,
  RsNotFound,
  RsPolicyList,
  RsReasonFields,
  RsScenarioNotice,
  RsSectionHeader,
  RsSelect,
  RsStack,
  RsStatusChip,
  RsTextarea,
  rsCountLabel,
  rsQueryHref,
  useRsT,
} from "./returns-support-ui";
import { rsText } from "./returns-support-i18n";

type Props = {
  locale: Locale;
  id: string;
  scenario: ReturnsSupportScenario;
  status: string;
  page: number;
};

type PayoutMethod = "bank_transfer" | "mobile_wallet";
type ItemOutcome = "PAID" | "FAILED" | "CANCELLED";

type ApprovalForm = {
  method: PayoutMethod | "";
  destinationRef: string;
  reasonCode: ReturnsSupportReasonCode | "";
  reason: string;
};

type ItemForm = {
  targetStatus: ItemOutcome | "";
  transactionReference: string;
  failureReason: string;
  reasonCode: ReturnsSupportReasonCode | "";
  reason: string;
};

const PATH = "/admin/returns-support/payouts";
const METHODS: readonly PayoutMethod[] = ["bank_transfer", "mobile_wallet"];
const ITEM_OUTCOMES: readonly ItemOutcome[] = ["PAID", "FAILED", "CANCELLED"];
const RETRY_OUTCOMES: readonly ItemOutcome[] = ["PAID"];

function emptyApprovalForm(): ApprovalForm {
  return { method: "", destinationRef: "", reasonCode: "", reason: "" };
}

function emptyItemForm(): ItemForm {
  return { targetStatus: "", transactionReference: "", failureReason: "", reasonCode: "", reason: "" };
}

export function ReturnsSupportPayoutDetailView(props: Props) {
  return (
    <RsAreaGate locale={props.locale} area="payouts" scenario={props.scenario}>
      <ReturnsSupportPayoutDetailContent {...props} />
    </RsAreaGate>
  );
}

function ReturnsSupportPayoutDetailContent({ locale, id, scenario, status, page }: Props) {
  const tr = useRsT();
  const router = useRouter();
  const data = useReturnsSupportData();
  const actions = useReturnsSupportActions();
  const personaId = useReturnsSupportPersonaId();

  const [approvalForm, setApprovalForm] = useState<ApprovalForm>(emptyApprovalForm);
  const [approvalError, setApprovalError] = useState<ReturnsSupportError | undefined>();
  const [approvalSaved, setApprovalSaved] = useState(false);
  const [itemForms, setItemForms] = useState<Record<string, ItemForm>>({});
  const [itemErrors, setItemErrors] = useState<Record<string, ReturnsSupportError | undefined>>({});
  const [itemSaved, setItemSaved] = useState<Record<string, boolean>>({});

  const rawBatch = getAreaDetail("payouts", id, data) as PayoutBatchReview | null;
  const batch = rawBatch
    ? { ...rawBatch, items: rawBatch.items.filter((item) => item.shopId !== "shop-caru") }
    : null;
  const refreshHref = rsQueryHref(locale, PATH, { scenario: "default", status, page });
  const inlineScenario =
    scenario === "loading" || scenario === "error" || scenario === "empty" ? scenario : null;
  const notFound = scenario === "not_found" || !batch;
  const noticeScenario = notFound ? "default" : scenario;
  const activity = batch
    ? data.activity.filter(
        (event) =>
          event.entityId === batch.id || batch.items.some((item) => item.id === event.entityId),
      )
    : [];

  if (notFound) {
    return (
      <RsStack>
        <RsScenarioNotice locale={locale} scenario={noticeScenario} refreshHref={refreshHref} />
        {scenario === "not_found" ? null : (
          <RsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />
        )}
        <RsNotFound locale={locale} />
      </RsStack>
    );
  }

  if (!batch) return null;

  const resolvedBatch = batch;

  function updateApprovalForm(patch: Partial<ApprovalForm>) {
    setApprovalForm((current) => ({ ...current, ...patch }));
  }

  function updateItemForm(itemId: string, patch: Partial<ItemForm>) {
    setItemForms((current) => ({
      ...current,
      [itemId]: { ...(current[itemId] ?? emptyItemForm()), ...patch },
    }));
  }

  function submitApproval() {
    if (!personaId) return;
    const method = approvalForm.method;
    if (method !== "bank_transfer" && method !== "mobile_wallet") {
      setApprovalError({ code: "invalid", messageKey: "returnsSupport.errors.invalidMethod" });
      setApprovalSaved(false);
      return;
    }
    const result = actions.approvePayoutBatch(
      {
        locale,
        stale: scenario === "stale",
        batchId: resolvedBatch.id,
        method,
        destinationRef: approvalForm.destinationRef,
        reasonCode: approvalForm.reasonCode as ReturnsSupportReasonCode,
        reason: approvalForm.reason,
      },
      personaId,
    );
    if (!result.ok) {
      setApprovalError(result.error);
      setApprovalSaved(false);
      return;
    }
    setApprovalError(undefined);
    setApprovalSaved(true);
    setApprovalForm(emptyApprovalForm());
  }

  function submitItemOutcome(item: PayoutItemReview) {
    if (!personaId) return;
    const form = itemForms[item.id] ?? emptyItemForm();
    const targetStatus = form.targetStatus;
    if (
      targetStatus !== "PAID" &&
      targetStatus !== "FAILED" &&
      targetStatus !== "CANCELLED"
    ) {
      setItemErrors((current) => ({
        ...current,
        [item.id]: { code: "invalid", messageKey: "returnsSupport.errors.invalidStatus" },
      }));
      setItemSaved((current) => ({ ...current, [item.id]: false }));
      return;
    }
    const result = actions.recordPayoutItemOutcome(
      {
        locale,
        stale: scenario === "stale",
        itemId: item.id,
        targetStatus,
        transactionReference: form.transactionReference,
        failureReason: form.failureReason,
        reasonCode: form.reasonCode as ReturnsSupportReasonCode,
        reason: form.reason,
      },
      personaId,
    );
    if (!result.ok) {
      setItemErrors((current) => ({ ...current, [item.id]: result.error }));
      setItemSaved((current) => ({ ...current, [item.id]: false }));
      return;
    }
    setItemErrors((current) => ({ ...current, [item.id]: undefined }));
    setItemSaved((current) => ({ ...current, [item.id]: true }));
    setItemForms((current) => ({ ...current, [item.id]: emptyItemForm() }));
  }

  const approvalDisabledReason =
    batch.status === "DRAFT" || batch.status === "PENDING_APPROVAL"
      ? undefined
      : "returnsSupport.errors.terminal";

  return (
    <RsStack>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={rsQueryHref(locale, PATH, { status, page })}
            className="text-sm font-medium underline underline-offset-4"
          >
            {tr("returnsSupport.common.backToHub")}
          </Link>
          <Badge variant="secondary">{tr("returnsSupport.prototypeBadge")}</Badge>
          <Badge variant="outline">{tr("returnsSupport.common.mock")}</Badge>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{batch.id}</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {tr("returnsSupport.common.codCareuNotice")}
        </p>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {tr("returnsSupport.prototypeNote")}
        </p>
        <RsPolicyList
          kinds={["payoutCadence", "payoutMinimum", "careuOwnedCod", "noRealMoney", "noRealAudit"]}
        />
      </header>

      <RsScenarioNotice locale={locale} scenario={noticeScenario} refreshHref={refreshHref} />
      {inlineScenario ? (
        <RsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />
      ) : null}

      {inlineScenario === null ? (
        <>
          <section className="space-y-3" aria-label={tr("returnsSupport.areas.payouts.title")}>
            <RsSectionHeader title={tr("returnsSupport.areas.payouts.title")} />
            <CardShell>
              <CardContent className="space-y-4">
                <RsDetailGrid>
                  <RsField labelKey="returnsSupport.common.status">
                    <RsStatusChip status={batch.status} />
                  </RsField>
                  <RsField labelKey="returnsSupport.common.method">
                    {batch.method ? <RsStatusChip status={batch.method} /> : tr("returnsSupport.common.none")}
                  </RsField>
                  <RsField labelKey="returnsSupport.common.destination">
                    {batch.destinationRef ?? tr("returnsSupport.common.none")}
                  </RsField>
                  <RsField labelKey="returnsSupport.common.amount">
                    <div className="space-y-1">
                      <RsMoney amountPoisha={batch.totalAmountPoisha} locale={locale} />
                      <p className="text-xs text-muted-foreground">{batch.totalAmountPoisha}</p>
                    </div>
                  </RsField>
                  <RsField labelKey="returnsSupport.common.reason">
                    {batch.approvalReason ?? tr("returnsSupport.common.none")}
                  </RsField>
                  <RsField labelKey="returnsSupport.common.actor">
                    {batch.approvedBy ? <RsActor personaId={batch.approvedBy} /> : tr("returnsSupport.common.none")}
                  </RsField>
                  <RsField labelKey="returnsSupport.common.time">
                    {batch.approvedAtLabel
                      ? rsText(batch.approvedAtLabel, locale)
                      : tr("returnsSupport.common.none")}
                  </RsField>
                </RsDetailGrid>
              </CardContent>
            </CardShell>
          </section>

          <section className="space-y-3" aria-label={tr("returnsSupport.action.approve_payout_batch")}>
            <RsSectionHeader title={tr("returnsSupport.action.approve_payout_batch")} />
            <RsActionForm
              action="approve_payout_batch"
              onSubmit={submitApproval}
              error={approvalError}
              successMessage={approvalSaved ? tr("returnsSupport.state.successMessage") : undefined}
              disabledReasonKey={approvalDisabledReason}
            >
              <RsSelect
                labelKey="returnsSupport.fields.method"
                value={approvalForm.method}
                options={METHODS}
                placeholderKey="returnsSupport.form.chooseMethod"
                onChange={(value) => updateApprovalForm({ method: value as PayoutMethod })}
              />
              <RsInput
                labelKey="returnsSupport.fields.destinationRef"
                value={approvalForm.destinationRef}
                placeholderKey="returnsSupport.form.referencePlaceholder"
                onChange={(value) => updateApprovalForm({ destinationRef: value })}
              />
              <RsReasonFields
                action="approve_payout_batch"
                reasonCode={approvalForm.reasonCode}
                reason={approvalForm.reason}
                onReasonCodeChange={(value) => updateApprovalForm({ reasonCode: value })}
                onReasonChange={(value) => updateApprovalForm({ reason: value })}
              />
            </RsActionForm>
          </section>

          <section className="space-y-3" aria-labelledby="rs-payout-items">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="rs-payout-items" className="text-base font-semibold">
                {tr("returnsSupport.fields.payoutItemId")}
              </h2>
              <p className="text-xs text-muted-foreground">
                {rsCountLabel(tr, batch.items.length)}
              </p>
            </div>
            {batch.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tr("returnsSupport.form.noItems")}</p>
            ) : (
              <div className="space-y-4">
                {batch.items.map((item) => {
                  const form = itemForms[item.id] ?? emptyItemForm();
                  const outcomes = item.status === "FAILED" ? RETRY_OUTCOMES : ITEM_OUTCOMES;
                  const batchBlocks =
                    batch.status === "DRAFT" || batch.status === "PENDING_APPROVAL";
                  const disabledReasonKey = batchBlocks
                    ? "returnsSupport.errors.invalidTransition"
                    : item.status !== "PROCESSING" && item.status !== "FAILED"
                      ? "returnsSupport.errors.terminal"
                      : undefined;

                  return (
                    <DetailShell key={item.id}>
                      <CardHeader className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold">{rsText(item.shopLabel, locale)}</h3>
                          <RsStatusChip status={item.status} />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {item.id} · {tr("returnsSupport.fields.shopId")}: {item.shopId}
                        </p>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <RsDetailGrid>
                          <RsField labelKey="returnsSupport.common.amount">
                            <div className="space-y-1">
                              <RsMoney amountPoisha={item.amountPoisha} locale={locale} />
                              <p className="text-xs text-muted-foreground">{item.amountPoisha}</p>
                            </div>
                          </RsField>
                          <RsField labelKey="returnsSupport.common.method">
                            {item.method ? <RsStatusChip status={item.method} /> : tr("returnsSupport.common.none")}
                          </RsField>
                          <RsField labelKey="returnsSupport.common.destination">
                            {item.destinationRef ?? tr("returnsSupport.common.none")}
                          </RsField>
                          <RsField labelKey="returnsSupport.fields.transactionReference">
                            {item.transactionReference ?? tr("returnsSupport.common.none")}
                          </RsField>
                          <RsField labelKey="returnsSupport.fields.failureReason">
                            {item.failureReason ?? tr("returnsSupport.common.none")}
                          </RsField>
                          <RsField labelKey="returnsSupport.common.time">
                            {item.processedAtLabel
                              ? rsText(item.processedAtLabel, locale)
                              : tr("returnsSupport.common.none")}
                          </RsField>
                        </RsDetailGrid>

                        <RsActionForm
                          action="record_payout_item"
                          onSubmit={() => submitItemOutcome(item)}
                          error={itemErrors[item.id]}
                          successMessage={itemSaved[item.id] ? tr("returnsSupport.state.successMessage") : undefined}
                          disabledReasonKey={disabledReasonKey}
                        >
                          <RsSelect
                            labelKey="returnsSupport.fields.targetStatus"
                            value={form.targetStatus}
                            options={outcomes}
                            placeholderKey="returnsSupport.form.chooseStatus"
                            onChange={(value) => updateItemForm(item.id, { targetStatus: value as ItemOutcome })}
                          />
                          <RsInput
                            labelKey="returnsSupport.fields.transactionReference"
                            value={form.transactionReference}
                            placeholderKey="returnsSupport.form.referencePlaceholder"
                            onChange={(value) => updateItemForm(item.id, { transactionReference: value })}
                          />
                          <RsTextarea
                            labelKey="returnsSupport.fields.failureReason"
                            value={form.failureReason}
                            onChange={(value) => updateItemForm(item.id, { failureReason: value })}
                          />
                          <RsReasonFields
                            action="record_payout_item"
                            reasonCode={form.reasonCode}
                            reason={form.reason}
                            onReasonCodeChange={(value) => updateItemForm(item.id, { reasonCode: value })}
                            onReasonChange={(value) => updateItemForm(item.id, { reason: value })}
                          />
                        </RsActionForm>
                      </CardContent>
                    </DetailShell>
                  );
                })}
              </div>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="rs-payout-activity">
            <h2 id="rs-payout-activity" className="text-base font-semibold">
              {tr("returnsSupport.hub.activityTitle")}
            </h2>
            <RsActivityList events={activity} locale={locale} />
          </section>
        </>
      ) : null}
    </RsStack>
  );
}
