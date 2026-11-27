"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { CardContent, CardHeader, CardShell, DetailShell, ListItem, ListShell, Stack } from "@/components/storefront/primitives";
import { pickText, withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import { getMockSellerApplications } from "@/lib/mock/shops";
import type { MockSellerApplication } from "@/lib/mock/shops/types";
import { getSellerApplicationStatus, getSellerScenario, type SellerApplicationStatusView } from "@/lib/mock/seller";
import { useSellerPersonaId, useSellerStore, useSellerStoreHydrated } from "@/lib/store/seller/hooks";
import { SellerFirstPartyNotice } from "./SellerFirstPartyNotice";
import { SellerPageHeader } from "./SellerShell";
import { SellerScenarioState } from "./SellerScenarioState";

const CAREU_PERSONA_ID = "persona-careu-shop-staff";

function pickApplicationForPersona(
  personaId: string | null,
  status: SellerApplicationStatusView,
): MockSellerApplication | null {
  if (!personaId || personaId === CAREU_PERSONA_ID) return null;
  const result = getMockSellerApplications({ personaId });
  if (result.scenario === "loading" || result.scenario === "error" || result.scenario === "empty") return null;
  const list = result.data;
  const exact = list.find((item) => item.status === status);
  if (exact) return exact;
  if (list.length === 1) return list[0];
  if (status === "draft") return null;
  return list[0] ?? null;
}

export function SellerStatusView({
  locale,
  scenario,
  status,
}: {
  locale: Locale;
  scenario?: string | string[] | null;
  status?: string | string[] | null;
}) {
  const t = useTranslations("Seller");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const hydrated = useSellerStoreHydrated();
  const personaId = useSellerPersonaId();
  const draft = useSellerStore((state) => state.draft);
  const submitted = useSellerStore((state) => state.submitted);
  const shopSetup = useSellerStore((state) => state.shopSetup);
  const [errorDismissed, setErrorDismissed] = useState(false);
  const scenarioResult = getSellerScenario(scenario);
  const queryStatus = getSellerApplicationStatus(status, "submitted");
  const activeScenario = errorDismissed && scenarioResult === "error" ? "default" : scenarioResult;

  const derivedStatus = useMemo<SellerApplicationStatusView>(() => {
    if (personaId === CAREU_PERSONA_ID) return "approved";
    if (shopSetup) return "approved";
    if (submitted) return "submitted";
    if (draft) return "draft";
    return queryStatus;
  }, [draft, personaId, queryStatus, shopSetup, submitted]);

  const application = useMemo(
    () => (personaId === CAREU_PERSONA_ID ? null : pickApplicationForPersona(personaId, derivedStatus)),
    [derivedStatus, personaId],
  );

  const header = (
    <SellerPageHeader
      eyebrow={tr("status.eyebrow")}
      title={tr("status.title")}
      description={tr("status.intro")}
    />
  );

  if (!hydrated || !personaId || activeScenario === "loading") {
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

  if (personaId === CAREU_PERSONA_ID) {
    return (
      <div className="space-y-6">
        {header}
        <SellerFirstPartyNotice locale={locale} title={tr("firstPartyBadge")} body={tr("setup.firstPartyBody")} />
        <CardShell>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{tr("status.statusLabels.approved")}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{tr("status.approvedNext")}</p>
            <Link href={withLocale(locale, "/seller/setup")} className={buttonVariants({ size: "sm" })}>
              {tr("status.startSetup")}
            </Link>
          </CardContent>
        </CardShell>
      </div>
    );
  }

  if (activeScenario === "empty") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState
          scenario="empty"
          rows={4}
          emptyAction={
            <Link href={withLocale(locale, "/seller/apply")} className={buttonVariants({ size: "sm" })}>
              {tr("entry.applyAction")}
            </Link>
          }
        />
      </div>
    );
  }

  const nextKey = `status.${derivedStatus === "needs_changes" ? "needsChangesNext" : `${derivedStatus}Next`}` as
    | "status.draftNext"
    | "status.submittedNext"
    | "status.approvedNext"
    | "status.rejectedNext"
    | "status.needsChangesNext";

  const documentsId = application?.id ?? "app-2";

  return (
    <div className="space-y-6">
      {header}

      <DetailShell>
        <CardShell>
          <CardHeader className="space-y-2">
            <h2 className="text-base font-semibold">{tr("status.statusLabel")}</h2>
            <Badge variant="secondary">{tr(`status.statusLabels.${derivedStatus}`)}</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            {application?.submittedAt ? (
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{tr("status.submittedAt")}: </span>
                {application.submittedAt}
              </p>
            ) : null}

            {application?.rejectionReason ? (
              <div className="space-y-1">
                <p className="text-sm font-medium">{tr("status.rejectionReason")}</p>
                <p className="text-sm text-muted-foreground">{pickText(application.rejectionReason, locale)}</p>
              </div>
            ) : application?.reviewNotes ? (
              <div className="space-y-1">
                <p className="text-sm font-medium">{tr("status.reviewNotes")}</p>
                <p className="text-sm text-muted-foreground">{pickText(application.reviewNotes, locale)}</p>
              </div>
            ) : null}

            <div className="space-y-1">
              <p className="text-sm font-medium">{tr("status.nextTitle")}</p>
              <p className="text-sm text-muted-foreground">{tr(nextKey)}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link href={withLocale(locale, `/seller/applications/${documentsId}/documents`)} className={buttonVariants({ variant: "outline", size: "sm" })}>
                {tr("status.documentsLink")}
              </Link>
              {derivedStatus === "rejected" || derivedStatus === "needs_changes" ? (
                <Link href={withLocale(locale, `/seller/apply?correction=${derivedStatus}`)} className={buttonVariants({ size: "sm" })}>
                  {tr("status.resubmit")}
                </Link>
              ) : null}
              {derivedStatus === "approved" ? (
                <Link href={withLocale(locale, "/seller/setup")} className={buttonVariants({ size: "sm" })}>
                  {tr("status.startSetup")}
                </Link>
              ) : null}
            </div>
          </CardContent>
        </CardShell>

        <Stack>
          <CardShell>
            <CardHeader>
              <h2 className="text-base font-semibold">{tr("status.historyTitle")}</h2>
            </CardHeader>
            <CardContent>
              {application ? (
                <ListShell>
                  {application.submissionHistory.map((event) => (
                    <ListItem key={`${event.status}-${event.at}`}>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{tr(`status.statusLabels.${event.status}`)}</p>
                        {event.note ? <p className="text-xs text-muted-foreground">{pickText(event.note, locale)}</p> : null}
                      </div>
                      <span className="text-xs text-muted-foreground">{event.at}</span>
                    </ListItem>
                  ))}
                </ListShell>
              ) : (
                <p className="text-sm text-muted-foreground">{tr("states.emptyMessage")}</p>
              )}
            </CardContent>
          </CardShell>
        </Stack>
      </DetailShell>
    </div>
  );
}
