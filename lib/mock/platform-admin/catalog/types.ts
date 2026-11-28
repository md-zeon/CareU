/** Browser only contracts for the CareU catalog, pricing and stock prototype. */

import type { LocalizedText } from "../../../mock/types.ts";
import type { AdminPlatformRole } from "../types.ts";

export const CATALOG_AREAS = ["overview", "categories", "products", "procurement", "inventory"] as const;
export type CatalogAreaId = (typeof CATALOG_AREAS)[number];

export const CATALOG_ACTIONS = [
  "create_category",
  "archive_category",
  "set_price",
  "record_receipt",
  "adjust_stock",
  "resolve_alert",
] as const;
export type CatalogActionId = (typeof CATALOG_ACTIONS)[number];

export const CATALOG_REASON_CODES = [
  "new_category",
  "category_archive",
  "price_review",
  "supplier_receipt",
  "restock",
  "damage",
  "stock_count",
  "alert_resolution",
  "other",
] as const;
export type CatalogReasonCode = (typeof CATALOG_REASON_CODES)[number];

export const CATALOG_STOCK_REASONS = ["receipt", "sale", "return", "restock", "damage", "adjustment"] as const;
export type CatalogStockReason = (typeof CATALOG_STOCK_REASONS)[number];

export const CATALOG_SORTS = ["newest", "name", "status"] as const;
export type CatalogSort = (typeof CATALOG_SORTS)[number];

export const CATALOG_FILTERS = [
  "all",
  "active",
  "archived",
  "draft",
  "inactive",
  "open",
  "resolved",
  "low_stock",
  "out_of_stock",
  "receipt",
] as const;
export type CatalogStatusFilter = (typeof CATALOG_FILTERS)[number];

/** Adds prototype only states on top of the shared mock scenarios. */
export const CATALOG_SCENARIOS = ["default", "empty", "loading", "error", "success", "stale", "validation"] as const;
export type CatalogScenario = (typeof CATALOG_SCENARIOS)[number];

export type CatalogAttributeValueType = "text" | "number" | "select";

export type CategoryAttribute = {
  id: string;
  key: string;
  label: LocalizedText;
  valueType: CatalogAttributeValueType;
  required: boolean;
};

export type CatalogCategory = {
  id: string;
  slug: string;
  name: LocalizedText;
  parentId: string | null;
  status: "active" | "archived";
  attributes: CategoryAttribute[];
  sortOrder: number;
};

export type CareUProduct = {
  id: string;
  name: LocalizedText;
  categoryId: string;
  status: "draft" | "active" | "inactive";
  mediaLabel: LocalizedText;
  variantIds: string[];
};

/** Stock is a whole unit count. Prices live in PriceRecord, never on the variant. */
export type ProductVariant = {
  id: string;
  productId: string;
  sku: string;
  name: LocalizedText;
  status: "active" | "inactive";
  stock: number;
  threshold: number;
};

/** Money is a decimal string of integer poisha so it survives JSON serialisation. */
export type PriceRecord = {
  id: string;
  variantId: string;
  amountPoisha: string;
  effectiveDateLabel: LocalizedText;
  status: "active" | "superseded";
  note: LocalizedText;
  reasonCode: CatalogReasonCode;
  actorPersonaId: string;
  createdAtLabel: LocalizedText;
};

export type ReceiptLine = {
  id: string;
  variantId: string;
  quantity: number;
  unitCostPoisha: string;
};

export type SupplierReceipt = {
  id: string;
  reference: string;
  supplier: LocalizedText;
  dateLabel: LocalizedText;
  lines: ReceiptLine[];
  reasonCode: CatalogReasonCode;
  note?: string;
  actorPersonaId: string;
  createdAtLabel: LocalizedText;
};

export type StockMovement = {
  id: string;
  variantId: string;
  receiptId?: string;
  quantity: number;
  reason: CatalogStockReason;
  reasonCode: CatalogReasonCode;
  actorPersonaId: string;
  resultingBalance: number;
  createdAtLabel: LocalizedText;
};

export type LowStockAlert = {
  id: string;
  variantId: string;
  threshold: number;
  stockAtAlert: number;
  status: "open" | "resolved";
  reasonCode?: CatalogReasonCode;
  actorPersonaId?: string;
  createdAtLabel: LocalizedText;
  resolvedAtLabel?: LocalizedText;
};

export type CatalogActivityEvent = {
  id: string;
  entityType: "category" | "price" | "receipt" | "stock" | "alert";
  entityId: string;
  action: CatalogActionId;
  actorPersonaId: string;
  reasonCode: CatalogReasonCode;
  createdAtLabel: LocalizedText;
};

export type CatalogPersonaScope = {
  roleKey: AdminPlatformRole;
  visibleAreaIds: CatalogAreaId[];
  /** Empty means read only. */
  allowedActions: CatalogActionId[];
  readOnly: boolean;
};

export type CatalogListPage<T> = {
  rows: T[];
  page: number;
  pageSize: number;
  totalPages: number;
  totalRows: number;
  sort: CatalogSort;
  filter: CatalogStatusFilter;
};

export type CatalogHubSummary = {
  activeCategories: number;
  archivedCategories: number;
  products: number;
  activePrices: number;
  receipts: number;
  movements: number;
  openAlerts: number;
  lowStockVariants: number;
  outOfStockVariants: number;
};

/** The mock state shape shared by getters and the browser store. */
export type CatalogDataState = {
  categories: CatalogCategory[];
  products: CareUProduct[];
  variants: ProductVariant[];
  prices: PriceRecord[];
  receipts: SupplierReceipt[];
  movements: StockMovement[];
  alerts: LowStockAlert[];
  activity: CatalogActivityEvent[];
};

export type CatalogStockState = "in_stock" | "low_stock" | "out_of_stock";
