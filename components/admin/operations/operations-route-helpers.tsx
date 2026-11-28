import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import {
  parseOpsFilter,
  parseOpsPage,
  parseOpsScenario,
  parseOpsSort,
  parseOpsStatus,
  OPS_COD_STATUSES,
  OPS_DELIVERY_STATUSES,
  OPS_ORDER_STATUSES,
  OPS_PAYMENT_STATUSES,
  type OpsAreaId,
  type OpsFilter,
  type OpsScenario,
  type OpsSort,
} from "@/lib/mock/platform-admin/operations";

export type OpsSearchParams = {
  scenario?: string | string[] | undefined;
  status?: string | string[] | undefined;
  filter?: string | string[] | undefined;
  sort?: string | string[] | undefined;
  page?: string | string[] | undefined;
};

export type OpsParsedQuery = {
  scenario: OpsScenario;
  status: string;
  filter: OpsFilter;
  sort: OpsSort;
  page: number;
};

const STATUS_BY_AREA: Record<Exclude<OpsAreaId, "hub">, readonly string[]> = {
  orders: OPS_ORDER_STATUSES,
  payments: OPS_PAYMENT_STATUSES,
  cod: OPS_COD_STATUSES,
  delivery: OPS_DELIVERY_STATUSES,
};

export function parseOpsRouteQuery(area: OpsAreaId, query: OpsSearchParams): OpsParsedQuery {
  const statuses = area === "hub" ? OPS_ORDER_STATUSES : STATUS_BY_AREA[area];
  return {
    scenario: parseOpsScenario(query.scenario),
    status: parseOpsStatus(query.status, statuses),
    filter: parseOpsFilter(query.filter),
    sort: parseOpsSort(query.sort),
    page: parseOpsPage(query.page),
  };
}

async function opsMetadata(area: OpsAreaId, id?: string): Promise<Metadata> {
  const t = await getTranslations("Admin");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const titleKey = `operations.areas.${area}.title`;
  const descriptionKey = `operations.areas.${area}.intro`;
  const baseTitle = tr(titleKey);

  return {
    title: id ? `${baseTitle}: ${id}` : baseTitle,
    description: tr(descriptionKey),
    robots: { index: false, follow: false },
  };
}

export function opsHubMetadata(): Promise<Metadata> {
  return opsMetadata("hub");
}

export function opsQueueMetadata(area: Exclude<OpsAreaId, "hub">): Promise<Metadata> {
  return opsMetadata(area);
}

export function opsDetailMetadata(area: Exclude<OpsAreaId, "hub">, id: string): Promise<Metadata> {
  return opsMetadata(area, id);
}

export function OpsRouteSuspense({ children }: { children: ReactNode }) {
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
