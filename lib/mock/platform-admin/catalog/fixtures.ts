/** Seeded, representative CareU first party fixtures. No database writes. */

import { bdtToPoisha } from "../../../money/index.ts";
import { l } from "../../../mock/types.ts";
import type {
  CareUProduct,
  CatalogActivityEvent,
  CatalogCategory,
  LowStockAlert,
  PriceRecord,
  ProductVariant,
  SupplierReceipt,
  StockMovement,
} from "./types.ts";

function poisha(bdt: number): string {
  return bdtToPoisha(BigInt(bdt)).toString();
}

export const catalogFixtureCategories: CatalogCategory[] = [
  {
    id: "cat-mobile",
    slug: "mobile-and-accessories",
    name: l("Mobile and accessories", "মোবাইল ও আনুষাঙ্গিক"),
    parentId: null,
    status: "active",
    sortOrder: 1,
    attributes: [
      { id: "attr-mobile-network", key: "network", label: l("Network", "নেটওয়ার্ক"), valueType: "select", required: true },
      { id: "attr-mobile-storage", key: "storage", label: l("Storage", "স্টোরেজ"), valueType: "select", required: true },
    ],
  },
  {
    id: "cat-mobile-phones",
    slug: "mobile-phones",
    name: l("Mobile phones", "মোবাইল ফোন"),
    parentId: "cat-mobile",
    status: "active",
    sortOrder: 2,
    attributes: [
      { id: "attr-phone-ram", key: "ram", label: l("RAM", "র্যাম"), valueType: "select", required: true },
      { id: "attr-phone-colour", key: "colour", label: l("Colour", "রঙ"), valueType: "text", required: false },
    ],
  },
  {
    id: "cat-chargers",
    slug: "chargers-and-cables",
    name: l("Chargers and cables", "চার্জার ও কেবল"),
    parentId: "cat-mobile",
    status: "active",
    sortOrder: 3,
    attributes: [
      { id: "attr-charger-watt", key: "wattage", label: l("Wattage", "ওয়াটেজ"), valueType: "number", required: true },
    ],
  },
  {
    id: "cat-electronics",
    slug: "electronics",
    name: l("Electronics", "ইলেকট্রনিক্স"),
    parentId: null,
    status: "active",
    sortOrder: 4,
    attributes: [
      { id: "attr-electronics-warranty", key: "warranty", label: l("Warranty", "ওয়ারেন্টি"), valueType: "text", required: true },
    ],
  },
  {
    id: "cat-laptops",
    slug: "laptops",
    name: l("Laptops", "ল্যাপটপ"),
    parentId: "cat-electronics",
    status: "active",
    sortOrder: 5,
    attributes: [
      { id: "attr-laptop-cpu", key: "processor", label: l("Processor", "প্রসেসর"), valueType: "text", required: true },
      { id: "attr-laptop-memory", key: "memory", label: l("Memory", "মেমরি"), valueType: "select", required: false },
    ],
  },
  {
    id: "cat-fashion",
    slug: "fashion",
    name: l("Fashion", "ফ্যাশন"),
    parentId: null,
    status: "active",
    sortOrder: 6,
    attributes: [
      { id: "attr-fashion-size", key: "size", label: l("Size", "সাইজ"), valueType: "select", required: true },
    ],
  },
  {
    id: "cat-menswear",
    slug: "menswear",
    name: l("Menswear", "পুরুষদের পোশাক"),
    parentId: "cat-fashion",
    status: "active",
    sortOrder: 7,
    attributes: [
      { id: "attr-menswear-fabric", key: "fabric", label: l("Fabric", "কাপড়"), valueType: "text", required: true },
    ],
  },
  {
    id: "cat-home",
    slug: "home-and-living",
    name: l("Home and living", "ঘর ও জীবনযাপন"),
    parentId: null,
    status: "active",
    sortOrder: 8,
    attributes: [
      { id: "attr-home-material", key: "material", label: l("Material", "উপাদান"), valueType: "text", required: true },
    ],
  },
  {
    id: "cat-cookware",
    slug: "cookware",
    name: l("Cookware", "রান্নার সামগ্রী"),
    parentId: "cat-home",
    status: "active",
    sortOrder: 9,
    attributes: [
      { id: "attr-cookware-pieces", key: "pieces", label: l("Pieces", "পিস সংখ্যা"), valueType: "number", required: true },
    ],
  },
  {
    id: "cat-seasonal",
    slug: "seasonal-picks",
    name: l("Seasonal picks", "মৌসুমী নির্বাচন"),
    parentId: null,
    status: "archived",
    sortOrder: 10,
    attributes: [
      { id: "attr-seasonal-note", key: "season", label: l("Season", "মৌসুম"), valueType: "text", required: false },
    ],
  },
];

export const catalogFixtureProducts: CareUProduct[] = [
  {
    id: "prod-vivo-y28",
    name: l("Vivo Y28 5G", "ভিভো ওয়াই২৮ ৫জি"),
    categoryId: "cat-mobile-phones",
    status: "active",
    mediaLabel: l("Phone media placeholders", "ফোনের মিডিয়া প্লেসহোল্ডার"),
    variantIds: ["var-vivo-128", "var-vivo-256"],
  },
  {
    id: "prod-fast-charger",
    name: l("65W Fast Charger", "৬৫ ওয়াট ফাস্ট চার্জার"),
    categoryId: "cat-chargers",
    status: "active",
    mediaLabel: l("Charger media placeholders", "চার্জারের মিডিয়া প্লেসহোল্ডার"),
    variantIds: ["var-charger-65"],
  },
  {
    id: "prod-laptop",
    name: l("Core i5 14 inch Laptop", "কোর i5 ১৪ ইঞ্চি ল্যাপটপ"),
    categoryId: "cat-laptops",
    status: "active",
    mediaLabel: l("Laptop media placeholders", "ল্যাপটপের মিডিয়া প্লেসহোল্ডার"),
    variantIds: ["var-laptop-i5"],
  },
  {
    id: "prod-cotton-shirt",
    name: l("Men's Cotton Shirt", "পুরুষদের কটন শার্ট"),
    categoryId: "cat-menswear",
    status: "active",
    mediaLabel: l("Shirt media placeholders", "শার্টের মিডিয়া প্লেসহোল্ডার"),
    variantIds: ["var-shirt-m", "var-shirt-l"],
  },
  {
    id: "prod-cookware",
    name: l("Non-stick Cookware Set", "নন-স্টিক কুকওয়্যার সেট"),
    categoryId: "cat-cookware",
    status: "active",
    mediaLabel: l("Cookware media placeholders", "কুকওয়্যারের মিডিয়া প্লেসহোল্ডার"),
    variantIds: ["var-cookware-6"],
  },
  {
    id: "prod-cleanser",
    name: l("Gentle Foaming Cleanser", "জেন্টল ফোমিং ক্লিনজার"),
    categoryId: "cat-mobile",
    status: "draft",
    mediaLabel: l("Cleanser media placeholders", "ক্লিনজারের মিডিয়া প্লেসহোল্ডার"),
    variantIds: ["var-cleanser-150"],
  },
];

export const catalogFixtureVariants: ProductVariant[] = [
  { id: "var-vivo-128", productId: "prod-vivo-y28", sku: "CARU-VIVO-128", name: l("128 GB", "১২৮ জিবি"), status: "active", stock: 18, threshold: 10 },
  { id: "var-vivo-256", productId: "prod-vivo-y28", sku: "CARU-VIVO-256", name: l("256 GB", "২৫৬ জিবি"), status: "active", stock: 4, threshold: 10 },
  { id: "var-charger-65", productId: "prod-fast-charger", sku: "CARU-CHG-65W", name: l("65W white", "৬৫ ওয়াট সাদা"), status: "active", stock: 42, threshold: 12 },
  { id: "var-laptop-i5", productId: "prod-laptop", sku: "CARU-LAP-I5", name: l("8 GB / 512 GB", "৮ জিবি / ৫১২ জিবি"), status: "active", stock: 0, threshold: 5 },
  { id: "var-shirt-m", productId: "prod-cotton-shirt", sku: "CARU-SHRT-M", name: l("Medium", "মিডিয়াম"), status: "active", stock: 8, threshold: 10 },
  { id: "var-shirt-l", productId: "prod-cotton-shirt", sku: "CARU-SHRT-L", name: l("Large", "লার্জ"), status: "active", stock: 24, threshold: 8 },
  { id: "var-cookware-6", productId: "prod-cookware", sku: "CARU-COOK-6", name: l("Six piece set", "ছয় পিস সেট"), status: "active", stock: 6, threshold: 8 },
  { id: "var-cleanser-150", productId: "prod-cleanser", sku: "CARU-CLN-150", name: l("150 ml", "১৫০ মিলি"), status: "inactive", stock: 31, threshold: 10 },
];

function fixturePrice(
  id: string,
  variantId: string,
  bdt: number,
  date: string,
  actor: string,
  status: "active" | "superseded" = "active",
): PriceRecord {
  return {
    id,
    variantId,
    amountPoisha: poisha(bdt),
    effectiveDateLabel: l(date, date),
    status,
    note: l("Illustrative CareU price only", "শুধুমাত্র কেয়ারইউয়ের উদাহরণ মূল্য"),
    reasonCode: "price_review",
    actorPersonaId: actor,
    createdAtLabel: l(date, date),
  };
}

export const catalogFixturePrices: PriceRecord[] = [
  fixturePrice("price-vivo-128", "var-vivo-128", 26999, "12 Nov, 10:15", "persona-platform-admin"),
  fixturePrice("price-vivo-256", "var-vivo-256", 29999, "12 Nov, 10:16", "persona-platform-admin"),
  fixturePrice("price-charger", "var-charger-65", 1499, "14 Nov, 11:20", "persona-platform-catalog"),
  fixturePrice("price-laptop", "var-laptop-i5", 72999, "15 Nov, 14:05", "persona-platform-catalog"),
  fixturePrice("price-shirt-m", "var-shirt-m", 1290, "16 Nov, 09:40", "persona-platform-catalog"),
  fixturePrice("price-shirt-l", "var-shirt-l", 1290, "16 Nov, 09:42", "persona-platform-catalog"),
  fixturePrice("price-cookware", "var-cookware-6", 3499, "18 Nov, 16:10", "persona-platform-admin"),
  fixturePrice("price-cleanser", "var-cleanser-150", 590, "20 Nov, 12:00", "persona-platform-admin"),
  fixturePrice("price-vivo-128-old", "var-vivo-128", 24999, "02 Nov, 08:30", "persona-platform-admin", "superseded"),
  fixturePrice("price-cookware-old", "var-cookware-6", 3299, "01 Nov, 15:00", "persona-platform-catalog", "superseded"),
];

function fixtureReceipt(
  id: string,
  reference: string,
  supplierEn: string,
  supplierBn: string,
  date: string,
  lineVariantId: string,
  quantity: number,
  unitBdt: number,
): SupplierReceipt {
  return {
    id,
    reference,
    supplier: l(supplierEn, supplierBn),
    dateLabel: l(date, date),
    lines: [{ id: `${id}-line`, variantId: lineVariantId, quantity, unitCostPoisha: poisha(unitBdt) }],
    reasonCode: "supplier_receipt",
    actorPersonaId: "persona-platform-inventory",
    createdAtLabel: l(date, date),
  };
}

export const catalogFixtureReceipts: SupplierReceipt[] = [
  fixtureReceipt("rcpt-101", "GRN-2026-101", "Dhaka Components", "ঢাকা কম্পোনেন্টস", "02 Nov, 09:10", "var-vivo-128", 20, 21000),
  fixtureReceipt("rcpt-102", "GRN-2026-102", "Dhaka Components", "ঢাকা কম্পোনেন্টস", "04 Nov, 10:25", "var-vivo-256", 12, 23200),
  fixtureReceipt("rcpt-103", "GRN-2026-103", "Power Source Ltd", "পাওয়ার সোর্স লিমিটেড", "05 Nov, 11:40", "var-charger-65", 30, 900),
  fixtureReceipt("rcpt-104", "GRN-2026-104", "Nova Devices", "নোভা ডিভাইসেস", "07 Nov, 15:05", "var-laptop-i5", 6, 61000),
  fixtureReceipt("rcpt-105", "GRN-2026-105", "Textile House", "টেক্সটাইল হাউস", "08 Nov, 09:55", "var-shirt-m", 25, 620),
  fixtureReceipt("rcpt-106", "GRN-2026-106", "Textile House", "টেক্সটাইল হাউস", "09 Nov, 13:20", "var-shirt-l", 28, 620),
  fixtureReceipt("rcpt-107", "GRN-2026-107", "Home Supply Co", "হোম সাপ্লাই কো", "10 Nov, 10:30", "var-cookware-6", 14, 2400),
  fixtureReceipt("rcpt-108", "GRN-2026-108", "Care Direct", "কেয়ার ডাইরেক্ট", "11 Nov, 16:45", "var-cleanser-150", 40, 310),
  fixtureReceipt("rcpt-109", "GRN-2026-109", "Dhaka Components", "ঢাকা কম্পোনেন্টস", "13 Nov, 08:15", "var-vivo-128", 18, 21000),
  fixtureReceipt("rcpt-110", "GRN-2026-110", "Power Source Ltd", "পাওয়ার সোর্স লিমিটেড", "15 Nov, 12:10", "var-charger-65", 24, 900),
  fixtureReceipt("rcpt-111", "GRN-2026-111", "Nova Devices", "নোভা ডিভাইসেস", "17 Nov, 14:35", "var-laptop-i5", 4, 61000),
  fixtureReceipt("rcpt-112", "GRN-2026-112", "Home Supply Co", "হোম সাপ্লাই কো", "19 Nov, 11:00", "var-cookware-6", 10, 2400),
];

function fixtureMovement(
  id: string,
  variantId: string,
  quantity: number,
  reason: StockMovement["reason"],
  balance: number,
  date: string,
  receiptId?: string,
): StockMovement {
  return {
    id,
    variantId,
    receiptId,
    quantity,
    reason,
    reasonCode: reason === "receipt" ? "supplier_receipt" : reason === "damage" ? "damage" : reason === "adjustment" ? "stock_count" : "restock",
    actorPersonaId: "persona-platform-inventory",
    resultingBalance: balance,
    createdAtLabel: l(date, date),
  };
}

export const catalogFixtureMovements: StockMovement[] = [
  fixtureMovement("mov-201", "var-vivo-128", 20, "receipt", 20, "02 Nov, 09:10", "rcpt-101"),
  fixtureMovement("mov-202", "var-vivo-128", -2, "sale", 18, "06 Nov, 18:20"),
  fixtureMovement("mov-203", "var-vivo-256", 12, "receipt", 12, "04 Nov, 10:25", "rcpt-102"),
  fixtureMovement("mov-204", "var-vivo-256", -8, "sale", 4, "10 Nov, 13:00"),
  fixtureMovement("mov-205", "var-charger-65", 30, "receipt", 30, "05 Nov, 11:40", "rcpt-103"),
  fixtureMovement("mov-206", "var-charger-65", 12, "receipt", 42, "15 Nov, 12:10", "rcpt-110"),
  fixtureMovement("mov-207", "var-laptop-i5", 6, "receipt", 6, "07 Nov, 15:05", "rcpt-104"),
  fixtureMovement("mov-208", "var-laptop-i5", -6, "sale", 0, "12 Nov, 17:30"),
  fixtureMovement("mov-209", "var-shirt-m", 25, "receipt", 25, "08 Nov, 09:55", "rcpt-105"),
  fixtureMovement("mov-210", "var-shirt-m", -17, "sale", 8, "14 Nov, 19:10"),
  fixtureMovement("mov-211", "var-shirt-l", 28, "receipt", 28, "09 Nov, 13:20", "rcpt-106"),
  fixtureMovement("mov-212", "var-shirt-l", -4, "sale", 24, "18 Nov, 10:00"),
  fixtureMovement("mov-213", "var-cookware-6", 14, "receipt", 14, "10 Nov, 10:30", "rcpt-107"),
  fixtureMovement("mov-214", "var-cookware-6", -8, "damage", 6, "20 Nov, 15:40"),
  fixtureMovement("mov-215", "var-cleanser-150", 40, "receipt", 40, "11 Nov, 16:45", "rcpt-108"),
  fixtureMovement("mov-216", "var-cleanser-150", -9, "adjustment", 31, "21 Nov, 09:25"),
];

function fixtureAlert(
  id: string,
  variantId: string,
  threshold: number,
  stockAtAlert: number,
  date: string,
  status: "open" | "resolved" = "open",
): LowStockAlert {
  return {
    id,
    variantId,
    threshold,
    stockAtAlert,
    status,
    actorPersonaId: "persona-platform-inventory",
    createdAtLabel: l(date, date),
    ...(status === "resolved" ? { resolvedAtLabel: l(date, date), reasonCode: "restock" as const } : {}),
  };
}

export const catalogFixtureAlerts: LowStockAlert[] = [
  fixtureAlert("alert-301", "var-vivo-256", 10, 4, "11 Nov, 08:00"),
  fixtureAlert("alert-302", "var-laptop-i5", 5, 0, "12 Nov, 17:35"),
  fixtureAlert("alert-303", "var-shirt-m", 10, 8, "15 Nov, 09:00"),
  fixtureAlert("alert-304", "var-cookware-6", 8, 6, "21 Nov, 15:45"),
  fixtureAlert("alert-305", "var-vivo-128", 10, 9, "18 Nov, 10:00", "resolved"),
  fixtureAlert("alert-306", "var-charger-65", 12, 11, "19 Nov, 11:00", "resolved"),
  fixtureAlert("alert-307", "var-shirt-l", 8, 7, "20 Nov, 12:00", "resolved"),
  fixtureAlert("alert-308", "var-cleanser-150", 10, 8, "22 Nov, 10:00"),
];

function fixtureEvent(
  id: string,
  entityType: CatalogActivityEvent["entityType"],
  entityId: string,
  action: CatalogActivityEvent["action"],
  actor: string,
  date: string,
): CatalogActivityEvent {
  return {
    id,
    entityType,
    entityId,
    action,
    actorPersonaId: actor,
    reasonCode: action === "set_price" ? "price_review" : action === "resolve_alert" ? "alert_resolution" : "supplier_receipt",
    createdAtLabel: l(date, date),
  };
}

export const catalogFixtureActivity: CatalogActivityEvent[] = [
  fixtureEvent("event-401", "receipt", "rcpt-112", "record_receipt", "persona-platform-inventory", "19 Nov, 11:00"),
  fixtureEvent("event-402", "price", "price-cookware", "set_price", "persona-platform-admin", "19 Nov, 15:20"),
  fixtureEvent("event-403", "stock", "mov-214", "adjust_stock", "persona-platform-inventory", "20 Nov, 15:40"),
  fixtureEvent("event-404", "alert", "alert-306", "resolve_alert", "persona-platform-inventory", "20 Nov, 16:00"),
  fixtureEvent("event-405", "category", "cat-cookware", "create_category", "persona-platform-catalog", "21 Nov, 09:10"),
  fixtureEvent("event-406", "receipt", "rcpt-108", "record_receipt", "persona-platform-inventory", "21 Nov, 10:30"),
  fixtureEvent("event-407", "price", "price-vivo-128", "set_price", "persona-platform-catalog", "22 Nov, 11:45"),
  fixtureEvent("event-408", "alert", "alert-307", "resolve_alert", "persona-platform-inventory", "22 Nov, 13:05"),
];
