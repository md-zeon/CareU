"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { pickText, withLocale } from "@/components/storefront/home/home-utils";
import { CardContent, CardHeader, CardShell, Stack } from "@/components/storefront/primitives";
import { FormField, InlineHint, SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import { getMockSellerCaseById, getSellerScenario } from "@/lib/mock/seller";
import { useSellerPersonaId } from "@/lib/store/seller/hooks";
import { useSellerShopId } from "@/lib/store/seller/shop-hooks";
import {
  useSellerReplyDraft,
  useSellerSupportDraftActions,
  useSellerSupportDraftReady,
} from "@/lib/store/seller/support-draft-hooks";
import { SellerPageHeader } from "../SellerShell";
import { SellerNotFoundState, SellerScenarioState } from "../SellerScenarioState";
import { caseStatusVariant, type SellerSupportTranslator } from "./support-helpers";

export function SellerCaseDetailView({
  locale,
  caseId,
  scenario,
}: {
  locale: Locale;
  caseId: string;
  scenario?: string | string[] | null;
}) {
  const t = useTranslations("Seller");
  const tr: SellerSupportTranslator = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const shopId = useSellerShopId();
  const personaId = useSellerPersonaId();
  const ready = useSellerSupportDraftReady();
  const [errorDismissed, setErrorDismissed] = useState(false);

  const requestedScenario = getSellerScenario(scenario);
  const activeScenario = errorDismissed && requestedScenario === "error" ? "default" : requestedScenario;
  const result = shopId && personaId && ready && activeScenario !== "loading"
    ? getMockSellerCaseById(shopId, caseId, { personaId, scenario: activeScenario })
    : null;
  const detail =
    result && (result.scenario === "default" || result.scenario === "success") ? result.data : null;
  const storedReply = useSellerReplyDraft(detail?.caseId);

  const header = (
    <SellerPageHeader
      eyebrow={tr("sellerSupport.detailEyebrow")}
      title={tr("sellerSupport.detailTitle")}
      description={tr("sellerSupport.detailIntro")}
      actions={
        <Link href={withLocale(locale, "/seller/support/cases")} className={buttonVariants({ variant: "outline", size: "sm" })}>
          {tr("sellerSupport.backToList")}
        </Link>
      }
    />
  );

  if (!shopId || !personaId || !ready || activeScenario === "loading") {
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

  if (activeScenario === "empty" || !detail) {
    return (
      <div className="space-y-6">
        {header}
        <SellerNotFoundState />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}
      {activeScenario === "success" ? (
        <SuccessState title={tr("states.successTitle")} message={tr("states.successMessage")} />
      ) : null}

      <CardShell>
        <CardHeader className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{detail.reference}</h2>
            <Badge variant={caseStatusVariant(detail.status)}>
              {tr(`sellerSupport.statusLabels.${detail.status}`)}
            </Badge>
            {detail.dispute ? <Badge variant="destructive">{tr("sellerSupport.disputeBadge")}</Badge> : null}
          </div>
          <p className="text-sm text-muted-foreground">{detail.summary}</p>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <p>
              <span className="text-muted-foreground">{tr("sellerSupport.categoryLabel")}: </span>
              {tr(`sellerSupport.caseTypeLabels.${detail.category}`)}
            </p>
            <p>
              <span className="text-muted-foreground">{tr("sellerSupport.priorityLabel")}: </span>
              {tr(`sellerSupport.priorityLabels.${detail.priority}`)}
            </p>
            <p>
              <span className="text-muted-foreground">{tr("sellerSupport.orderLabel")}: </span>
              {detail.orderNumber ?? tr("sellerSupport.noOrderContext")}
            </p>
            <p>
              <span className="text-muted-foreground">{tr("sellerSupport.shipmentLabel")}: </span>
              {detail.shipmentId ?? tr("sellerSupport.noShipmentContext")}
            </p>
          </div>
        </CardContent>
      </CardShell>

      {detail.dispute ? (
        <CardShell className="border-destructive/30">
          <CardHeader className="space-y-1">
            <h2 className="text-base font-semibold">{tr("sellerSupport.disputeTitle")}</h2>
            <p className="text-sm text-muted-foreground">{tr("sellerSupport.disputeIntro")}</p>
          </CardHeader>
          <CardContent>
            <Stack>
              <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
                <p className="text-sm font-medium">{tr("sellerSupport.sellerExplanationLabel")}</p>
                <p className="text-sm leading-relaxed">{pickText(detail.dispute.sellerExplanation, locale)}</p>
              </div>
              <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
                <p className="text-sm font-medium">{tr("sellerSupport.careuExplanationLabel")}</p>
                <p className="text-sm leading-relaxed">{pickText(detail.dispute.careuExplanation, locale)}</p>
              </div>
              <div className="space-y-1 rounded-xl border bg-background/60 p-3">
                <p className="text-sm font-medium">{tr("sellerSupport.impactTitle")}</p>
                <p className="text-sm">{pickText(detail.dispute.impact, locale)}</p>
              </div>
            </Stack>
          </CardContent>
        </CardShell>
      ) : null}

      <CardShell>
        <CardHeader className="space-y-1">
          <h2 className="text-base font-semibold">{tr("sellerSupport.historyTitle")}</h2>
          <p className="text-sm text-muted-foreground">{tr("sellerSupport.historyIntro")}</p>
        </CardHeader>
        <CardContent>
          {detail.events.length === 0 ? (
            <InlineHint>{tr("sellerSupport.emptyHistory")}</InlineHint>
          ) : (
            <ol className="space-y-3">
              {detail.events.map((event) => (
                <li key={event.eventId} className="space-y-1 rounded-xl border bg-muted/30 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{tr(`sellerSupport.statusLabels.${event.status}`)}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(event.at).toLocaleString(locale)}
                    </span>
                  </div>
                  <p className="text-sm">{pickText(event.note, locale)}</p>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </CardShell>

      <CardShell>
        <CardHeader className="space-y-1">
          <h2 className="text-base font-semibold">{tr("sellerSupport.replyTitle")}</h2>
          <p className="text-sm text-muted-foreground">{tr("sellerSupport.replyHelp")}</p>
        </CardHeader>
        <CardContent>
          <ReplyDraftEditor
            key={detail.caseId}
            personaId={personaId}
            caseId={detail.caseId}
            initialReply={storedReply}
          />
          <InlineHint>{tr("sellerSupport.noSubmitNote")}</InlineHint>
        </CardContent>
      </CardShell>
    </div>
  );
}

function ReplyDraftEditor({
  personaId,
  caseId,
  initialReply,
}: {
  personaId: string | null;
  caseId: string;
  initialReply: string;
}) {
  const t = useTranslations("Seller");
  const tr: SellerSupportTranslator = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const actions = useSellerSupportDraftActions();
  const [replyInput, setReplyInput] = useState(initialReply);
  const [failure, setFailure] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const saveReply = () => {
    if (!personaId) return;
    setFailure(null);
    setSaved(false);
    const result = actions.saveReplyDraft(personaId, caseId, replyInput);
    if (!result.ok) {
      setFailure(tr(result.error.messageKey));
      return;
    }
    setSaved(true);
  };

  return (
    <>
      <FormField
        label={tr("sellerSupport.replyLabel")}
        htmlFor="seller-case-reply"
        help={tr("sellerSupport.replyHelp")}
        error={failure ?? undefined}
        success={saved ? tr("sellerSupport.replySavedTitle") : undefined}
      >
        <div className="space-y-2">
          <textarea
            id="seller-case-reply"
            rows={4}
            value={replyInput}
            onChange={(event) => {
              setReplyInput(event.target.value);
              setFailure(null);
              setSaved(false);
            }}
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <button type="button" onClick={saveReply} className={buttonVariants({ size: "sm" })}>
            {tr("sellerSupport.replySave")}
          </button>
        </div>
      </FormField>
      {saved ? <InlineHint tone="success">{tr("sellerSupport.replySavedMessage")}</InlineHint> : null}
    </>
  );
}
