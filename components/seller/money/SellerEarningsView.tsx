"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { pickText } from "@/components/storefront/home/home-utils";
import { CardContent, CardHeader, CardShell } from "@/components/storefront/primitives";
import { FormField, InlineHint, SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getMockCommissionSummaries,
  getMockSellerCases,
  getMockSellerMoneySummary,
  getMockSettlementsForShop,
  getSellerScenario,
  mockSettlements,
} from "@/lib/mock/seller";
import { useSellerPersonaId } from "@/lib/store/seller/hooks";
import {
  useCanManageSellerMoney,
  useSellerMoneyActions,
  useSellerMoneyNote,
  useSellerMoneyReady,
  useSellerMoneySelectedPeriod,
} from "@/lib/store/seller/money-hooks";
import { useSellerShopAccess, useSellerShopId } from "@/lib/store/seller/shop-hooks";
import { SellerFirstPartyNotice } from "../SellerFirstPartyNotice";
import { SellerPageHeader } from "../SellerShell";
import { SellerScenarioState } from "../SellerScenarioState";
import { formatSellerMoney, sellerHref, statusVariant, type SellerTranslator } from "./money-helpers";

export function SellerEarningsView({
  locale,
  scenario,
}: {
  locale: Locale;
  scenario?: string | string[] | null;
}) {
  const t = useTranslations("Seller");
  const tr: SellerTranslator = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const shopId = useSellerShopId();
  const personaId = useSellerPersonaId();
  const access = useSellerShopAccess();
  const ready = useSellerMoneyReady();
  const canManage = useCanManageSellerMoney();
  const { selectPeriod } = useSellerMoneyActions();
  const selectedPeriod = useSellerMoneySelectedPeriod();
  const [errorDismissed, setErrorDismissed] = useState(false);
  const [periodFailure, setPeriodFailure] = useState<string | null>(null);

  const requestedScenario = getSellerScenario(scenario);
  const activeScenario = errorDismissed && requestedScenario === "error" ? "default" : requestedScenario;

  const periodOptions = useMemo(
    () => mockSettlements.filter((item) => item.shopId === shopId),
    [shopId],
  );
  const activePeriod =
    selectedPeriod && periodOptions.some((item) => item.periodId === selectedPeriod)
      ? selectedPeriod
      : periodOptions[0]?.periodId ?? null;

  const summary = shopId && ready && activeScenario !== "loading"
    ? getMockSellerMoneySummary(shopId, { scenario: activeScenario })
    : null;
  const settlementResult = shopId && ready && activeScenario !== "loading"
    ? getMockSettlementsForShop(shopId, { scenario: activeScenario })
    : null;
  const commissionResult = shopId && ready && activeScenario !== "loading"
    ? getMockCommissionSummaries(shopId, { scenario: activeScenario })
    : null;
  const dispute = shopId && personaId && ready
    ? getMockSellerCases(shopId, { personaId, scenario: "default" }).data?.find((item) => item.dispute) ?? null
    : null;

  const settlements =
    settlementResult && (settlementResult.scenario === "default" || settlementResult.scenario === "success")
      ? settlementResult.data
      : [];
  const commissions =
    commissionResult && (commissionResult.scenario === "default" || commissionResult.scenario === "success")
      ? commissionResult.data
      : [];
  const activeSettlement =
    settlements.find((item) => item.periodId === activePeriod) ??
    settlements[0] ??
    null;
  const activeCommissions = commissions.filter((item) => item.periodId === activePeriod);
  const storedNote = useSellerMoneyNote(activeSettlement?.id);

  const header = (
    <SellerPageHeader
      eyebrow={tr("earnings.eyebrow")}
      title={tr("earnings.title")}
      description={tr("earnings.intro")}
    />
  );

  const onSelectPeriod = (periodId: string | null) => {
    if (!personaId) return;
    setPeriodFailure(null);
    const result = selectPeriod(personaId, periodId);
    if (!result.ok) setPeriodFailure(tr(result.error.messageKey));
  };

  if (access === "first_party") {
    return (
      <div className="space-y-6">
        {header}
        <SellerFirstPartyNotice locale={locale} body={tr("earnings.firstPartyBody")} />
      </div>
    );
  }

  if (!shopId || !ready || activeScenario === "loading") {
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

  if (activeScenario === "empty" || (summary?.scenario === "empty" && settlements.length === 0)) {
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
          <Badge variant="outline">{tr("earnings.unconfirmedBadge")}</Badge>
          <h2 className="text-base font-semibold">{tr("earnings.eligibilityTitle")}</h2>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm leading-relaxed">
            {summary && summary.scenario !== "error" && summary.data
              ? pickText(summary.data.eligibility, locale)
              : tr("earnings.eligibilityBody")}
          </p>
          <p className="text-sm text-muted-foreground">{tr("earnings.windowUnconfirmed")}</p>
          {dispute && activeSettlement?.status === "draft" ? (
            <div className="space-y-1 rounded-xl border bg-background/60 p-3">
              <Badge variant="destructive">{tr("sellerSupport.disputeBadge")}</Badge>
              <p className="text-sm">{tr("sellerSupport.disputeNote")}</p>
              <Link
                href={sellerHref(locale, `/seller/support/cases/${dispute.caseId}`)}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                {tr("sellerSupport.viewCase")}
              </Link>
            </div>
          ) : null}
        </CardContent>
      </CardShell>

      <nav aria-label={tr("earnings.periodTitle")} className="flex flex-wrap gap-2">
        {periodOptions.map((item) => (
          <button
            key={item.periodId}
            type="button"
            aria-pressed={activePeriod === item.periodId}
            onClick={() => onSelectPeriod(item.periodId)}
            className={buttonVariants({ variant: activePeriod === item.periodId ? "default" : "outline", size: "sm" })}
          >
            {pickText(item.periodLabel, locale)}
          </button>
        ))}
      </nav>
      <p className="text-sm text-muted-foreground">{tr("earnings.periodHelp")}</p>
      {periodFailure ? <p className="text-sm text-destructive">{periodFailure}</p> : null}

      <CardShell>
        <CardHeader className="space-y-1">
          <h2 className="text-base font-semibold">{tr("earnings.commissionTitle")}</h2>
          <p className="text-sm text-muted-foreground">{tr("earnings.commissionIntro")}</p>
        </CardHeader>
        <CardContent className="space-y-3">
          {activeCommissions.length === 0 ? <InlineHint>{tr("earnings.noCommission")}</InlineHint> : null}
          {activeCommissions.map((item) => (
            <div key={item.id} className="space-y-2 rounded-xl border bg-muted/30 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{item.orderId ?? tr("earnings.noOrderContext")}</p>
                <Badge variant="outline">{tr("earnings.unconfirmedBadge")}</Badge>
                <Badge variant="secondary">{pickText(item.rateLabel, locale)}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {tr("earnings.basisLabel")}: {pickText(item.basis, locale)}
              </p>
              <p className="text-sm font-medium">
                {tr("earnings.amountLabel")}: {formatSellerMoney(item.amountBdt, locale)}
              </p>
            </div>
          ))}
        </CardContent>
      </CardShell>

      <CardShell>
        <CardHeader className="space-y-1">
          <h2 className="text-base font-semibold">{tr("earnings.settlementTitle")}</h2>
          <p className="text-sm text-muted-foreground">{tr("earnings.settlementIntro")}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {activeSettlement ? (
            <div className="space-y-3 rounded-xl border bg-muted/30 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{pickText(activeSettlement.periodLabel, locale)}</p>
                <Badge variant={statusVariant(activeSettlement.status)}>
                  {tr(`earnings.statusLabels.${activeSettlement.status}`)}
                </Badge>
              </div>
              <p className="text-sm font-medium">
                {tr("earnings.amountLabel")}: {formatSellerMoney(activeSettlement.amountBdt, locale)}
              </p>
              <p className="text-sm text-muted-foreground">
                {tr("earnings.orderRefsLabel")}: {activeSettlement.orderRefs.join(", ")}
              </p>
              {activeSettlement.eligibilityNote ? (
                <p className="text-sm">{pickText(activeSettlement.eligibilityNote, locale)}</p>
              ) : null}
            </div>
          ) : (
            <InlineHint>{tr("earnings.noSettlement")}</InlineHint>
          )}

          {canManage && activeSettlement ? (
            <SettlementNoteEditor
              key={activeSettlement.id}
              personaId={personaId}
              settlementId={activeSettlement.id}
              initialNote={storedNote}
            />
          ) : (
            <InlineHint>{tr("earnings.readOnlyNote")}</InlineHint>
          )}
        </CardContent>
      </CardShell>
    </div>
  );
}

function SettlementNoteEditor({
  personaId,
  settlementId,
  initialNote,
}: {
  personaId: string | null;
  settlementId: string;
  initialNote: string;
}) {
  const t = useTranslations("Seller");
  const tr: SellerTranslator = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const { saveNote } = useSellerMoneyActions();
  const [noteInput, setNoteInput] = useState(initialNote);
  const [saveFailure, setSaveFailure] = useState<string | null>(null);
  const [noteSaved, setNoteSaved] = useState(false);

  const saveSettlementNote = () => {
    if (!personaId) return;
    setSaveFailure(null);
    setNoteSaved(false);
    const result = saveNote(personaId, settlementId, noteInput);
    if (!result.ok) {
      setSaveFailure(tr(result.error.messageKey));
      return;
    }
    setNoteSaved(true);
  };

  return (
    <FormField
      label={tr("earnings.noteLabel")}
      htmlFor="seller-settlement-note"
      help={tr("earnings.noteHelp")}
      error={saveFailure ?? undefined}
      success={noteSaved ? tr("earnings.noteSaved") : undefined}
    >
      <div className="space-y-2">
        <textarea
          id="seller-settlement-note"
          rows={3}
          value={noteInput}
          onChange={(event) => {
            setNoteInput(event.target.value);
            setSaveFailure(null);
            setNoteSaved(false);
          }}
          className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <button type="button" onClick={saveSettlementNote} className={buttonVariants({ size: "sm" })}>
          {tr("earnings.noteSave")}
        </button>
      </div>
    </FormField>
  );
}
