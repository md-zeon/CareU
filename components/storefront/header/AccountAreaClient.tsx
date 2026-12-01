"use client";

import Link from "next/link";
import { UserIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import { withLocale } from "@/lib/i18n/url";
import { accountDestinationForJourneyScope } from "@/lib/navigation/account";
import { usePrototypeMounted, usePrototypeSession } from "@/lib/prototype/session";

export type AccountAreaLabels = {
  signIn: string;
  register: string;
  account: string;
  sellerWorkspace: string;
  adminConsole: string;
};

export type AccountAreaClientProps = {
  locale: Locale;
  labels: AccountAreaLabels;
};

function labelFor(locale: string, value: { en: string; bn: string }) {
  return locale === "bn" ? value.bn : value.en;
}

const linkClass =
  "inline-flex min-h-11 items-center gap-2 rounded-md px-2.5 py-2 text-sm font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50";
const guestLinkClass =
  "rounded-md px-2 py-1.5 text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * Persona-aware account entry. Server render and the first client render are
 * the guest view; a persisted non-guest persona appears only after this
 * boundary has mounted, so hydration never sees a mismatched tree.
 */
export default function AccountAreaClient({ locale, labels }: AccountAreaClientProps) {
  const { activePersona, hydrated } = usePrototypeSession();
  const mounted = usePrototypeMounted();
  const showPersona = hydrated && mounted && activePersona.journeyScope !== "guest";

  if (showPersona) {
    const scope = activePersona.journeyScope;
    const destination = accountDestinationForJourneyScope(scope);

    if (destination) {
      const personaName = labelFor(locale, activePersona.label);
      const workspaceLabel =
        scope === "seller"
          ? labels.sellerWorkspace
          : scope === "platform"
            ? labels.adminConsole
            : labels.account;
      const accessibleName = `${workspaceLabel}: ${personaName}`;

      return (
        <Link
          href={withLocale(locale, destination.href)}
          className={linkClass}
          aria-label={accessibleName}
          title={accessibleName}
        >
          <UserIcon aria-hidden="true" className="size-4 text-muted-foreground" />
          <span className="max-w-28 truncate">{personaName}</span>
        </Link>
      );
    }
  }

  return (
    <div className="flex items-center gap-1 text-muted-foreground">
      <Link href={withLocale(locale, "/login")} className={guestLinkClass}>
        {labels.signIn}
      </Link>
      <span aria-hidden="true">/</span>
      <Link href={withLocale(locale, "/register")} className={guestLinkClass}>
        {labels.register}
      </Link>
    </div>
  );
}
