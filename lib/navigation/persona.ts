/** Maps prototype persona options to the resolver's scope reference. */

import {
  defaultPrototypeSession,
  getPrototypePersonaById,
  prototypePersonaOptions,
} from "../prototype/config.ts";
import type { NavigationPersonaRef } from "./types.ts";
import type { PrototypePersonaOption } from "../prototype/types.ts";

export function navigationPersonaRef(
  persona: PrototypePersonaOption,
): NavigationPersonaRef {
  return {
    id: persona.id,
    mockPersonaId: persona.mockPersonaId ?? null,
    platformRole: persona.platformRole ?? null,
  };
}

const baselinePersona =
  getPrototypePersonaById(defaultPrototypeSession.activePersonaId) ??
  prototypePersonaOptions[0];

/** Server render and the first client render always use this persona. */
export const DEFAULT_NAVIGATION_PERSONA: NavigationPersonaRef =
  navigationPersonaRef(baselinePersona);

/** Workspace shells need an area appropriate baseline for their registry links. */
export const SELLER_FALLBACK_NAVIGATION_PERSONA: NavigationPersonaRef = "seller-owner";
export const ADMIN_FALLBACK_NAVIGATION_PERSONA: NavigationPersonaRef = "platform_admin";
