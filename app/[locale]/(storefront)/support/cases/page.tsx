import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import { getSupportScenario } from "@/lib/mock/support";
import { supportNoIndexMetadata } from "@/lib/support/seo";
import { ProtectedPrototypePage } from "@/components/prototype/ProtectedPrototypePage";
import { CasesView } from "@/components/support/CasesView";

export const metadata: Metadata = supportNoIndexMetadata();
export const instant = false;

type CasesSearchParams = Promise<{ scenario?: string | string[] | undefined }>;

export default function SupportCasesPage({ searchParams }: { searchParams: CasesSearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <CasesContent searchParams={searchParams} />
    </Suspense>
  );
}

async function CasesContent({ searchParams }: { searchParams: CasesSearchParams }) {
  const locale = (await getLocale()) as Locale;
  const { scenario } = await searchParams;
  return (
    <ProtectedPrototypePage allowedScopes={["customer"]} suggestedPersonaId="customer">
      <CasesView locale={locale} scenario={getSupportScenario(scenario)} />
    </ProtectedPrototypePage>
  );
}
