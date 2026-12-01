import { z } from "zod";

import { isNavigationGroupInArea } from "./groups.ts";
import {
  NAVIGATION_GROUP_IDS,
  NAVIGATION_ICON_NAMES,
  type NavigationConfig,
  type NavigationRegistryEntry,
  type PresentationOverride,
} from "./types.ts";

export const navigationLiteralLabelSchema = z
  .object({
    kind: z.literal("literal"),
    en: z.string().min(1),
    bn: z.string().min(1),
  })
  .strict();

export const presentationOverrideSchema = z
  .object({
    label: navigationLiteralLabelSchema.optional(),
    order: z.number().int().min(0).max(9999).optional(),
    group: z.enum(NAVIGATION_GROUP_IDS).optional(),
    enabled: z.boolean().optional(),
    icon: z.enum(NAVIGATION_ICON_NAMES).optional(),
  })
  .strict();

export const navigationConfigSchema = z.record(z.string(), presentationOverrideSchema);

export type NavigationConfigValidationResult =
  | { success: true; config: NavigationConfig }
  | { success: false; issues: readonly string[] };

/**
 * Validates a full draft before publish. Unknown route IDs, forbidden fields and
 * locked field changes are rejected as a whole so a bad draft cannot partially apply.
 */
export function validateNavigationConfig(
  input: unknown,
  registry: readonly NavigationRegistryEntry[],
): NavigationConfigValidationResult {
  const parsed = navigationConfigSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, issues: parsed.error.issues.map((issue) => issue.path.join(".") || "config") };
  }

  const issues: string[] = [];
  for (const [routeId, override] of Object.entries(parsed.data)) {
    const entry = registry.find((candidate) => candidate.routeId === routeId);
    if (!entry) {
      issues.push(`${routeId}: unknown route`);
      continue;
    }
    if (override.enabled !== undefined && entry.lockedPresentationFields.includes("enabled")) {
      if (override.enabled !== entry.defaultEnabled) issues.push(`${routeId}: enabled is locked`);
    }
    if (override.icon !== undefined && !isApprovedIcon(override.icon)) {
      issues.push(`${routeId}: icon is not approved`);
    }
    if (override.group !== undefined && !isNavigationGroupInArea(entry.area, override.group)) {
      issues.push(`${routeId}: group is not valid for area`);
    }
  }

  if (issues.length > 0) return { success: false, issues };
  return { success: true, config: parsed.data };
}

/** Entry level fallback used while hydrating or resolving untrusted stored state. */
export function sanitizeNavigationOverride(
  input: unknown,
  entry: NavigationRegistryEntry,
): PresentationOverride | undefined {
  const parsed = presentationOverrideSchema.safeParse(input);
  if (!parsed.success) return undefined;

  const override: PresentationOverride = { ...parsed.data };
  if (override.enabled !== undefined && entry.lockedPresentationFields.includes("enabled")) {
    delete override.enabled;
  }
  if (override.group !== undefined && !isNavigationGroupInArea(entry.area, override.group)) {
    delete override.group;
  }
  return Object.keys(override).length > 0 ? override : undefined;
}

/** Hydration fallback: keep every valid entry and drop only the bad ones. */
export function sanitizeNavigationConfig(
  input: unknown,
  registry: readonly NavigationRegistryEntry[],
): { config: NavigationConfig; invalid: boolean } {
  const parsed = z.record(z.string(), presentationOverrideSchema).safeParse(input);
  if (!parsed.success) return { config: {}, invalid: true };

  const config: Record<string, PresentationOverride> = {};
  let invalid = false;
  for (const [routeId, override] of Object.entries(parsed.data)) {
    const entry = registry.find((candidate) => candidate.routeId === routeId);
    if (!entry) {
      invalid = true;
      continue;
    }
    const safe = sanitizeNavigationOverride(override, entry);
    if (!safe) {
      const onlyLockedNoop =
        Object.keys(override).length > 0 &&
        Object.keys(override).every(
          (field) =>
            field === "enabled" &&
            entry.lockedPresentationFields.includes("enabled") &&
            override.enabled === entry.defaultEnabled,
        );
      if (!onlyLockedNoop) invalid = true;
      continue;
    }
    config[routeId] = safe;
  }
  return { config, invalid };
}

function isApprovedIcon(icon: string): boolean {
  return (NAVIGATION_ICON_NAMES as readonly string[]).includes(icon);
}
