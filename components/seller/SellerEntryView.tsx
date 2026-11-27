"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRightIcon, ClipboardCheckIcon, FileCheck2Icon, StoreIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { CardContent, CardHeader, CardShell, ListItem, ListShell, ResponsiveGrid } from "@/components/storefront/primitives";
import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import type { MockScenario } from "@/lib/mock/types";
import { useSellerPersonaId, useSellerStore, useSellerStoreHydrated } from "@/lib/store/seller/hooks";
import { SellerFirstPartyNotice } from "./SellerFirstPartyNotice";
import { SellerPageHeader } from "./SellerShell";
import { SellerScenarioState } from "./SellerScenarioState";

const CAREU_PERSONA_ID = "persona-careu-shop-staff";

export function SellerEntryView({ locale, scenario }: { locale: Locale; scenario: MockScenario }) {
  const t = useTranslations("Seller");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const hydrated = useSellerStoreHydrated();
  const personaId = useSellerPersonaId();
  const draft = useSellerStore((state) => state.draft);
  const submitted = useSellerStore((state) => state.submitted);
  const shopSetup = useSellerStore((state) => state.shopSetup);
  const [errorDismissed, setErrorDismissed] = useState(false);
  const activeScenario = errorDismissed && scenario === "error" ? "default" : scenario;

  const header = (
    <SellerPageHeader
      eyebrow={tr("entry.eyebrow")}
      title={tr("entry.title")}
      description={tr("entry.intro")}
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

  const stateBlock = (
    <SellerScenarioState
      scenario={activeScenario}
      rows={6}
      onRetry={() => setErrorDismissed(true)}
      emptyAction={
        personaId === CAREU_PERSONA_ID ? null : (
          <Link href={withLocale(locale, "/seller/apply")} className={buttonVariants({ size: "sm" })}>
            {tr("entry.applyAction")}
          </Link>
        )
      }
    />
  );
  if (activeScenario === "error" || activeScenario === "empty") {
    return (
      <div className="space-y-6">
        {header}
        {stateBlock}
      </div>
    );
  }

  if (personaId === CAREU_PERSONA_ID) {
    return (
      <div className="space-y-6">
        {header}
        <SellerFirstPartyNotice locale={locale} title={tr("firstPartyBadge")} />
      </div>
    );
  }

  const progress = shopSetup ? "approved" : submitted ? "submitted" : draft ? "draft" : "draft";
  const cards = [
    {
      key: "apply",
      icon: FileCheck2Icon,
      title: tr("entry.applyTitle"),
      body: tr("entry.applyBody"),
      label: tr("entry.applyAction"),
      href: "/seller/apply",
      variant: "default" as const,
    },
    {
      key: "status",
      icon: ClipboardCheckIcon,
      title: tr("entry.statusTitle"),
      body: tr("entry.statusBody"),
      label: tr("entry.statusAction"),
      href: "/seller/status",
      variant: "outline" as const,
    },
    {
      key: "setup",
      icon: StoreIcon,
      title: tr("entry.setupTitle"),
      body: tr("entry.setupBody"),
      label: tr("entry.setupAction"),
      href: "/seller/setup",
      variant: "outline" as const,
    },
  ];

  return (
    <div className="space-y-6">
      {header}

      {activeScenario === "success" ? (
        <CardShell className="border-emerald-500/30">
          <CardContent className="space-y-1">
            <p className="text-base font-semibold">{tr("application.successTitle")}</p>
            <p className="text-sm text-muted-foreground">{tr("application.successMessage")}</p>
          </CardContent>
        </CardShell>
      ) : null}

      <CardShell>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{tr("entry.progressTitle")}</h2>
            <Badge variant="secondary">{tr(`status.statusLabels.${progress}`)}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <ResponsiveGrid>
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <CardShell key={card.key} className="h-full">
                  <CardContent className="flex h-full flex-col gap-3">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-foreground" aria-hidden="true">
                      <Icon className="size-5" />
                    </div>
                    <h3 className="text-base font-semibold">{card.title}</h3>
                    <p className="flex-1 text-sm leading-relaxed text-muted-foreground">{card.body}</p>
                    <Link href={withLocale(locale, card.href)} className={buttonVariants({ variant: card.variant, size: "sm" })}>
                      {card.label}
                      <ArrowRightIcon className="size-4" aria-hidden="true" />
                    </Link>
                  </CardContent>
                </CardShell>
              );
            })}
          </ResponsiveGrid>
        </CardContent>
      </CardShell>

      <CardShell>
        <CardHeader>
          <h2 className="text-base font-semibold">{tr("entry.reviewTitle")}</h2>
        </CardHeader>
        <CardContent>
          <ListShell>
            {[tr("entry.reviewOne"), tr("entry.reviewTwo"), tr("entry.reviewThree")].map((item) => (
              <ListItem key={item}>
                <span className="text-sm">{item}</span>
              </ListItem>
            ))}
          </ListShell>
        </CardContent>
      </CardShell>
    </div>
  );
}
