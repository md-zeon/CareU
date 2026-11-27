"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { CardContent, CardHeader, CardShell } from "@/components/storefront/primitives";
import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import { getMockSellerApplicationById } from "@/lib/mock/shops";
import { getSellerScenario } from "@/lib/mock/seller";
import { useSellerPersonaId, useSellerStoreHydrated } from "@/lib/store/seller/hooks";
import { SellerFirstPartyNotice } from "./SellerFirstPartyNotice";
import { SellerDocumentChecklist } from "./SellerDocumentChecklist";
import { SellerPageHeader } from "./SellerShell";
import { SellerNotFoundState, SellerScenarioState } from "./SellerScenarioState";

const CAREU_PERSONA_ID = "persona-careu-shop-staff";

export function SellerDocumentsView({
  locale,
  applicationId,
  scenario,
}: {
  locale: Locale;
  applicationId: string;
  scenario?: string | string[] | null;
}) {
  const t = useTranslations("Seller");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const hydrated = useSellerStoreHydrated();
  const personaId = useSellerPersonaId();
  const scenarioResult = getSellerScenario(scenario);
  const [errorDismissed, setErrorDismissed] = useState(false);
  const activeScenario = errorDismissed && scenarioResult === "error" ? "default" : scenarioResult;
  const application = getMockSellerApplicationById(applicationId, { scenario: activeScenario === "default" ? undefined : activeScenario });

  const header = (
    <SellerPageHeader
      eyebrow={tr("documents.eyebrow")}
      title={tr("documents.title")}
      description={tr("documents.intro")}
      actions={
        <Link href={withLocale(locale, "/seller/status")} className={buttonVariants({ variant: "outline", size: "sm" })}>
          {tr("documents.backToStatus")}
        </Link>
      }
    />
  );

  if (!hydrated || !personaId || activeScenario === "loading") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="loading" rows={4} />
      </div>
    );
  }

  if (activeScenario === "error") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="error" rows={4} onRetry={() => setErrorDismissed(true)} />
      </div>
    );
  }

  if (personaId === CAREU_PERSONA_ID) {
    return (
      <div className="space-y-6">
        {header}
        <SellerFirstPartyNotice locale={locale} />
      </div>
    );
  }

  if (activeScenario === "empty" || !application.data) {
    return (
      <div className="space-y-6">
        {header}
        <SellerNotFoundState />
      </div>
    );
  }

  const record = application.data;

  return (
    <div className="space-y-6">
      {header}

      <CardShell>
        <CardHeader className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{tr("documents.privateBadge")}</Badge>
            <Badge variant="secondary">{record.type === "business" ? tr("application.business") : tr("application.individual")}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">{tr("documents.privateNote")}</p>
          <p className="text-sm text-muted-foreground">{tr("documents.noUploadNote")}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <SellerDocumentChecklist locale={locale} type={record.type} scenario="default" />
          <p className="text-xs text-muted-foreground">{tr("documents.retentionNote")}</p>
        </CardContent>
      </CardShell>
    </div>
  );
}
