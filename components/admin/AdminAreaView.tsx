"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { CardShell, CardContent, ResponsiveGrid, Stack } from "@/components/storefront/primitives";
import { EmptyState, ErrorState, LoadingState, SuccessState } from "@/components/storefront/states/StateBlocks";
import { pickText, withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import {
  canAccessAdminArea,
  getAdminAreaBySlug,
  getAdminAreaLanding,
  getAdminRoleLabel,
} from "@/lib/mock/platform-admin";
import type { AdminSummaryCard } from "@/lib/mock/platform-admin";
import type { MockScenario } from "@/lib/mock/types";
import { usePrototypeSession } from "@/lib/prototype/session";
import { cn } from "@/lib/utils";
import { AdminAccessState } from "./AdminStates";

const summaryToneClasses = {
  default: "",
  success: "border-emerald-500/30",
  warning: "border-amber-500/30",
  danger: "border-destructive/30",
} as const;

function SummaryCard({ card, locale }: { card: AdminSummaryCard; locale: Locale }) {
  return (
    <CardShell className={cn("h-full", card.tone ? summaryToneClasses[card.tone] : undefined)}>
      <CardContent className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">{pickText(card.label, locale)}</p>
        <p className="text-2xl font-semibold tracking-tight">{card.value}</p>
        {card.detail ? <p className="text-xs text-muted-foreground">{pickText(card.detail, locale)}</p> : null}
      </CardContent>
    </CardShell>
  );
}

export function AdminAreaView({
  locale,
  slug,
  scenario,
}: {
  locale: Locale;
  slug: string;
  scenario: MockScenario;
}) {
  const t = useTranslations("Admin");
  const router = useRouter();
  const { activePersona } = usePrototypeSession();
  const roleKey = activePersona.kind === "platform" ? activePersona.platformRole : undefined;
  const area = getAdminAreaBySlug(slug);

  if (!area || area.slug === "overview") {
    return <AdminAccessState kind="not-found" locale={locale} />;
  }

  if (!roleKey) return null;

  if (!canAccessAdminArea(roleKey, slug)) {
    return <AdminAccessState kind="no-access" locale={locale} />;
  }

  const landingResult = getAdminAreaLanding(slug, roleKey, { scenario });
  if (!landingResult) {
    return <AdminAccessState kind="not-found" locale={locale} />;
  }

  const roleLabel = getAdminRoleLabel(roleKey);
  const areaLabel = pickText(area.label, locale);
  const headline = landingResult.scenario === "loading" || landingResult.scenario === "error" ? areaLabel : pickText(landingResult.data.headline, locale);

  return (
    <Stack className="gap-6">
      <div>
        <Link
          href={withLocale(locale, "/admin")}
          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          {t("access.backToOverview")}
        </Link>
      </div>

      {landingResult.scenario === "loading" ? (
        <LoadingState title={t("area.loadingTitle")} message={t("area.loadingMessage")} rows={5} />
      ) : null}

      {landingResult.scenario === "error" ? (
        <ErrorState
          title={t("area.errorTitle")}
          message={locale === "bn" ? landingResult.message.bn : landingResult.message.en}
          retryLabel={t("area.retry")}
          onRetry={() => router.replace(withLocale(locale, area.href))}
        />
      ) : null}

      {landingResult.scenario === "empty" ? (
        <EmptyState title={t("area.emptyTitle")} message={t("area.emptyMessage")} />
      ) : null}

      {landingResult.scenario === "success" ? (
        <SuccessState title={t("area.successTitle")} message={t("area.successMessage")} />
      ) : null}

      {landingResult.scenario === "default" || landingResult.scenario === "success" ? (
        <>
          <header className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("area.eyebrow")}</p>
              {landingResult.data.emphasis !== "none" ? (
                <Badge variant="secondary">
                  {landingResult.data.emphasis === "support" ? t("area.supportEmphasis") : t("area.financeEmphasis")}
                </Badge>
              ) : null}
              {roleLabel ? <Badge variant="outline">{pickText(roleLabel, locale)}</Badge> : null}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{headline}</h1>
            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {pickText(landingResult.data.summary, locale)}
            </p>
            {landingResult.data.emphasis !== "none" ? (
              <p className="text-xs text-muted-foreground">{t("area.separationNote")}</p>
            ) : null}
          </header>

          <section className="space-y-3" aria-label={t("area.atAGlance")}>
            <h2 className="text-sm font-semibold">{t("area.atAGlance")}</h2>
            <ResponsiveGrid>
              {landingResult.data.summaryCards.map((card) => (
                <SummaryCard key={card.id} card={card} locale={locale} />
              ))}
            </ResponsiveGrid>
          </section>

          <section className="space-y-3" aria-label={t("area.plannedActions")}>
            <div className="space-y-1">
              <h2 className="text-sm font-semibold">{t("area.plannedActions")}</h2>
              <p className="text-xs text-muted-foreground">{t("area.plannedNote")}</p>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {landingResult.data.placeholderActions.map((action) => (
                <CardShell key={action.id} className="h-full">
                  <CardContent className="flex h-full flex-col items-start gap-3">
                    <div className="space-y-1">
                      <p className="text-sm font-medium">{pickText(action.label, locale)}</p>
                      <p className="text-xs leading-relaxed text-muted-foreground">{pickText(action.description, locale)}</p>
                    </div>
                    <Button type="button" variant="outline" size="sm" disabled className="mt-auto">
                      {pickText(action.label, locale)}
                    </Button>
                  </CardContent>
                </CardShell>
              ))}
            </div>
          </section>

          <Link href={withLocale(locale, "/admin")} className={cn(buttonVariants({ variant: "secondary" }), "w-fit")}>
            {t("access.backToOverview")}
          </Link>
        </>
      ) : null}
    </Stack>
  );
}
