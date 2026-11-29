"use client";

import { useSearchParams } from "next/navigation";

import { PrototypeGate } from "@/components/prototype/PrototypeGate";
import type { Locale } from "@/lib/i18n/routing";
import { parseAdminScenario } from "@/lib/mock/platform-admin";
import { CatalogStoreProvider } from "@/lib/store/admin/catalog-provider";
import { ContentStoreProvider } from "@/lib/store/admin/content-provider";
import { ModerationStoreProvider } from "@/lib/store/admin/moderation-provider";
import { OperationsStoreProvider } from "@/lib/store/admin/operations-provider";
import { ReturnsSupportStoreProvider } from "@/lib/store/admin/returns-support-provider";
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
          <OperationsStoreProvider>
            <ReturnsSupportStoreProvider>
              <ContentStoreProvider>
                <AdminShell
                  locale={locale}
                  alertScenario={parseAdminScenario(searchParams.get("alerts"))}
                >
                  {children}
                </AdminShell>
              </ContentStoreProvider>
            </ReturnsSupportStoreProvider>
          </OperationsStoreProvider>
        </CatalogStoreProvider>
      </ModerationStoreProvider>
    </PrototypeGate>
  );
}
