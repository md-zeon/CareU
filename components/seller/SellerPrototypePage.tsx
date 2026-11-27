"use client";

import type { ReactNode } from "react";
import { ProtectedPrototypePage } from "@/components/prototype/ProtectedPrototypePage";
import type { Locale } from "@/lib/i18n/routing";
import { SellerShell } from "./SellerShell";

export function SellerPrototypePage({
  locale,
  children,
  suggestedPersonaId = "seller-owner",
}: {
  locale: Locale;
  children: ReactNode;
  suggestedPersonaId?: string;
}) {
  return (
    <ProtectedPrototypePage allowedScopes={["seller"]} suggestedPersonaId={suggestedPersonaId}>
      <SellerShell locale={locale}>{children}</SellerShell>
    </ProtectedPrototypePage>
  );
}
