"use client";

/**
 * Suspense boundary for shell navigation. The fallback is the deterministic
 * registry baseline: empty published overrides and the default persona. The
 * hydrated branch reads pathname, locale, persona and published config through
 * one resolver call.
 */

import { Suspense, useMemo, type ReactNode } from "react";

import {
  DEFAULT_NAVIGATION_PERSONA,
} from "@/lib/navigation/persona.ts";
import type { NavigationPersonaRef } from "@/lib/navigation/types.ts";
import { EMPTY_NAVIGATION_CONFIG, resolveNavigation } from "@/lib/navigation/resolver.ts";
import { navigationRegistry } from "@/lib/navigation/registry.ts";
import type {
  Locale,
} from "@/lib/i18n/routing";
import type {
  NavigationArea,
  NavigationSurface,
  ResolvedNavigation,
} from "@/lib/navigation/types.ts";

import { useShellNavigation } from "@/lib/navigation/use-shell-navigation.ts";

type ShellNavigationProps = {
  area: NavigationArea;
  locale: Locale;
  surfaces?: readonly NavigationSurface[];
  fallbackPathname?: string;
  fallbackPersona?: NavigationPersonaRef;
  fallback: (navigation: ResolvedNavigation) => ReactNode;
  children: (navigation: ResolvedNavigation) => ReactNode;
};

function ResolvedShellNavigation({
  area,
  surfaces,
  baseline,
  children,
}: Pick<ShellNavigationProps, "area" | "surfaces" | "children"> & {
  baseline: ResolvedNavigation;
}) {
  const navigation = useShellNavigation(area, surfaces, baseline);
  return <>{children(navigation)}</>;
}

export function ShellNavigation({
  area,
  locale,
  surfaces,
  fallbackPathname = "/",
  fallbackPersona = DEFAULT_NAVIGATION_PERSONA,
  fallback,
  children,
}: ShellNavigationProps) {
  const baseline = useMemo(
    () =>
      resolveNavigation(
        navigationRegistry,
        EMPTY_NAVIGATION_CONFIG,
        fallbackPersona,
        area,
        fallbackPathname,
        locale,
        surfaces,
      ),
    [area, fallbackPathname, fallbackPersona, locale, surfaces],
  );

  return (
    <Suspense fallback={<>{fallback(baseline)}</>}>
      <ResolvedShellNavigation area={area} surfaces={surfaces} baseline={baseline}>
        {children}
      </ResolvedShellNavigation>
    </Suspense>
  );
}
