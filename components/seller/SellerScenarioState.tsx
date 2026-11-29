"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { EmptyState, ErrorState, LoadingState } from "@/components/storefront/primitives";
import type { MockScenario } from "@/lib/mock/types";

export function SellerScenarioState({
  scenario,
  rows = 5,
  emptyAction,
  onRetry,
}: {
  scenario: MockScenario;
  rows?: number;
  emptyAction?: ReactNode;
  onRetry?: () => void;
}) {
  const t = useTranslations("Seller");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);

  if (scenario === "loading") {
    return <LoadingState title={tr("states.loadingTitle")} message={tr("states.loadingMessage")} rows={rows} />;
  }

  if (scenario === "error") {
    return (
      <ErrorState
        title={tr("states.errorTitle")}
        message={tr("states.errorMessage")}
        retryLabel={tr("states.retry")}
        onRetry={onRetry}
      />
    );
  }

  if (scenario === "empty") {
    return <EmptyState title={tr("states.emptyTitle")} message={tr("states.emptyMessage")} action={emptyAction} />;
  }

  return null;
}

export function SellerNotFoundState() {
  const t = useTranslations("Seller");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  return <EmptyState title={tr("states.notFoundTitle")} message={tr("states.notFoundMessage")} />;
}
