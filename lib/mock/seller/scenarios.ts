import type { MockListing } from "../catalog/types.ts";
import { DEFAULT_SCENARIO, type MockScenario, type ScenarioOptions } from "../types.ts";

export const SELLER_SCENARIOS: readonly MockScenario[] = [
  "default",
  "empty",
  "loading",
  "error",
  "success",
];

export const SELLER_APPLICATION_STATUSES = [
  "draft",
  "submitted",
  "approved",
  "rejected",
  "needs_changes",
] as const;

export type SellerApplicationStatusView = (typeof SELLER_APPLICATION_STATUSES)[number];

function firstValue(raw?: string | string[] | null): string | undefined {
  if (Array.isArray(raw)) return raw[0];
  return raw ?? undefined;
}

/** Unknown scenario and status values fall back to the default view. */
export function getSellerScenario(raw?: string | string[] | null): MockScenario {
  const value = firstValue(raw);
  return SELLER_SCENARIOS.includes(value as MockScenario) ? (value as MockScenario) : DEFAULT_SCENARIO;
}

export function getSellerApplicationStatus(
  raw?: string | string[] | null,
  fallback: SellerApplicationStatusView = "submitted",
): SellerApplicationStatusView {
  const value = firstValue(raw);
  return SELLER_APPLICATION_STATUSES.includes(value as SellerApplicationStatusView)
    ? (value as SellerApplicationStatusView)
    : fallback;
}

export const SELLER_APPLICATION_SCENARIOS = [
  ...SELLER_SCENARIOS,
  "invalid_form",
  "submit_failed",
] as const;
export type SellerApplicationScenario = (typeof SELLER_APPLICATION_SCENARIOS)[number];

export const SELLER_SETUP_SCENARIOS = [...SELLER_SCENARIOS, "shop_exists"] as const;
export type SellerSetupScenario = (typeof SELLER_SETUP_SCENARIOS)[number];

export const SELLER_SHOP_STATUSES = ["active", "paused", "suspended"] as const;
export type SellerShopStatusView = (typeof SELLER_SHOP_STATUSES)[number];

/** `all` is a filter choice, not a listing state. */
export const SELLER_LISTING_STATUSES = ["all", "active", "pending", "approved", "rejected", "paused"] as const;
export type SellerListingStatusView = (typeof SELLER_LISTING_STATUSES)[number];
export type SellerListingOptions = ScenarioOptions & { status?: SellerListingStatusView };

export const SELLER_INVENTORY_VIEWS = ["all", "available", "reserved", "low_stock"] as const;
export type SellerInventoryView = (typeof SELLER_INVENTORY_VIEWS)[number];
export type SellerInventoryOptions = ScenarioOptions & { view?: SellerInventoryView };

/** Unknown listing and inventory filters fall back to the unfiltered view. */
export function getSellerListingStatus(raw?: string | string[] | null): SellerListingStatusView {
  const value = firstValue(raw);
  return SELLER_LISTING_STATUSES.includes(value as SellerListingStatusView)
    ? (value as SellerListingStatusView)
    : "all";
}

export function getSellerInventoryView(raw?: string | string[] | null): SellerInventoryView {
  const value = firstValue(raw);
  return SELLER_INVENTORY_VIEWS.includes(value as SellerInventoryView) ? (value as SellerInventoryView) : "all";
}

/** Approval, pending review, rejection, and pause are represented by existing fixture fields. */
export function listingMatchesStatus(
  listing: Pick<MockListing, "status" | "moderationState">,
  status: SellerListingStatusView | undefined,
): boolean {
  if (!status || status === "all") return true;
  if (status === "pending") return listing.moderationState === "pending_review";
  if (status === "approved") return listing.moderationState === "approved" && listing.status !== "paused";
  if (status === "rejected") return listing.moderationState === "rejected";
  return listing.status === status;
}

/** Unknown application scenario values fall back to the default view. */
export function getSellerApplicationScenario(raw?: string | string[] | null): SellerApplicationScenario {
  const value = firstValue(raw);
  return SELLER_APPLICATION_SCENARIOS.includes(value as SellerApplicationScenario)
    ? (value as SellerApplicationScenario)
    : DEFAULT_SCENARIO;
}

/** Unknown setup scenario values fall back to the default view. */
export function getSellerSetupScenario(raw?: string | string[] | null): SellerSetupScenario {
  const value = firstValue(raw);
  return SELLER_SETUP_SCENARIOS.includes(value as SellerSetupScenario)
    ? (value as SellerSetupScenario)
    : DEFAULT_SCENARIO;
}

/** Unknown shop status values fall back to the active view. */
export function getSellerShopStatus(
  raw?: string | string[] | null,
  fallback: SellerShopStatusView = "active",
): SellerShopStatusView {
  const value = firstValue(raw);
  return SELLER_SHOP_STATUSES.includes(value as SellerShopStatusView)
    ? (value as SellerShopStatusView)
    : fallback;
}
