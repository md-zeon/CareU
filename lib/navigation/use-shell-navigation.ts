"use client";

/** Client hook that binds the pure resolver to pathname, locale, persona and published config. */

import { useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import { useMemo, useSyncExternalStore } from "react";

import { usePublishedNavigationConfig } from "@/components/navigation/NavigationConfigScope";
import { usePrototypeSession } from "../prototype/session.tsx";
import { DEFAULT_NAVIGATION_PERSONA, navigationPersonaRef } from "./persona.ts";
import { resolveNavigation } from "./resolver.ts";
import { navigationRegistry } from "./registry.ts";
import type {
  NavigationArea,
  NavigationSurface,
  ResolvedNavigation,
} from "./types.ts";

function subscribeToNothing() {
  return () => undefined;
}

function getMountedClientSnapshot() {
  return true;
}

function getMountedServerSnapshot() {
  return false;
}

export function useShellNavigation(
  area: NavigationArea,
  surfaces: readonly NavigationSurface[] | undefined,
  baseline: ResolvedNavigation,
) {
  const mounted = useSyncExternalStore(
    subscribeToNothing,
    getMountedClientSnapshot,
    getMountedServerSnapshot,
  );

  const pathname = usePathname();
  const locale = useLocale() === "bn" ? "bn" : "en";
  const config = usePublishedNavigationConfig();
  const { activePersona, hydrated } = usePrototypeSession();

  const persona = useMemo(
    () => (hydrated ? navigationPersonaRef(activePersona) : DEFAULT_NAVIGATION_PERSONA),
    [activePersona, hydrated],
  );

  const liveNavigation = useMemo(
    () =>
      resolveNavigation(
        navigationRegistry,
        config,
        persona,
        area,
        pathname,
        locale,
        surfaces,
      ),
    [area, config, locale, pathname, persona, surfaces],
  );

  return mounted ? liveNavigation : baseline;
}
