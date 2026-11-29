"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { CardContent, CardHeader, CardShell, ListItem, ListShell } from "@/components/storefront/primitives";
import { FormField, InlineHint, SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import { getMockSellerCases, getSellerScenario } from "@/lib/mock/seller";
import { useSellerPersonaId } from "@/lib/store/seller/hooks";
import { useSellerShopId } from "@/lib/store/seller/shop-hooks";
import {
  useSellerSupportCaseDraft,
  useSellerSupportDraftActions,
  useSellerSupportDraftReady,
} from "@/lib/store/seller/support-draft-hooks";
import {
  SELLER_SUPPORT_ATTACHMENT_KEYS,
  SELLER_SUPPORT_CASE_TYPES,
  type SellerSupportAttachmentKey,
  type SellerSupportCaseType,
  type SellerSupportDraft,
} from "@/lib/store/seller/support-draft-types";
import { SellerPageHeader } from "../SellerShell";
import { SellerScenarioState } from "../SellerScenarioState";
import { caseStatusVariant, sellerCaseHref, type SellerSupportTranslator } from "./support-helpers";

export function SellerCasesListView({
  locale,
  scenario,
}: {
  locale: Locale;
  scenario?: string | string[] | null;
}) {
  const t = useTranslations("Seller");
  const tr: SellerSupportTranslator = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const shopId = useSellerShopId();
  const personaId = useSellerPersonaId();
  const ready = useSellerSupportDraftReady();
  const storedDraft = useSellerSupportCaseDraft();
  const [errorDismissed, setErrorDismissed] = useState(false);

  const requestedScenario = getSellerScenario(scenario);
  const activeScenario = errorDismissed && requestedScenario === "error" ? "default" : requestedScenario;
  const result = shopId && personaId && ready && activeScenario !== "loading"
    ? getMockSellerCases(shopId, { personaId, scenario: activeScenario })
    : null;
  const cases =
    result && (result.scenario === "default" || result.scenario === "success") ? result.data : [];

  const header = (
    <SellerPageHeader
      eyebrow={tr("sellerSupport.eyebrow")}
      title={tr("sellerSupport.listTitle")}
      description={tr("sellerSupport.intro")}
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

  return (
    <div className="space-y-6">
      {header}
      {activeScenario === "success" ? (
        <SuccessState title={tr("states.successTitle")} message={tr("states.successMessage")} />
      ) : null}
      <InlineHint>{tr("sellerSupport.prototypeNote")}</InlineHint>
      <InlineHint>{tr("sellerSupport.separateNote")}</InlineHint>

      <CardShell>
        <CardHeader className="space-y-1">
          <h2 className="text-base font-semibold">{tr("sellerSupport.newCaseTitle")}</h2>
          <p className="text-sm text-muted-foreground">{tr("sellerSupport.newCaseIntro")}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <SellerCaseDraftForm
            key={storedDraft ? `${storedDraft.updatedAt}:${storedDraft.caseType}` : "empty"}
            personaId={personaId}
            initialDraft={storedDraft}
          />
        </CardContent>
      </CardShell>

      <CardShell>
        <CardHeader className="space-y-1">
          <h2 className="text-base font-semibold">{tr("sellerSupport.casesTitle")}</h2>
          <p className="text-sm text-muted-foreground">{tr("sellerSupport.casesIntro")}</p>
        </CardHeader>
        <CardContent>
          {activeScenario === "empty" || cases.length === 0 ? (
            <SellerScenarioState scenario="empty" rows={5} />
          ) : (
            <ListShell>
              {cases.map((item) => (
                <ListItem key={item.caseId}>
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{item.reference}</p>
                      <Badge variant={caseStatusVariant(item.status)}>
                        {tr(`sellerSupport.statusLabels.${item.status}`)}
                      </Badge>
                      {item.dispute ? (
                        <Badge variant="destructive">{tr("sellerSupport.disputeBadge")}</Badge>
                      ) : null}
                    </div>
                    <p className="text-sm text-muted-foreground">{item.summary}</p>
                    <p className="text-sm text-muted-foreground">
                      {tr("sellerSupport.updatedLabel")}: {new Date(item.updatedAt).toLocaleDateString(locale)}
                    </p>
                    {item.dispute ? <p className="text-sm">{tr("sellerSupport.disputeNote")}</p> : null}
                  </div>
                  <Link
                    href={sellerCaseHref(locale, item.caseId)}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    {tr("sellerSupport.viewCase")}
                  </Link>
                </ListItem>
              ))}
            </ListShell>
          )}
        </CardContent>
      </CardShell>
    </div>
  );
}

function SellerCaseDraftForm({
  personaId,
  initialDraft,
}: {
  personaId: string | null;
  initialDraft: SellerSupportDraft | null;
}) {
  const t = useTranslations("Seller");
  const tr: SellerSupportTranslator = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const actions = useSellerSupportDraftActions();
  const [caseType, setCaseType] = useState<SellerSupportCaseType>(initialDraft?.caseType ?? "delivery");
  const [description, setDescription] = useState(initialDraft?.description ?? "");
  const [attachments, setAttachments] = useState<SellerSupportAttachmentKey[]>(
    initialDraft?.attachmentPlaceholderKeys ?? [],
  );
  const [failure, setFailure] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const saveDraft = () => {
    if (!personaId) return;
    setFailure(null);
    setSaved(false);
    const result = actions.saveCaseDraft(personaId, {
      caseType,
      description,
      attachmentPlaceholderKeys: attachments,
      updatedAt: new Date().toISOString(),
    });
    if (!result.ok) {
      setFailure(tr(result.error.messageKey));
      return;
    }
    setSaved(true);
  };

  const toggleAttachment = (key: SellerSupportAttachmentKey) => {
    setSaved(false);
    setAttachments((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
  };

  return (
    <>
      <FormField
        label={tr("sellerSupport.caseTypeLabel")}
        htmlFor="seller-case-type"
        error={failure ?? undefined}
        success={saved ? tr("sellerSupport.draftSavedTitle") : undefined}
      >
        <select
          id="seller-case-type"
          value={caseType}
          onChange={(event) => {
            setCaseType(event.target.value as SellerSupportCaseType);
            setSaved(false);
          }}
          className="h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {SELLER_SUPPORT_CASE_TYPES.map((item) => (
            <option key={item} value={item}>
              {tr(`sellerSupport.caseTypeLabels.${item}`)}
            </option>
          ))}
        </select>
      </FormField>

      <FormField
        label={tr("sellerSupport.descriptionLabel")}
        htmlFor="seller-case-description"
        help={tr("sellerSupport.descriptionHelp")}
      >
        <textarea
          id="seller-case-description"
          rows={4}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            setFailure(null);
            setSaved(false);
          }}
          className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </FormField>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{tr("sellerSupport.attachmentsTitle")}</legend>
        {SELLER_SUPPORT_ATTACHMENT_KEYS.map((key) => (
          <label key={key} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={attachments.includes(key)}
              onChange={() => toggleAttachment(key)}
              className="size-4 rounded border border-input"
            />
            {tr(`sellerSupport.attachmentLabels.${key}`)}
          </label>
        ))}
        <p className="text-sm text-muted-foreground">{tr("sellerSupport.attachmentsNote")}</p>
      </fieldset>

      <button type="button" onClick={saveDraft} className={buttonVariants({ size: "sm" })}>
        {tr("sellerSupport.saveDraft")}
      </button>
      {saved ? (
        <SuccessState title={tr("sellerSupport.draftSavedTitle")} message={tr("sellerSupport.draftSavedMessage")} />
      ) : null}
    </>
  );
}
