"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRightIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  CardContent,
  CardHeader,
  CardShell,
  DetailShell,
  ListShell,
  ListItem,
  ResponsiveGrid,
  Stack,
} from "@/components/storefront/primitives";
import { SuccessState } from "@/components/storefront/primitives";
import { pickText, withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import { formatPrice } from "@/lib/catalog/price";
import { getSellerScenario } from "@/lib/mock/seller";
import { getMockShopById, getMockShopSummary, type MockShopSummaryCard } from "@/lib/mock/shops";
import {
  useSellerShopAccess,
  useSellerShopDisplayStatus,
  useSellerShopId,
  useSellerShopReady,
} from "@/lib/store/seller/shop-hooks";
import { SellerPageHeader } from "./SellerShell";
import { SellerScenarioState } from "./SellerScenarioState";

function displayCardValue(card: MockShopSummaryCard, locale: Locale): string {
  if (card.id === "sales") {
    try {
      return formatPrice(BigInt(card.value), locale);
    } catch {
      return String(card.value);
    }
  }
  return new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD").format(Number(card.value));
}

export function SellerDashboardView({
  locale,
  scenario,
}: {
  locale: Locale;
  scenario?: string | string[] | null;
}) {
  const t = useTranslations("Seller");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const ready = useSellerShopReady();
  const personaId = useSellerShopAccess();
  const shopId = useSellerShopId();
  const access = personaId;
  const status = useSellerShopDisplayStatus();
  const [errorDismissed, setErrorDismissed] = useState(false);
  const requestedScenario = getSellerScenario(scenario);
  const activeScenario = errorDismissed && requestedScenario === "error" ? "default" : requestedScenario;

  const header = (
    <SellerPageHeader
      eyebrow={tr("dashboard.eyebrow")}
      title={tr("dashboard.title")}
      description={tr("dashboard.intro")}
    />
  );

  if (!ready || !shopId || !access || activeScenario === "loading") {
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

  if (activeScenario === "empty") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="empty" rows={4} />
      </div>
    );
  }

  const shopResult = getMockShopById(shopId);
  const shop = shopResult.scenario === "default" || shopResult.scenario === "success" ? shopResult.data : null;
  const summary = getMockShopSummary(shopId);
  const roleNoteKey = access === "first_party" ? "dashboard.firstPartyReadOnlyNote" : "dashboard.readOnlyNote";

  const quickLinks = [
    {
      key: "dashboard.quickProfile",
      note: "dashboard.quickProfileNote",
      href: "/seller/profile",
    },
    {
      key: "dashboard.quickStaff",
      note: "dashboard.quickStaffNote",
      href: "/seller/staff",
    },
    {
      key: "dashboard.quickStatus",
      note: "dashboard.quickStatusNote",
      href: "/seller/shop-status",
    },
  ] as const;

  return (
    <div className="space-y-6">
      {header}

      {activeScenario === "success" ? (
        <SuccessState title={tr("states.successTitle")} message={tr("states.successMessage")} />
      ) : null}

      {access !== "owner" ? (
        <p className="rounded-2xl border bg-muted/40 px-4 py-3 text-sm text-muted-foreground" role="note">
          {tr(roleNoteKey)}
        </p>
      ) : null}

      <DetailShell>
        <Stack>
          <CardShell>
            <CardHeader className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-base font-semibold">{tr("dashboard.summaryTitle")}</h2>
                <p className="text-xs text-muted-foreground">{tr("dashboard.summaryNote")}</p>
              </div>
              <Badge variant="outline">{tr(`shopStatus.statusLabels.${status}`)}</Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <ResponsiveGrid className="sm:grid-cols-2 xl:grid-cols-4">
                {summary.cards.map((card) => (
                  <div key={card.id} className="rounded-xl border bg-muted/30 p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {tr(`dashboard.cardLabels.${card.id}`)}
                    </p>
                    <p className="mt-2 text-xl font-semibold tracking-tight">{displayCardValue(card, locale)}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {tr("dashboard.periodToday")} · {tr(`dashboard.trendLabels.${card.trend}`)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{tr(`dashboard.cardHelp.${card.id}`)}</p>
                  </div>
                ))}
              </ResponsiveGrid>
              {shop ? (
                <p className="text-xs text-muted-foreground">
                  {tr("viewingAs")}: {pickText(shop.name, locale)} · {shop.slug}
                </p>
              ) : null}
            </CardContent>
          </CardShell>

          <CardShell>
            <CardHeader>
              <h2 className="text-base font-semibold">{tr("dashboard.alertTitle")}</h2>
            </CardHeader>
            <CardContent>
              {summary.alerts.length ? (
                <ListShell>
                  {summary.alerts.map((alert) => (
                    <ListItem key={alert}>
                      <p className="text-sm leading-relaxed">{tr(`dashboard.alerts.${alert}`)}</p>
                      <Badge variant="secondary">{tr("dashboard.alertTitle")}</Badge>
                    </ListItem>
                  ))}
                </ListShell>
              ) : (
                <p className="text-sm text-muted-foreground">{tr("states.emptyMessage")}</p>
              )}
            </CardContent>
          </CardShell>
        </Stack>

        <Stack>
          <CardShell>
            <CardHeader>
              <h2 className="text-base font-semibold">{tr("dashboard.quickTitle")}</h2>
            </CardHeader>
            <CardContent>
              <ListShell>
                {quickLinks.map((link) => (
                  <ListItem key={link.href}>
                    <div className="space-y-1">
                      <p className="text-sm font-medium">{tr(link.key)}</p>
                      <p className="text-xs text-muted-foreground">{tr(link.note)}</p>
                    </div>
                    <Link
                      href={withLocale(locale, link.href)}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      {tr(link.key)}
                      <ArrowRightIcon className="size-4" aria-hidden="true" />
                    </Link>
                  </ListItem>
                ))}
              </ListShell>
            </CardContent>
          </CardShell>
        </Stack>
      </DetailShell>
    </div>
  );
}
