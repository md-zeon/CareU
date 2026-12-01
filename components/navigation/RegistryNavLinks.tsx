"use client";

/** Registry-driven link list with a deterministic server-rendered fallback. */

import type { Locale } from "@/lib/i18n/routing";
import type {
  NavigationArea,
  NavigationSurface,
  ResolvedNavigation,
} from "@/lib/navigation/types.ts";

import { NavLinkList, type NavLinkListProps } from "./NavLinkList";
import { ShellNavigation } from "./ShellNavigation";

type PresentationProps = Omit<NavLinkListProps, "locale" | "items" | "groups">;

export type RegistryNavLinksProps = PresentationProps & {
  area: NavigationArea;
  surfaces?: readonly NavigationSurface[];
  locale: Locale;
  fallbackPathname?: string;
};

function renderLinks(
  navigation: ResolvedNavigation,
  locale: Locale,
  grouped: boolean,
  presentation: PresentationProps,
) {
  return (
    <NavLinkList
      {...presentation}
      locale={locale}
      grouped={grouped}
      items={navigation.items}
      groups={navigation.groups}
    />
  );
}

export function RegistryNavLinks({
  area,
  surfaces,
  locale,
  fallbackPathname,
  grouped = false,
  ...presentation
}: RegistryNavLinksProps) {
  return (
    <ShellNavigation
      area={area}
      locale={locale}
      surfaces={surfaces}
      fallbackPathname={fallbackPathname}
      fallback={(navigation) => renderLinks(navigation, locale, grouped, presentation)}
    >
      {(navigation) => renderLinks(navigation, locale, grouped, presentation)}
    </ShellNavigation>
  );
}
