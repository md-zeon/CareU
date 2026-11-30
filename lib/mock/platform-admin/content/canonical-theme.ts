/** Canonical CareU light tokens, shared by fixtures and the platform theme scope. */

import type { ThemeTokenName } from "./types.ts";

export const CANONICAL_CAREU_THEME_TOKENS: Record<ThemeTokenName, string> = {
  "--background": "oklch(1 0 0)",
  "--foreground": "oklch(0.145 0 0)",
  "--card": "oklch(1 0 0)",
  "--card-foreground": "oklch(0.145 0 0)",
  "--popover": "oklch(1 0 0)",
  "--popover-foreground": "oklch(0.145 0 0)",
  "--primary": "oklch(0.511 0.086 186.391)",
  "--primary-foreground": "oklch(0.985 0 0)",
  "--secondary": "oklch(0.97 0 0)",
  "--secondary-foreground": "oklch(0.205 0 0)",
  "--accent": "oklch(0.976 0.014 180.72)",
  "--accent-foreground": "oklch(0.386 0.059 188.416)",
  "--muted": "oklch(0.97 0 0)",
  "--muted-foreground": "oklch(0.556 0 0)",
  "--border": "oklch(0.922 0 0)",
  "--input": "oklch(0.922 0 0)",
  "--ring": "oklch(0.511 0.086 186.391)",
  "--sidebar": "oklch(0.985 0 0)",
  "--sidebar-foreground": "oklch(0.145 0 0)",
  "--sidebar-primary": "oklch(0.511 0.086 186.391)",
  "--sidebar-primary-foreground": "oklch(0.985 0 0)",
  "--sidebar-accent": "oklch(0.976 0.014 180.72)",
  "--sidebar-accent-foreground": "oklch(0.386 0.059 188.416)",
  "--sidebar-border": "oklch(0.922 0 0)",
  "--sidebar-ring": "oklch(0.511 0.086 186.391)",
  "--radius": "0.625rem",
};
