"use client";

/**
 * Narrow, locale-level client boundary for the prototype theme. It applies only
 * whitelisted CSS custom properties and inherits them into every route group.
 * Content previews, persona state and the full content store stay outside this
 * wrapper so unrelated prototype state cannot re-render the whole platform.
 */

import { useMemo, useEffect, useSyncExternalStore } from "react";
import type { CSSProperties, ReactNode } from "react";
import {
  completePrototypeThemeInitialization,
  getPrototypeThemeOverrides,
  getServerPrototypeThemeOverrides,
  hydratePrototypeThemeOverrides,
  platformThemeCssVars,
  subscribePrototypeThemeOverrides,
} from "@/lib/store/admin/prototype-theme";

export function PrototypeThemeScope({ children }: { children: ReactNode }) {
  const overrides = useSyncExternalStore(
    subscribePrototypeThemeOverrides,
    getPrototypeThemeOverrides,
    getServerPrototypeThemeOverrides,
  );
  const style = useMemo(() => platformThemeCssVars(overrides) as CSSProperties, [overrides]);

  useEffect(() => {
    hydratePrototypeThemeOverrides();
    completePrototypeThemeInitialization();
  }, []);

  return (
    <div data-prototype-theme-scope="" className="contents" style={style}>
      {children}
    </div>
  );
}
