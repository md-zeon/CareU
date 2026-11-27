import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import { getSupportScenario } from "@/lib/mock/support";
import { supportNoIndexMetadata } from "@/lib/support/seo";
import { ProtectedPrototypePage } from "@/components/prototype/ProtectedPrototypePage";
import { ContactView } from "@/components/support/ContactView";

export const metadata: Metadata = supportNoIndexMetadata();
export const instant = false;

type ContactSearchParams = Promise<{
  scenario?: string | string[] | undefined;
  order?: string | string[] | undefined;
  shipment?: string | string[] | undefined;
}>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function SupportContactPage({ searchParams }: { searchParams: ContactSearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <ContactContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ContactContent({ searchParams }: { searchParams: ContactSearchParams }) {
  const locale = (await getLocale()) as Locale;
  const params = await searchParams;
  return (
    <ProtectedPrototypePage allowedScopes={["customer"]} suggestedPersonaId="customer">
      <ContactView
        locale={locale}
        scenario={getSupportScenario(params.scenario)}
        orderRef={first(params.order)}
        shipmentId={first(params.shipment)}
      />
    </ProtectedPrototypePage>
  );
}
