"use client";

/** Renders one registry item by destination, with a deterministic fallback. */

import type { Locale } from "@/lib/i18n/routing";
import type {
  NavigationArea,
  NavigationSurface,
  ResolvedNavigation,
} from "@/lib/navigation/types.ts";

import { NavLink } from "./NavLink";
import { ShellNavigation } from "./ShellNavigation";

export type RegistryLinkProps = {
  area: NavigationArea;
  href: string;
  locale: Locale;
  surfaces?: readonly NavigationSurface[];
  className?: string;
  activeClassName?: string;
  parentClassName?: string;
  showIcon?: boolean;
  onNavigate?: () => void;
};

function renderLink(
  navigation: ResolvedNavigation,
  href: string,
  locale: Locale,
  props: Omit<RegistryLinkProps, "area" | "href" | "locale" | "surfaces">,
) {
  const item = navigation.items.find((candidate) => candidate.href === href);
  if (!item) return null;
  return <NavLink {...props} item={item} locale={locale} />;
}

export function RegistryLink({
  area,
  href,
  locale,
  surfaces,
  ...presentation
}: RegistryLinkProps) {
  return (
    <ShellNavigation
      area={area}
      locale={locale}
      surfaces={surfaces}
      fallback={(navigation) => renderLink(navigation, href, locale, presentation)}
    >
      {(navigation) => renderLink(navigation, href, locale, presentation)}
    </ShellNavigation>
  );
}
