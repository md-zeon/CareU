/** Pure getters for the browser only catalog, pricing and stock prototype. */

import type { Locale } from "../../../i18n/routing.ts";
import {
  DEFAULT_SCENARIO,
  withScenario,
  type MockScenario,
  type ScenarioResult,
} from "../../../mock/types.ts";
import {
  catalogFixtureActivity,
  catalogFixtureAlerts,
  catalogFixtureCategories,
  catalogFixtureMovements,
  catalogFixturePrices,
  catalogFixtureProducts,
  catalogFixtureReceipts,
  catalogFixtureVariants,
} from "./fixtures.ts";
import { getStockState } from "./scope.ts";
import {
  CATALOG_AREAS,
  CATALOG_FILTERS,
  CATALOG_SCENARIOS,
  CATALOG_SORTS,
  type CareUProduct,
  type CatalogActivityEvent,
  type CatalogCategory,
  type CatalogDataState,
  type CatalogHubSummary,
  type CatalogListPage,
  type CatalogScenario,
  type CatalogSort,
  type CatalogStockState,
  type CatalogStatusFilter,
  type LowStockAlert,
  type PriceRecord,
  type ProductVariant,
  type ReceiptLine,
  type StockMovement,
  type SupplierReceipt,
} from "./types.ts";

export const CATALOG_PAGE_SIZE = 8;

type QueryValue = string | number | string[] | undefined | null;

function firstValue(value: QueryValue): string | undefined {
  if (typeof value === "number") return String(value);
  return Array.isArray(value) ? value[0] : value ?? undefined;
}

function asScenario(value: QueryValue): CatalogScenario {
  const raw = firstValue(value);
  return raw && (CATALOG_SCENARIOS as readonly string[]).includes(raw) ? (raw as CatalogScenario) : DEFAULT_SCENARIO;
}

function asMockScenario(scenario: CatalogScenario): MockScenario {
  return scenario === "empty" || scenario === "loading" || scenario === "error" || scenario === "success"
    ? scenario
    : "default";
}

export function parseCatalogScenario(value: QueryValue): CatalogScenario {
  return asScenario(value);
}

export function parseCatalogSort(value: QueryValue): CatalogSort {
  const raw = firstValue(value);
  return raw && (CATALOG_SORTS as readonly string[]).includes(raw) ? (raw as CatalogSort) : "newest";
}

export function parseCatalogFilter(value: QueryValue): CatalogStatusFilter {
  const raw = firstValue(value);
  return raw && (CATALOG_FILTERS as readonly string[]).includes(raw) ? (raw as CatalogStatusFilter) : "all";
}

export function parseCatalogPage(value: QueryValue): number {
  const parsed = Number(firstValue(value));
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
}

export function parseCatalogArea(value: QueryValue): (typeof CATALOG_AREAS)[number] | null {
  const raw = firstValue(value);
  return raw && (CATALOG_AREAS as readonly string[]).includes(raw)
    ? (raw as (typeof CATALOG_AREAS)[number])
    : null;
}

type ListOptions = {
  scenario?: CatalogScenario;
  filter?: CatalogStatusFilter;
  supportedFilters?: readonly CatalogStatusFilter[];
  sort?: CatalogSort;
  page?: QueryValue;
};

function sequenceFromId(id: string): number {
  const match = id.match(/(\d+)$/);
  return match ? Number(match[1]) : 0;
}

function localizedLabel(value: { en: string; bn: string }, locale: Locale): string {
  return locale === "bn" ? value.bn : value.en;
}

/**
 * Counts and page totals are derived at read time, never stored. Filters are
 * validated against the set the caller supports, so an unrelated filter such
 * as `open` on products safely falls back to `all`.
 */
export function buildCatalogListPage<T>(
  rows: readonly T[],
  options: ListOptions & {
    locale: Locale;
    getStatus?: (row: T) => string;
    getLabel?: (row: T) => string;
    getSequence?: (row: T) => string;
  },
): CatalogListPage<T> {
  const supported = options.supportedFilters ?? (["all"] as const);
  const filter =
    options.filter && supported.includes(options.filter) ? options.filter : "all";
  const sort = options.sort ?? "newest";

  const filtered = rows.filter((row) => {
    if (filter === "all") return true;
    if (!options.getStatus) return true;
    return options.getStatus(row) === filter;
  });

  const sorted = [...filtered].sort((left, right) => {
    if (sort === "name") {
      const leftLabel = options.getLabel ? options.getLabel(left) : "";
      const rightLabel = options.getLabel ? options.getLabel(right) : "";
      return leftLabel.localeCompare(rightLabel, options.locale === "bn" ? "bn" : "en");
    }
    if (sort === "status") {
      const leftStatus = options.getStatus ? options.getStatus(left) : "";
      const rightStatus = options.getStatus ? options.getStatus(right) : "";
      return leftStatus.localeCompare(rightStatus);
    }
    return sequenceFromId(
      options.getSequence ? options.getSequence(left) : "0",
    ) - sequenceFromId(options.getSequence ? options.getSequence(right) : "0");
  });

  if (sort === "newest") sorted.reverse();

  const totalRows = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / CATALOG_PAGE_SIZE));
  const page = Math.min(parseCatalogPage(options.page), totalPages);
  return {
    rows: sorted.slice((page - 1) * CATALOG_PAGE_SIZE, page * CATALOG_PAGE_SIZE),
    page,
    pageSize: CATALOG_PAGE_SIZE,
    totalPages,
    totalRows,
    sort,
    filter,
  };
}

function scenarioPage<T>(page: CatalogListPage<T>, scenario: CatalogScenario): ScenarioResult<CatalogListPage<T>> {
  return withScenario(page, {
    scenario: asMockScenario(scenario),
    emptyData: { ...page, rows: [], totalRows: 0, totalPages: 1, page: 1 },
    errorMessage: {
      en: "This catalog list could not be loaded in the prototype.",
      bn: "এই ক্যাটালগ তালিকা প্রোটোটাইপে লোড করা যায়নি।",
    },
  });
}

export function getCategoryPage(
  categories: readonly CatalogCategory[],
  options: ListOptions & { locale: Locale },
): ScenarioResult<CatalogListPage<CatalogCategory>> {
  const page = buildCatalogListPage(categories, {
    ...options,
    supportedFilters: ["all", "active", "archived"],
    getStatus: (row) => row.status,
    getLabel: (row) => localizedLabel(row.name, options.locale),
    getSequence: (row) => row.sortOrder.toString(),
  });
  return scenarioPage(page, options.scenario ?? "default");
}

export function getProductPage(
  products: readonly CareUProduct[],
  options: ListOptions & { locale: Locale },
): ScenarioResult<CatalogListPage<CareUProduct>> {
  const page = buildCatalogListPage(products, {
    ...options,
    supportedFilters: ["all", "active", "draft", "inactive"],
    getStatus: (row) => row.status,
    getLabel: (row) => localizedLabel(row.name, options.locale),
  });
  return scenarioPage(page, options.scenario ?? "default");
}

export function getReceiptPage(
  receipts: readonly SupplierReceipt[],
  options: ListOptions & { locale: Locale },
): ScenarioResult<CatalogListPage<SupplierReceipt>> {
  const page = buildCatalogListPage(receipts, {
    ...options,
    supportedFilters: ["all", "receipt"],
    getStatus: () => "receipt",
    getLabel: (row) => row.reference,
  });
  return scenarioPage(page, options.scenario ?? "default");
}

export function getVariantPage(
  variants: readonly ProductVariant[],
  options: ListOptions & { locale: Locale },
): ScenarioResult<CatalogListPage<ProductVariant>> {
  const stockState = (variant: ProductVariant): CatalogStockState => getStockState(variant);
  const page = buildCatalogListPage(variants, {
    ...options,
    supportedFilters: ["all", "low_stock", "out_of_stock"],
    getStatus: stockState,
    getLabel: (row) => row.sku,
  });
  return scenarioPage(page, options.scenario ?? "default");
}

export function getMovementPage(
  movements: readonly StockMovement[],
  options: ListOptions & { locale: Locale },
): ScenarioResult<CatalogListPage<StockMovement>> {
  const page = buildCatalogListPage(movements, options);
  return scenarioPage(page, options.scenario ?? "default");
}

export function getAlertPage(
  alerts: readonly LowStockAlert[],
  options: ListOptions & { locale: Locale },
): ScenarioResult<CatalogListPage<LowStockAlert>> {
  const page = buildCatalogListPage(alerts, {
    ...options,
    supportedFilters: ["all", "open", "resolved"],
    getStatus: (row) => row.status,
    getLabel: (row) => row.id,
  });
  return scenarioPage(page, options.scenario ?? "default");
}

export function getActivePrice(prices: readonly PriceRecord[], variantId: string): PriceRecord | null {
  return prices.find((price) => price.variantId === variantId && price.status === "active") ?? null;
}

export function getPricesForVariant(
  prices: readonly PriceRecord[],
  variantId: string,
): PriceRecord[] {
  return prices.filter((price) => price.variantId === variantId);
}

export function getMovementsForVariant(
  movements: readonly StockMovement[],
  variantId: string,
): StockMovement[] {
  return movements.filter((movement) => movement.variantId === variantId);
}

export function getLinesForReceipt(receipt: SupplierReceipt): readonly ReceiptLine[] {
  return receipt.lines;
}

export function buildCatalogHubSummary(state: CatalogDataState): CatalogHubSummary {
  return {
    activeCategories: state.categories.filter((category) => category.status === "active").length,
    archivedCategories: state.categories.filter((category) => category.status === "archived").length,
    products: state.products.length,
    activePrices: state.prices.filter((price) => price.status === "active").length,
    receipts: state.receipts.length,
    movements: state.movements.length,
    openAlerts: state.alerts.filter((alert) => alert.status === "open").length,
    lowStockVariants: state.variants.filter((variant) => getStockState(variant) === "low_stock").length,
    outOfStockVariants: state.variants.filter((variant) => getStockState(variant) === "out_of_stock").length,
  };
}

export function getRecentCatalogActivity(activity: readonly CatalogActivityEvent[], limit = 8): CatalogActivityEvent[] {
  return [...activity].sort((a, b) => sequenceFromId(b.id) - sequenceFromId(a.id)).slice(0, limit);
}

export function getAttentionVariants(state: CatalogDataState): ProductVariant[] {
  return state.variants
    .filter((variant) => getStockState(variant) !== "in_stock")
    .sort((a, b) => a.stock - b.stock);
}

export function fixtureCatalogState(): CatalogDataState {
  return {
    categories: catalogFixtureCategories,
    products: catalogFixtureProducts,
    variants: catalogFixtureVariants,
    prices: catalogFixturePrices,
    receipts: catalogFixtureReceipts,
    movements: catalogFixtureMovements,
    alerts: catalogFixtureAlerts,
    activity: catalogFixtureActivity,
  };
}
