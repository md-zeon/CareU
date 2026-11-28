"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { LockKeyhole, SearchX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { CardShell, CardContent, CardHeader } from "@/components/storefront/primitives";
import { EmptyState, ErrorState, LoadingState } from "@/components/storefront/states/StateBlocks";
import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import type { LocalizedText } from "@/lib/mock/types";
import { usePrototypeSession } from "@/lib/prototype/session";

type InlineKind = "chart" | "table" | "alerts";

export function AdminInlineState({
  kind,
  locale,
  scenario,
  message,
  onRetry,
}: {
  kind: InlineKind;
  locale: Locale;
  scenario: "loading" | "empty" | "error";
  message?: LocalizedText;
  onRetry?: () => void;
}) {
  const t = useTranslations("Admin");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const retryLabel = tr("state.retry");

  if (scenario === "loading") {
    return (
      <LoadingState
        title={tr(`state.${kind}Loading`)}
        rows={kind === "chart" ? 3 : 4}
        className="min-h-40"
      />
    );
  }

  if (scenario === "empty") {
    return <EmptyState title={tr(`state.${kind}Empty`)} className="min-h-40" />;
  }

  return (
    <ErrorState
      title={tr(`state.${kind}Error`)}
      message={message ? (locale === "bn" ? message.bn : message.en) : undefined}
      retryLabel={onRetry ? retryLabel : undefined}
      onRetry={onRetry}
      className="min-h-40"
    />
  );
}

export function AdminAccessState({
  kind,
  locale,
}: {
  kind: "no-access" | "not-found";
  locale: Locale;
}) {
  const t = useTranslations("Admin");
  const { openPanel } = usePrototypeSession();
  const isNoAccess = kind === "no-access";

  return (
    <CardShell className="mx-auto max-w-2xl">
      <CardHeader className="space-y-3">
        <Badge variant="secondary" className="w-fit gap-1">
          {isNoAccess ? <LockKeyhole className="size-3.5" aria-hidden="true" /> : <SearchX className="size-3.5" aria-hidden="true" />}
          {isNoAccess ? t("access.restrictedArea") : t("access.notFoundTitle")}
        </Badge>
        <h1 className="text-2xl font-semibold tracking-tight">
          {isNoAccess ? t("access.noAccessTitle") : t("access.notFoundTitle")}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {isNoAccess ? t("access.noAccessMessage") : t("access.notFoundMessage")}
        </p>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Link href={withLocale(locale, "/admin")} className={buttonVariants()}>
          {t("access.backToOverview")}
        </Link>
        <Button type="button" variant="outline" onClick={openPanel}>
          {t("access.switchPersona")}
        </Button>
      </CardContent>
    </CardShell>
  );
}
