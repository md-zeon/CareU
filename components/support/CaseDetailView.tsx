"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeftIcon, ClockIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import {
  categoryLabelKey,
  formatSupportDate,
  getCase,
  priorityLabelKey,
  statusLabelKey,
  type SupportScenario,
} from "@/lib/mock/support";
import {
  useSupportCustomerId,
  useSupportStore,
  useSupportStoreHydrated,
} from "@/lib/store/support/hooks";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  CardContent,
  CardHeader,
  CardShell,
  DetailShell,
  PageContainer,
  PageHeader,
} from "@/components/storefront/primitives";
import { ErrorState, LoadingState } from "@/components/storefront/primitives";
import { pickText, withLocale } from "@/components/storefront/home/home-utils";
import { SupportStatePage } from "./SupportStatePage";

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium">{value}</p>
    </div>
  );
}

export function CaseDetailView({
  locale,
  caseId,
  scenario,
}: {
  locale: Locale;
  caseId: string;
  scenario: SupportScenario;
}) {
  const t = useTranslations("Support");
  const tr = (key: string, values?: Record<string, string | number>) =>
    t(key as Parameters<typeof t>[0], values as Parameters<typeof t>[1]);

  const hydrated = useSupportStoreHydrated();
  const customerId = useSupportCustomerId();
  const storedCases = useSupportStore((state) => state.cases);
  const [retryCount, setRetryCount] = useState(0);

  const result = useMemo(() => {
    void retryCount;
    if (!hydrated || !customerId) return null;
    return getCase(customerId, caseId, storedCases, scenario);
  }, [caseId, customerId, hydrated, retryCount, scenario, storedCases]);

  const backToCases = (
    <Link href={withLocale(locale, "/support/cases")} className={buttonVariants({ variant: "outline", size: "sm" })}>
      <ArrowLeftIcon className="size-4" aria-hidden="true" />
      {tr("backToCases")}
    </Link>
  );

  if (!hydrated || !customerId || scenario.caseVariant === "loading") {
    return (
      <PageContainer className="space-y-6 py-8 sm:py-12">
        <PageHeader eyebrow={tr("detailEyebrow")} title={tr("detailTitle")} description={caseId} />
        <LoadingState title={tr("detailLoadingTitle")} message={tr("detailLoadingMessage")} rows={6} />
      </PageContainer>
    );
  }

  if (scenario.caseVariant === "error" || (result?.ok === false && result.error.retryable)) {
    return (
      <PageContainer className="space-y-6 py-8 sm:py-12">
        <PageHeader eyebrow={tr("detailEyebrow")} title={tr("detailTitle")} description={caseId} />
        <ErrorState
          title={tr("detailErrorTitle")}
          message={tr("detailErrorMessage")}
          retryLabel={tr("retry")}
          onRetry={() => setRetryCount((value) => value + 1)}
        />
        {backToCases}
      </PageContainer>
    );
  }

  if (!result?.ok) {
    return (
      <SupportStatePage
        kind="not_found"
        eyebrow={tr("detailEyebrow")}
        title={tr("caseNotFoundTitle")}
        message={tr(result ? result.error.messageKey : "caseNotFoundMessage")}
        backLabel={tr("backToCases")}
        backHref={withLocale(locale, "/support/cases")}
      />
    );
  }

  const detail = result.data;

  return (
    <PageContainer className="space-y-6 py-8 sm:py-12">
      <PageHeader
        eyebrow={tr("detailEyebrow")}
        title={detail.reference}
        description={tr("detailTitle")}
      />
      <div className="flex flex-wrap gap-2">{backToCases}</div>

      <DetailShell>
        <div className="space-y-4">
          <CardShell>
            <CardHeader>
              <h2 className="text-base font-semibold">{tr("summaryTitle")}</h2>
            </CardHeader>
            <CardContent className="space-y-5">
              <p className="text-sm leading-6">{detail.summary}</p>
              <div className="grid gap-4 rounded-xl border bg-muted/20 p-4 sm:grid-cols-2">
                <MetaRow label={tr("referenceLabel")} value={detail.reference} />
                <MetaRow label={tr("statusLabel")} value={tr(statusLabelKey(detail.status))} />
                <MetaRow label={tr("categoryLabel")} value={tr(categoryLabelKey(detail.category))} />
                <MetaRow label={tr("fieldPriority")} value={tr(priorityLabelKey(detail.priority))} />
                <MetaRow label={tr("createdLabel")} value={formatSupportDate(detail.createdAt, locale)} />
                <MetaRow label={tr("caseUpdatedLabel")} value={formatSupportDate(detail.updatedAt, locale)} />
              </div>
            </CardContent>
          </CardShell>

          <CardShell>
            <CardHeader>
              <h2 className="text-base font-semibold">{tr("timelineTitle")}</h2>
            </CardHeader>
            <CardContent className="space-y-4">
              {detail.events.length === 0 ? (
                <p className="text-sm text-muted-foreground">{tr("detailLoadingMessage")}</p>
              ) : (
                <ol className="space-y-4">
                  {detail.events.map((event) => (
                    <li key={event.eventId} className="flex gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary" aria-hidden="true">
                        <ClockIcon className="size-4" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium">{tr(statusLabelKey(event.status))}</p>
                          <p className="text-xs text-muted-foreground">{formatSupportDate(event.at, locale)}</p>
                        </div>
                        <p className="text-sm text-muted-foreground">{pickText(event.note, locale)}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </CardShell>
        </div>

        <div className="space-y-4">
          {detail.orderNumber ? (
            <CardShell>
              <CardHeader>
                <h2 className="text-base font-semibold">{tr("contextTitle")}</h2>
              </CardHeader>
              <CardContent className="space-y-4">
                <MetaRow label={tr("orderNumberLabel")} value={detail.orderNumber} />
                {detail.shipmentId ? <MetaRow label={tr("shipmentLabel")} value={detail.shipmentId} /> : null}
                {detail.shopName ? (
                  <MetaRow label={tr("shopLabel")} value={pickText(detail.shopName, locale)} />
                ) : null}
                <Badge variant="secondary">{tr(statusLabelKey(detail.status))}</Badge>
              </CardContent>
            </CardShell>
          ) : null}

          <CardShell>
            <CardContent className="space-y-2">
              <p className="text-sm font-medium">{tr("prototypeNote")}</p>
              <Link href={withLocale(locale, "/support/contact")} className={buttonVariants({ variant: "outline", size: "sm" })}>
                {tr("contactAction")}
              </Link>
            </CardContent>
          </CardShell>
        </div>
      </DetailShell>
    </PageContainer>
  );
}
