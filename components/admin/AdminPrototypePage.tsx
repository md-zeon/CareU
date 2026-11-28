"use client";

import { useSearchParams } from "next/navigation";

import { PrototypeGate } from "@/components/prototype/PrototypeGate";
import type { Locale } from "@/lib/i18n/routing";
import { parseAdminScenario } from "@/lib/mock/platform-admin";
import { CatalogStoreProvider } from "@/lib/store/admin/catalog-provider";
import { ModerationStoreProvider } from "@/lib/store/admin/moderation-provider";
import { AdminShell } from "./AdminShell";

export function AdminPrototypePage({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  const searchParams = useSearchParams();

  return (
    <PrototypeGate
      requiresSignIn
      allowedScopes={["platform"]}
      suggestedPersonaId="platform-admin"
    >
      <ModerationStoreProvider>
        <CatalogStoreProvider>
          <AdminShell
            locale={locale}
            alertScenario={parseAdminScenario(searchParams.get("alerts"))}
          >
            {children}
          </AdminShell>
        </CatalogStoreProvider>
      </ModerationStoreProvider>
    </PrototypeGate>
  );
}
