import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import { getSupportScenario } from "@/lib/mock/support";
import { supportNoIndexMetadata } from "@/lib/support/seo";
import { ProtectedPrototypePage } from "@/components/prototype/ProtectedPrototypePage";
import { CaseDetailView } from "@/components/support/CaseDetailView";

export const metadata: Metadata = supportNoIndexMetadata();
export const instant = false;

type CaseParams = Promise<{ caseId: string }>;
type CaseSearchParams = Promise<{ scenario?: string | string[] | undefined }>;

export default function SupportCaseDetailPage({
  params,
  searchParams,
}: {
  params: CaseParams;
  searchParams: CaseSearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <CaseDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CaseDetailContent({
  params,
  searchParams,
}: {
  params: CaseParams;
  searchParams: CaseSearchParams;
}) {
  const locale = (await getLocale()) as Locale;
  const [{ caseId }, { scenario }] = await Promise.all([params, searchParams]);
  return (
    <ProtectedPrototypePage allowedScopes={["customer"]} suggestedPersonaId="customer">
      <CaseDetailView locale={locale} caseId={caseId} scenario={getSupportScenario(scenario)} />
    </ProtectedPrototypePage>
  );
}
