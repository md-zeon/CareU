"use client";

import { useSearchParams } from "next/navigation";

import { PrototypeGate } from "@/components/prototype/PrototypeGate";
import type { Locale } from "@/lib/i18n/routing";
import { parseAdminScenario } from "@/lib/mock/platform-admin";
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
      <AdminShell
        locale={locale}
        alertScenario={parseAdminScenario(searchParams.get("alerts"))}
      >
        {children}
      </AdminShell>
    </PrototypeGate>
  );
}
