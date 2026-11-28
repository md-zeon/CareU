/** State and actions for the browser only catalog operations prototype. */

import type {
  CatalogActionId,
  CatalogActivityEvent,
  CatalogCategory,
  CatalogDataState,
  CatalogReasonCode,
  CareUProduct,
  LowStockAlert,
  PriceRecord,
  StockMovement,
  SupplierReceipt,
} from "../../mock/platform-admin/catalog/index.ts";

export const CATALOG_STORAGE_KEY = "careu.prototype.admin-catalog-v1";
export const CATALOG_STORAGE_VERSION = 1;

export type CatalogLocale = "en" | "bn";

export type CatalogStoredState = CatalogDataState & {
  personaId: string | null;
};

export type CategoryAttributeInput = {
  key: string;
  labelEn: string;
  labelBn: string;
  valueType: "text" | "number" | "select";
  required: boolean;
};

export type CatalogBaseInput = {
  locale: CatalogLocale;
};

export type CreateCategoryInput = CatalogBaseInput & {
  nameEn: string;
  nameBn: string;
  slug: string;
  parentId: string | null;
  attributes: CategoryAttributeInput[];
  reasonCode: CatalogReasonCode;
};

export type ArchiveCategoryInput = CatalogBaseInput & {
  id: string;
  reasonCode: CatalogReasonCode;
  note?: string;
};

export type SetPriceInput = CatalogBaseInput & {
  variantId: string;
  /** Whole BDT only, as a decimal string. Converted with bdtToPoisha. */
  amountBdt: string;
  reasonCode: CatalogReasonCode;
  note?: string;
  /** Prototype scenario flag: a stale editor cannot commit a write. */
  stale?: boolean;
};

export type ReceiptLineInput = {
  variantId: string;
  quantity: number;
  unitCostBdt: string;
};

export type RecordReceiptInput = CatalogBaseInput & {
  reference: string;
  supplierEn: string;
  supplierBn: string;
  dateEn: string;
  dateBn: string;
  lines: ReceiptLineInput[];
  reasonCode: CatalogReasonCode;
  note?: string;
};

export type AdjustStockInput = CatalogBaseInput & {
  variantId: string;
  quantity: number;
  reasonCode: CatalogReasonCode;
  note?: string;
};

export type ResolveAlertInput = CatalogBaseInput & {
  id: string;
  reasonCode: CatalogReasonCode;
  note?: string;
};

export type CatalogErrorCode = "invalid" | "forbidden" | "not_found" | "conflict" | "stale";

export type CatalogError = {
  code: CatalogErrorCode;
  messageKey: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export type CatalogFailure = { ok: false; error: CatalogError };
export type CatalogResult<T> = { ok: true; data: T } | CatalogFailure;

export type CatalogActions = {
  resetForPersona: (personaId: string) => void;
  createCategory: (input: CreateCategoryInput, activePersonaId: string) => CatalogResult<CatalogCategory>;
  archiveCategory: (input: ArchiveCategoryInput, activePersonaId: string) => CatalogResult<CatalogCategory>;
  setPrice: (input: SetPriceInput, activePersonaId: string) => CatalogResult<PriceRecord>;
  recordReceipt: (input: RecordReceiptInput, activePersonaId: string) => CatalogResult<SupplierReceipt>;
  adjustStock: (input: AdjustStockInput, activePersonaId: string) => CatalogResult<StockMovement>;
  resolveAlert: (input: ResolveAlertInput, activePersonaId: string) => CatalogResult<LowStockAlert>;
  clear: () => void;
};

export type CatalogStore = CatalogStoredState & CatalogActions;

export type CatalogActionResultMap = {
  create_category: CatalogCategory;
  archive_category: CatalogCategory;
  set_price: PriceRecord;
  record_receipt: SupplierReceipt;
  adjust_stock: StockMovement;
  resolve_alert: LowStockAlert;
};

export type CatalogEntityType = CatalogActivityEvent["entityType"];
export type CatalogGuardAction = CatalogActionId;
export type CatalogProduct = CareUProduct;
