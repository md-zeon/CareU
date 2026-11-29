import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import {
  DISPUTE_STATUSES,
  ELIGIBILITY_STATUSES,
  PAYOUT_BATCH_STATUSES,
  REFUND_STATUSES,
  RETURN_STATUSES,
  SUPPORT_CASE_STATUSES,
  parseReturnsSupportFilter,
  parseReturnsSupportPage,
  parseReturnsSupportScenario,
  parseReturnsSupportSort,
  parseReturnsSupportStatus,
  type ReturnsSupportAreaId,
  type ReturnsSupportFilter,
  type ReturnsSupportScenario,
  type ReturnsSupportSort,
} from "@/lib/mock/platform-admin/returns-support";

export type ReturnsSupportSearchParams = {
  scenario?: string | string[] | undefined;
  status?: string | string[] | undefined;
  filter?: string | string[] | undefined;
  sort?: string | string[] | undefined;
  page?: string | string[] | undefined;
};

export type ReturnsSupportParsedQuery = {
  scenario: ReturnsSupportScenario;
  status: string;
  filter: ReturnsSupportFilter;
  sort: ReturnsSupportSort;
  page: number;
};

const STATUS_BY_AREA: Record<ReturnsSupportAreaId, readonly string[]> = {
  returns: RETURN_STATUSES,
  refunds: REFUND_STATUSES,
  disputes: DISPUTE_STATUSES,
  support: SUPPORT_CASE_STATUSES,
  balances: ELIGIBILITY_STATUSES,
  payouts: PAYOUT_BATCH_STATUSES,
};

export function parseReturnsSupportRouteQuery(
  area: ReturnsSupportAreaId | "hub",
  query: ReturnsSupportSearchParams,
): ReturnsSupportParsedQuery {
  const statuses = area === "hub" ? RETURN_STATUSES : STATUS_BY_AREA[area];
  return {
    scenario: parseReturnsSupportScenario(query.scenario),
    status: parseReturnsSupportStatus(query.status, statuses),
    filter: parseReturnsSupportFilter(query.filter),
    sort: parseReturnsSupportSort(query.sort),
    page: parseReturnsSupportPage(query.page),
  };
}

async function returnsSupportMetadata(area: ReturnsSupportAreaId | "hub", id?: string): Promise<Metadata> {
  const t = await getTranslations("Admin");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const titleKey = area === "hub" ? "returnsSupport.hub.title" : `returnsSupport.areas.${area}.title`;
  const descriptionKey = area === "hub" ? "returnsSupport.hub.intro" : `returnsSupport.areas.${area}.intro`;
  const title = tr(titleKey);

  return {
    title: id ? `${title}: ${id}` : title,
    description: tr(descriptionKey),
    robots: { index: false, follow: false },
  };
}

export function returnsSupportHubMetadata(): Promise<Metadata> {
  return returnsSupportMetadata("hub");
}

export function returnsSupportQueueMetadata(area: ReturnsSupportAreaId): Promise<Metadata> {
  return returnsSupportMetadata(area);
}

export function returnsSupportDetailMetadata(area: ReturnsSupportAreaId, id: string): Promise<Metadata> {
  return returnsSupportMetadata(area, id);
}

export function ReturnsSupportRouteSuspense({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
