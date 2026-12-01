/** Persona-aware account destinations, resolved only from the navigation registry. */

import type { PrototypeJourneyScope } from "../prototype/types.ts";
import { navigationRegistry } from "./registry.ts";
import type { NavigationRegistryEntry } from "./types.ts";

const ROUTE_BY_SCOPE: Record<Exclude<PrototypeJourneyScope, "guest">, string> = {
  customer: "storefront-account",
  seller: "storefront-sell",
  platform: "admin-overview",
};

/**
 * Return the registry entry that represents the account area for a prototype
 * journey scope. Guests have no signed-in destination and get the sign-in /
 * register links instead.
 */
export function accountDestinationForJourneyScope(
  scope: PrototypeJourneyScope,
): NavigationRegistryEntry | null {
  if (scope === "guest") return null;
  return navigationRegistry.find((entry) => entry.routeId === ROUTE_BY_SCOPE[scope]) ?? null;
}
