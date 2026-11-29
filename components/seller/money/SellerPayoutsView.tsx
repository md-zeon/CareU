"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { pickText } from "@/components/storefront/home/home-utils";
import { CardContent, CardHeader, CardShell } from "@/components/storefront/primitives";
import { FormField, InlineHint, SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import { getMockPayoutsForShop, getSellerScenario } from "@/lib/mock/seller";
import { useSellerPersonaId } from "@/lib/store/seller/hooks";
import {
  useCanManageSellerMoney,
  useSellerMoneyActions,
  useSellerMoneyNote,
  useSellerMoneyReady,
} from "@/lib/store/seller/money-hooks";
import { useSellerShopAccess, useSellerShopId } from "@/lib/store/seller/shop-hooks";
import { SellerFirstPartyNotice } from "../SellerFirstPartyNotice";
import { SellerPageHeader } from "../SellerShell";
import { SellerScenarioState } from "../SellerScenarioState";
import { formatSellerMoney, statusVariant, type SellerTranslator } from "./money-helpers";

export function SellerPayoutsView({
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
  const [errorDismissed, setErrorDismissed] = useState(false);
  const [selectedPayoutId, setSelectedPayoutId] = useState<string | null>(null);

  const requestedScenario = getSellerScenario(scenario);
  const activeScenario = errorDismissed && requestedScenario === "error" ? "default" : requestedScenario;
  const result = shopId && ready && activeScenario !== "loading"
    ? getMockPayoutsForShop(shopId, { scenario: activeScenario })
    : null;
  const payouts =
    result && (result.scenario === "default" || result.scenario === "success") ? result.data : [];
  const selectedPayout = payouts.find((item) => item.id === selectedPayoutId) ?? payouts[0] ?? null;
  const activePayoutId = selectedPayout?.id ?? null;
  const storedNote = useSellerMoneyNote(activePayoutId);

  const header = (
    <SellerPageHeader
      eyebrow={tr("payouts.eyebrow")}
      title={tr("payouts.title")}
      description={tr("payouts.intro")}
    />
  );

  if (access === "first_party") {
    return (
      <div className="space-y-6">
        {header}
        <SellerFirstPartyNotice locale={locale} body={tr("payouts.firstPartyBody")} />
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

  if (activeScenario === "empty" || payouts.length === 0) {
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
      <InlineHint>{tr("payouts.noTransferNote")}</InlineHint>

      <CardShell>
        <CardHeader className="space-y-1">
          <h2 className="text-base font-semibold">{tr("payouts.historyTitle")}</h2>
          <p className="text-sm text-muted-foreground">{tr("payouts.historyIntro")}</p>
        </CardHeader>
        <CardContent className="space-y-3">
          {payouts.map((item) => (
            <div key={item.id} className="space-y-3 rounded-xl border bg-muted/30 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{pickText(item.periodLabel, locale)}</p>
                <Badge variant={statusVariant(item.status)}>{tr(`payouts.statusLabels.${item.status}`)}</Badge>
              </div>
              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <p>
                  <span className="text-muted-foreground">{tr("payouts.amountLabel")}: </span>
                  <span className="font-medium">{formatSellerMoney(item.amountBdt, locale)}</span>
                </p>
                <p>
                  <span className="text-muted-foreground">{tr("payouts.methodLabel")}: </span>
                  {pickText(item.methodLabel, locale)}
                </p>
                <p>
                  <span className="text-muted-foreground">{tr("payouts.referenceLabel")}: </span>
                  {item.reference ?? tr("payouts.noReference")}
                </p>
              </div>
              {item.status === "failed" ? (
                <div className="space-y-1 rounded-xl border bg-background/60 p-3">
                  <p className="text-sm font-medium">{tr("payouts.failedTitle")}</p>
                  <p className="text-sm text-muted-foreground">{tr("payouts.failedBody")}</p>
                  {item.reconciliationNote ? (
                    <p className="text-sm">{pickText(item.reconciliationNote, locale)}</p>
                  ) : null}
                </div>
              ) : null}
              <button
                type="button"
                onClick={() => setSelectedPayoutId(item.id)}
                aria-pressed={activePayoutId === item.id}
                className={buttonVariants({ variant: selectedPayout?.id === item.id ? "default" : "outline", size: "sm" })}
              >
                {tr("payouts.selectForNote")}
              </button>
            </div>
          ))}
        </CardContent>
      </CardShell>

      <CardShell>
        <CardHeader className="space-y-1">
          <h2 className="text-base font-semibold">{tr("payouts.noteTitle")}</h2>
          <p className="text-sm text-muted-foreground">{tr("payouts.noteHelp")}</p>
        </CardHeader>
        <CardContent>
          {canManage && selectedPayout ? (
            <PayoutNoteEditor
              key={activePayoutId ?? "none"}
              personaId={personaId}
              payoutId={activePayoutId ?? ""}
              initialNote={storedNote}
            />
          ) : (
            <InlineHint>{tr("payouts.readOnlyNote")}</InlineHint>
          )}
        </CardContent>
      </CardShell>
    </div>
  );
}

function PayoutNoteEditor({
  personaId,
  payoutId,
  initialNote,
}: {
  personaId: string | null;
  payoutId: string;
  initialNote: string;
}) {
  const t = useTranslations("Seller");
  const tr: SellerTranslator = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const { saveNote } = useSellerMoneyActions();
  const [noteInput, setNoteInput] = useState(initialNote);
  const [saveFailure, setSaveFailure] = useState<string | null>(null);
  const [noteSaved, setNoteSaved] = useState(false);

  const savePayoutNote = () => {
    if (!personaId) return;
    setSaveFailure(null);
    setNoteSaved(false);
    const result = saveNote(personaId, payoutId, noteInput);
    if (!result.ok) {
      setSaveFailure(tr(result.error.messageKey));
      return;
    }
    setNoteSaved(true);
  };

  return (
    <FormField
      label={tr("payouts.noteLabel")}
      htmlFor="seller-payout-note"
      help={tr("payouts.noteHelp")}
      error={saveFailure ?? undefined}
      success={noteSaved ? tr("payouts.noteSaved") : undefined}
    >
      <div className="space-y-2">
        <textarea
          id="seller-payout-note"
          rows={3}
          value={noteInput}
          onChange={(event) => {
            setNoteInput(event.target.value);
            setSaveFailure(null);
            setNoteSaved(false);
          }}
          className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <button type="button" onClick={savePayoutNote} className={buttonVariants({ size: "sm" })}>
          {tr("payouts.noteSave")}
        </button>
      </div>
    </FormField>
  );
}
