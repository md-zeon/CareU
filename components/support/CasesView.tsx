"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { PlusIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import {
  categoryLabelKey,
  formatSupportDate,
  listCases,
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
  ListShell,
  ListItem,
  PageContainer,
  PageHeader,
} from "@/components/storefront/primitives";
import { EmptyState, ErrorState, LoadingState } from "@/components/storefront/primitives";
import { withLocale } from "@/components/storefront/home/home-utils";

export function CasesView({ locale, scenario }: { locale: Locale; scenario: SupportScenario }) {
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
    return listCases(customerId, storedCases, scenario);
  }, [customerId, hydrated, retryCount, scenario, storedCases]);

  const newCaseLink = (
    <Link href={withLocale(locale, "/support/contact")} className={buttonVariants({ size: "sm" })}>
      <PlusIcon className="size-4" aria-hidden="true" />
      {tr("contactAction")}
    </Link>
  );

  if (!hydrated || !customerId || scenario.caseVariant === "loading") {
    return (
      <PageContainer className="space-y-6 py-8 sm:py-12">
        <PageHeader eyebrow={tr("casesEyebrow")} title={tr("casesTitle")} description={tr("casesDescription")} />
        <LoadingState title={tr("casesLoadingTitle")} message={tr("casesLoadingMessage")} rows={6} />
      </PageContainer>
    );
  }

  if (scenario.caseVariant === "error" || (result?.ok === false && result.error.retryable)) {
    return (
      <PageContainer className="space-y-6 py-8 sm:py-12">
        <PageHeader eyebrow={tr("casesEyebrow")} title={tr("casesTitle")} description={tr("casesDescription")} />
        <ErrorState
          title={tr("casesErrorTitle")}
          message={tr("casesErrorMessage")}
          retryLabel={tr("retry")}
          onRetry={() => setRetryCount((value) => value + 1)}
        />
      </PageContainer>
    );
  }

  if (!result?.ok) {
    return (
      <PageContainer className="space-y-6 py-8 sm:py-12">
        <PageHeader eyebrow={tr("casesEyebrow")} title={tr("casesTitle")} description={tr("casesDescription")} />
        <EmptyState title={tr("casesEmptyTitle")} message={tr("casesEmptyMessage")} action={newCaseLink} />
      </PageContainer>
    );
  }

  const cases = result.data;

  return (
    <PageContainer className="space-y-6 py-8 sm:py-12">
      <PageHeader
        eyebrow={tr("casesEyebrow")}
        title={tr("casesTitle")}
        description={tr("casesDescription")}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{tr("caseCount", { count: cases.length })}</p>
        {newCaseLink}
      </div>

      {cases.length === 0 ? (
        <EmptyState title={tr("casesEmptyTitle")} message={tr("casesEmptyMessage")} action={newCaseLink} />
      ) : (
        <ListShell>
          {cases.map((item) => (
            <ListItem key={item.caseId}>
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={withLocale(locale, `/support/cases/${encodeURIComponent(item.caseId)}`)}
                    className="text-sm font-semibold hover:underline"
                  >
                    {item.reference}
                  </Link>
                  <Badge variant="secondary">{tr(statusLabelKey(item.status))}</Badge>
                </div>
                <p className="line-clamp-2 text-sm text-muted-foreground">{item.summary}</p>
                <p className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                  <span>{tr(categoryLabelKey(item.category))}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tr("createdLabel")}: {formatSupportDate(item.createdAt, locale)}</span>
                  {item.orderNumber ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{item.orderNumber}</span>
                    </>
                  ) : null}
                </p>
              </div>
              <Link
                href={withLocale(locale, `/support/cases/${encodeURIComponent(item.caseId)}`)}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                {tr("viewCase")}
              </Link>
            </ListItem>
          ))}
        </ListShell>
      )}

      <p className="text-xs leading-5 text-muted-foreground">{tr("prototypeNote")}</p>
    </PageContainer>
  );
}
