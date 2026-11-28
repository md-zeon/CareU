/** Stable, browser only fixtures for the platform operations prototype. */

import { l, type LocalizedText } from "../../../mock/types.ts";
import type {
  MockAdminCodCollection,
  MockAdminCodDiscrepancy,
  MockAdminCodRemittance,
  MockAdminDeliveryAssignment,
  MockAdminOrderItemSnapshot,
  MockAdminOrderView,
  MockAdminPaymentView,
  MockAdminProofRecord,
  MockAdminShipmentView,
  MockDeliveryAssignmentEvent,
  MockOpsActivityEvent,
  MockPaymentEvent,
  MockShipmentStatusEvent,
  OpsDataState,
  OpsMoney,
  OpsShipmentStatus,
} from "./types.ts";

const PLATFORM_ADMIN = "persona-platform-admin";
const DELIVERY_OPS = "persona-platform-delivery";
const FINANCE = "persona-platform-finance";

function money(bdt: number): OpsMoney {
  return (BigInt(bdt) * 100n).toString();
}

function item(
  id: string,
  shipmentId: string,
  titleEn: string,
  titleBn: string,
  variantEn: string,
  variantBn: string,
  quantity: number,
  unitBdt: number,
): MockAdminOrderItemSnapshot {
  const unitPricePoisha = money(unitBdt);
  return {
    id,
    shipmentId,
    title: l(titleEn, titleBn),
    variantLabel: l(variantEn, variantBn),
    quantity,
    unitPricePoisha,
    lineTotalPoisha: (BigInt(unitPricePoisha) * BigInt(quantity)).toString(),
  };
}

function statusEvent(
  id: string,
  status: OpsShipmentStatus,
  en: string,
  bn: string,
  actorPersonaId = PLATFORM_ADMIN,
): MockShipmentStatusEvent {
  return { id, status, atLabel: l(en, bn), actorPersonaId };
}

function paymentEvent(
  id: string,
  status: MockPaymentEvent["status"],
  en: string,
  bn: string,
  sourceEn: string,
  sourceBn: string,
  extra: Partial<Pick<MockPaymentEvent, "reference" | "note">> = {},
): MockPaymentEvent {
  return {
    id,
    status,
    atLabel: l(en, bn),
    sourceLabel: l(sourceEn, sourceBn),
    ...extra,
  };
}

export const opsFixtureOrders: MockAdminOrderView[] = [
  {
    id: "order-1001",
    orderNumber: "CU-2026-1001",
    placedAtLabel: l("28 Nov 2026, 10:24", "২৮ নভে ২০২৬, ১০:২৪"),
    customerLabel: l("Mock customer 01", "মক গ্রাহক ০১"),
    method: "online",
    status: "processing",
    currency: "BDT",
    subtotalPoisha: money(3298),
    deliveryFeePoisha: money(60),
    discountPoisha: money(0),
    taxPoisha: money(0),
    totalPoisha: money(3358),
    paymentId: "pay-1001",
    shipmentIds: ["shp-1001-a", "shp-1001-b"],
  },
  {
    id: "order-1002",
    orderNumber: "CU-2026-1002",
    placedAtLabel: l("28 Nov 2026, 09:52", "২৮ নভে ২০২৬, ০৯:৫২"),
    customerLabel: l("Mock customer 02", "মক গ্রাহক ০২"),
    method: "cod",
    status: "shipped",
    currency: "BDT",
    subtotalPoisha: money(1890),
    deliveryFeePoisha: money(50),
    discountPoisha: money(0),
    taxPoisha: money(0),
    totalPoisha: money(1940),
    paymentId: "pay-1002",
    shipmentIds: ["shp-1002-a"],
  },
  {
    id: "order-1003",
    orderNumber: "CU-2026-1003",
    placedAtLabel: l("27 Nov 2026, 18:10", "২৭ নভে ২০২৬, ১৮:১০"),
    customerLabel: l("Mock customer 03", "মক গ্রাহক ০৩"),
    method: "cod",
    status: "delivered",
    currency: "BDT",
    subtotalPoisha: money(2450),
    deliveryFeePoisha: money(60),
    discountPoisha: money(0),
    taxPoisha: money(0),
    totalPoisha: money(2510),
    paymentId: "pay-1003",
    shipmentIds: ["shp-1003-a"],
  },
  {
    id: "order-1004",
    orderNumber: "CU-2026-1004",
    placedAtLabel: l("27 Nov 2026, 16:45", "২৭ নভে ২০২৬, ১৬:৪৫"),
    customerLabel: l("Mock customer 04", "মক গ্রাহক ০৪"),
    method: "online",
    status: "pending",
    currency: "BDT",
    subtotalPoisha: money(899),
    deliveryFeePoisha: money(40),
    discountPoisha: money(0),
    taxPoisha: money(0),
    totalPoisha: money(939),
    paymentId: "pay-1004",
    shipmentIds: ["shp-1004-a"],
  },
  {
    id: "order-1005",
    orderNumber: "CU-2026-1005",
    placedAtLabel: l("27 Nov 2026, 12:05", "২৭ নভে ২০২৬, ১২:০৫"),
    customerLabel: l("Mock customer 05", "মক গ্রাহক ০৫"),
    method: "online",
    status: "cancelled",
    currency: "BDT",
    subtotalPoisha: money(1120),
    deliveryFeePoisha: money(50),
    discountPoisha: money(0),
    taxPoisha: money(0),
    totalPoisha: money(1170),
    paymentId: "pay-1005",
    shipmentIds: ["shp-1005-a"],
  },
  {
    id: "order-1006",
    orderNumber: "CU-2026-1006",
    placedAtLabel: l("26 Nov 2026, 20:31", "২৬ নভে ২০২৬, ২০:৩১"),
    customerLabel: l("Mock customer 06", "মক গ্রাহক ০৬"),
    method: "online",
    status: "returned",
    currency: "BDT",
    subtotalPoisha: money(3100),
    deliveryFeePoisha: money(70),
    discountPoisha: money(0),
    taxPoisha: money(0),
    totalPoisha: money(3170),
    paymentId: "pay-1006",
    shipmentIds: ["shp-1006-a"],
  },
  {
    id: "order-1007",
    orderNumber: "CU-2026-1007",
    placedAtLabel: l("26 Nov 2026, 17:18", "২৬ নভে ২০২৬, ১৭:১৮"),
    customerLabel: l("Mock customer 07", "মক গ্রাহক ০৭"),
    method: "cod",
    status: "shipped",
    currency: "BDT",
    subtotalPoisha: money(4280),
    deliveryFeePoisha: money(80),
    discountPoisha: money(0),
    taxPoisha: money(0),
    totalPoisha: money(4360),
    paymentId: "pay-1007",
    shipmentIds: ["shp-1007-a"],
  },
  {
    id: "order-1008",
    orderNumber: "CU-2026-1008",
    placedAtLabel: l("26 Nov 2026, 11:02", "২৬ নভে ২০২৬, ১১:০২"),
    customerLabel: l("Mock customer 08", "মক গ্রাহক ০৮"),
    method: "cod",
    status: "shipped",
    currency: "BDT",
    subtotalPoisha: money(2650),
    deliveryFeePoisha: money(60),
    discountPoisha: money(0),
    taxPoisha: money(0),
    totalPoisha: money(2710),
    paymentId: "pay-1008",
    shipmentIds: ["shp-1008-a"],
  },
  {
    id: "order-1009",
    orderNumber: "CU-2026-1009",
    placedAtLabel: l("25 Nov 2026, 15:40", "২৫ নভে ২০২৬, ১৫:৪০"),
    customerLabel: l("Mock customer 09", "মক গ্রাহক ০৯"),
    method: "online",
    status: "processing",
    currency: "BDT",
    subtotalPoisha: money(1750),
    deliveryFeePoisha: money(50),
    discountPoisha: money(0),
    taxPoisha: money(0),
    totalPoisha: money(1800),
    paymentId: "pay-1009",
    shipmentIds: ["shp-1009-a"],
  },
  {
    id: "order-1010",
    orderNumber: "CU-2026-1010",
    placedAtLabel: l("25 Nov 2026, 08:16", "২৫ নভে ২০২৬, ০৮:১৬"),
    customerLabel: l("Mock customer 10", "মক গ্রাহক ১০"),
    method: "online",
    status: "pending",
    currency: "BDT",
    subtotalPoisha: money(1320),
    deliveryFeePoisha: money(50),
    discountPoisha: money(0),
    taxPoisha: money(0),
    totalPoisha: money(1370),
    paymentId: "pay-1010",
    shipmentIds: ["shp-1010-a"],
  },
];

export const opsFixtureShipments: MockAdminShipmentView[] = [
  {
    id: "shp-1001-a",
    orderId: "order-1001",
    shopId: "shop-careu",
    shopLabel: l("CareU first party", "কেয়ারইউ প্রথম পক্ষ"),
    sellerKind: "careu_first_party",
    method: "careu_managed",
    paymentMethod: "online",
    status: "packed",
    codStatus: "none",
    trackingCode: "CUCAREU1001A",
    deliveryFeePoisha: money(60),
    currency: "BDT",
    items: [item("item-1001-a1", "shp-1001-a", "Cotton pillow", "কটন বলিশ", "Ivory / standard", "আইভরি / স্ট্যান্ডার্ড", 2, 899)],
    statusHistory: [
      statusEvent("hist-1001-a1", "pending", "28 Nov, 10:24", "২৮ নভে, ১০:২৪"),
      statusEvent("hist-1001-a2", "packed", "28 Nov, 12:10", "২৮ নভে, ১২:১০"),
    ],
  },
  {
    id: "shp-1001-b",
    orderId: "order-1001",
    shopId: "shop-urban",
    shopLabel: l("Urban Collection", "আরবান কালেকশন"),
    sellerKind: "third_party",
    method: "seller_managed",
    paymentMethod: "online",
    status: "pending",
    codStatus: "none",
    trackingCode: null,
    deliveryFeePoisha: money(60),
    currency: "BDT",
    items: [item("item-1001-b1", "shp-1001-b", "Linen cushion cover", "লিনেন কুশন কভার", "Grey / 40cm", "ধূসর / ৪০সেমি", 1, 1500)],
    statusHistory: [statusEvent("hist-1001-b1", "pending", "28 Nov, 10:24", "২৮ নভে, ১০:২৪")],
  },
  {
    id: "shp-1002-a",
    orderId: "order-1002",
    shopId: "shop-careu",
    shopLabel: l("CareU first party", "কেয়ারইউ প্রথম পক্ষ"),
    sellerKind: "careu_first_party",
    method: "careu_managed",
    paymentMethod: "cod",
    status: "shipped",
    codStatus: "courier_held",
    trackingCode: "CUCAREU1002A",
    deliveryFeePoisha: money(50),
    currency: "BDT",
    items: [item("item-1002-a1", "shp-1002-a", "Kitchen storage set", "রান্নাঘর সংরক্ষণ সেট", "White / 3 pieces", "সাদা / ৩ পিস", 1, 1890)],
    statusHistory: [
      statusEvent("hist-1002-a1", "pending", "28 Nov, 09:52", "২৮ নভে, ০৯:৫২"),
      statusEvent("hist-1002-a2", "packed", "28 Nov, 11:12", "২৮ নভে, ১১:১২"),
      statusEvent("hist-1002-a3", "shipped", "28 Nov, 14:40", "২৮ নভে, ১৪:৪০", DELIVERY_OPS),
    ],
  },
  {
    id: "shp-1003-a",
    orderId: "order-1003",
    shopId: "shop-careu",
    shopLabel: l("CareU first party", "কেয়ারইউ প্রথম পক্ষ"),
    sellerKind: "careu_first_party",
    method: "careu_managed",
    paymentMethod: "cod",
    status: "delivered",
    codStatus: "remitted",
    trackingCode: "CUCAREU1003A",
    deliveryFeePoisha: money(60),
    currency: "BDT",
    items: [item("item-1003-a1", "shp-1003-a", "Wall shelf", "ওয়াল শেল্ফ", "Oak / medium", "ওক / মাঝারি", 1, 2450)],
    statusHistory: [
      statusEvent("hist-1003-a1", "pending", "27 Nov, 18:10", "২৭ নভে, ১৮:১০"),
      statusEvent("hist-1003-a2", "shipped", "27 Nov, 21:30", "২৭ নভে, ২১:৩০", DELIVERY_OPS),
      statusEvent("hist-1003-a3", "delivered", "28 Nov, 13:05", "২৮ নভে, ১৩:০৫", DELIVERY_OPS),
    ],
  },
  {
    id: "shp-1004-a",
    orderId: "order-1004",
    shopId: "shop-careu",
    shopLabel: l("CareU first party", "কেয়ারইউ প্রথম পক্ষ"),
    sellerKind: "careu_first_party",
    method: "careu_managed",
    paymentMethod: "online",
    status: "pending",
    codStatus: "none",
    trackingCode: null,
    deliveryFeePoisha: money(40),
    currency: "BDT",
    items: [item("item-1004-a1", "shp-1004-a", "Bath towel", "বাথ তোয়ালে", "Sky / single", "স্কাই / সিঙ্গেল", 1, 899)],
    statusHistory: [statusEvent("hist-1004-a1", "pending", "27 Nov, 16:45", "২৭ নভে, ১৬:৪৫")],
  },
  {
    id: "shp-1005-a",
    orderId: "order-1005",
    shopId: "shop-urban",
    shopLabel: l("Urban Collection", "আরবান কালেকশন"),
    sellerKind: "third_party",
    method: "seller_managed",
    paymentMethod: "online",
    status: "cancelled",
    codStatus: "none",
    trackingCode: null,
    deliveryFeePoisha: money(50),
    currency: "BDT",
    items: [item("item-1005-a1", "shp-1005-a", "Desk organiser", "ডেস্ক অর্গানাইজার", "Black / small", "কালো / ছোট", 1, 1120)],
    statusHistory: [
      statusEvent("hist-1005-a1", "pending", "27 Nov, 12:05", "২৭ নভে, ১২:০৫"),
      statusEvent("hist-1005-a2", "cancelled", "27 Nov, 14:20", "২৭ নভে, ১৪:২০", FINANCE),
    ],
  },
  {
    id: "shp-1006-a",
    orderId: "order-1006",
    shopId: "shop-careu",
    shopLabel: l("CareU first party", "কেয়ারইউ প্রথম পক্ষ"),
    sellerKind: "careu_first_party",
    method: "careu_managed",
    paymentMethod: "online",
    status: "returned",
    codStatus: "none",
    trackingCode: "CUCAREU1006A",
    deliveryFeePoisha: money(70),
    currency: "BDT",
    items: [item("item-1006-a1", "shp-1006-a", "Ceramic vase", "সিরামিক ভেজ", "Sand / large", "বালুচর / বড়", 1, 3100)],
    statusHistory: [
      statusEvent("hist-1006-a1", "delivered", "27 Nov, 22:40", "২৭ নভে, ২২:৪০", DELIVERY_OPS),
      statusEvent("hist-1006-a2", "returned", "28 Nov, 09:15", "২৮ নভে, ০৯:১৫"),
    ],
  },
  {
    id: "shp-1007-a",
    orderId: "order-1007",
    shopId: "shop-careu",
    shopLabel: l("CareU first party", "কেয়ারইউ প্রথম পক্ষ"),
    sellerKind: "careu_first_party",
    method: "careu_managed",
    paymentMethod: "cod",
    status: "out_for_delivery",
    codStatus: "discrepancy_open",
    trackingCode: "CUCAREU1007A",
    deliveryFeePoisha: money(80),
    currency: "BDT",
    items: [
      item("item-1007-a1", "shp-1007-a", "Cotton bed sheet", "কটন বিছানা চাদর", "Green / queen", "সবুজ / কুইন", 1, 2480),
      item("item-1007-a2", "shp-1007-a", "Pillow case pair", "বলিশ কেস জোড়া", "Green / standard", "সবুজ / স্ট্যান্ডার্ড", 2, 900),
    ],
    statusHistory: [
      statusEvent("hist-1007-a1", "pending", "26 Nov, 17:18", "২৬ নভে, ১৭:১৮"),
      statusEvent("hist-1007-a2", "shipped", "27 Nov, 08:30", "২৭ নভে, ০৮:৩০", DELIVERY_OPS),
      statusEvent("hist-1007-a3", "out_for_delivery", "28 Nov, 08:05", "২৮ নভে, ০৮:০৫", DELIVERY_OPS),
    ],
  },
  {
    id: "shp-1008-a",
    orderId: "order-1008",
    shopId: "shop-urban",
    shopLabel: l("Urban Collection", "আরবান কালেকশন"),
    sellerKind: "third_party",
    method: "careu_managed",
    paymentMethod: "cod",
    status: "shipped",
    codStatus: "resolved",
    trackingCode: "CUCAREU1008A",
    deliveryFeePoisha: money(60),
    currency: "BDT",
    items: [item("item-1008-a1", "shp-1008-a", "Woven table runner", "বোনা টেবিল রানার", "NATURAL / long", "প্রাকৃতিক / লম্বা", 1, 2650)],
    statusHistory: [
      statusEvent("hist-1008-a1", "pending", "26 Nov, 11:02", "২৬ নভে, ১১:০২"),
      statusEvent("hist-1008-a2", "shipped", "27 Nov, 16:50", "২৭ নভে, ১৬:৫০", DELIVERY_OPS),
    ],
  },
  {
    id: "shp-1009-a",
    orderId: "order-1009",
    shopId: "shop-careu",
    shopLabel: l("CareU first party", "কেয়ারইউ প্রথম পক্ষ"),
    sellerKind: "careu_first_party",
    method: "careu_managed",
    paymentMethod: "online",
    status: "packed",
    codStatus: "none",
    trackingCode: "CUCAREU1009A",
    deliveryFeePoisha: money(50),
    currency: "BDT",
    items: [item("item-1009-a1", "shp-1009-a", "Storage basket", "সংরক্ষণ ঝুড়ি", "Beige / medium", "বেজ / মাঝারি", 2, 875)],
    statusHistory: [
      statusEvent("hist-1009-a1", "pending", "25 Nov, 15:40", "২৫ নভে, ১৫:৪০"),
      statusEvent("hist-1009-a2", "packed", "26 Nov, 10:20", "২৬ নভে, ১০:২০"),
    ],
  },
  {
    id: "shp-1010-a",
    orderId: "order-1010",
    shopId: "shop-urban",
    shopLabel: l("Urban Collection", "আরবান কালেকশন"),
    sellerKind: "third_party",
    method: "seller_managed",
    paymentMethod: "online",
    status: "pending",
    codStatus: "none",
    trackingCode: null,
    deliveryFeePoisha: money(50),
    currency: "BDT",
    items: [item("item-1010-a1", "shp-1010-a", "Shoe rack", "জুতা র্যাক", "Walnut / 3 tier", "ওয়ালনাট / ৩ তলা", 1, 1320)],
    statusHistory: [statusEvent("hist-1010-a1", "pending", "25 Nov, 08:16", "২৫ নভে, ০৮:১৬")],
  },
];

export const opsFixturePayments: MockAdminPaymentView[] = [
  {
    id: "pay-1001", orderId: "order-1001", method: "online", providerLabel: l("SSLCommerz (mock)", "এসএসএলকমার্জ (মক)"),
    status: "settled", reference: "GATE-1001", amountPoisha: money(3358), currency: "BDT",
    redirectObserved: true, createdAtLabel: l("28 Nov, 10:24", "২৮ নভে, ১০:২৪"), updatedAtLabel: l("28 Nov, 10:26", "২৮ নভে, ১০:২৬"),
    events: [
      paymentEvent("pev-1001-1", "pending", "28 Nov, 10:24", "২৮ নভে, ১০:২৪", "Checkout started", "চেকআউট শুরু"),
      paymentEvent("pev-1001-2", "settled", "28 Nov, 10:26", "২৮ নভে, ১০:২৬", "Verified server callback", "যাচাইকৃত সার্ভার কলব্যাক", { reference: "GATE-1001" }),
    ],
  },
  {
    id: "pay-1002", orderId: "order-1002", method: "cod", providerLabel: l("CareU COD ledger (mock)", "কেয়ারইউ কেওডি খাতা (মক)"),
    status: "pending", reference: "COD-1002", amountPoisha: money(1940), currency: "BDT",
    redirectObserved: false, createdAtLabel: l("28 Nov, 09:52", "২৮ নভে, ০৯:৫২"), updatedAtLabel: l("28 Nov, 15:10", "২৮ নভে, ১৫:১০"),
    events: [
      paymentEvent("pev-1002-1", "pending", "28 Nov, 09:52", "২৮ নভে, ০৯:৫২", "COD order placed", "কেওডি অর্ডার দেওয়া"),
      paymentEvent("pev-1002-2", "pending", "28 Nov, 15:10", "২৮ নভে, ১৫:১০", "CareU collection recorded", "কেয়ারইউ সংগ্রহ রেকর্ড"),
    ],
  },
  {
    id: "pay-1003", orderId: "order-1003", method: "cod", providerLabel: l("CareU COD ledger (mock)", "কেয়ারইউ কেওডি খাতা (মক)"),
    status: "settled", reference: "COD-1003", amountPoisha: money(2510), currency: "BDT",
    redirectObserved: false, createdAtLabel: l("27 Nov, 18:10", "২৭ নভে, ১৮:১০"), updatedAtLabel: l("28 Nov, 14:30", "২৮ নভে, ১৪:৩০"),
    events: [
      paymentEvent("pev-1003-1", "pending", "27 Nov, 18:10", "২৭ নভে, ১৮:১০", "COD order placed", "কেওডি অর্ডার দেওয়া"),
      paymentEvent("pev-1003-2", "settled", "28 Nov, 14:30", "২৮ নভে, ১৪:৩০", "CareU remittance reconciled", "কেয়ারইউ রেমিটেন্স মিলানো", { reference: "REM-1003" }),
    ],
  },
  {
    id: "pay-1004", orderId: "order-1004", method: "online", providerLabel: l("SSLCommerz (mock)", "এসএসএলকমার্জ (মক)"),
    status: "pending", reference: "GATE-1004", amountPoisha: money(939), currency: "BDT",
    redirectObserved: true, createdAtLabel: l("27 Nov, 16:45", "২৭ নভে, ১৬:৪৫"), updatedAtLabel: l("27 Nov, 16:47", "২৭ নভে, ১৬:৪৭"),
    events: [
      paymentEvent("pev-1004-1", "pending", "27 Nov, 16:45", "২৭ নভে, ১৬:৪৫", "Checkout started", "চেকআউট শুরু"),
      paymentEvent("pev-1004-2", "pending", "27 Nov, 16:47", "২৭ নভে, ১৬:৪৭", "Browser redirect observed, not proof", "ব্রাউজার রিডাইরেক্ট দেখা গেছে, প্রমাণ নয়", { note: "No settlement applied from redirect." }),
    ],
  },
  {
    id: "pay-1005", orderId: "order-1005", method: "online", providerLabel: l("SSLCommerz (mock)", "এসএসএলকমার্জ (মক)"),
    status: "failed", reference: "GATE-1005", amountPoisha: money(1170), currency: "BDT",
    redirectObserved: true, createdAtLabel: l("27 Nov, 12:05", "২৭ নভে, ১২:০৫"), updatedAtLabel: l("27 Nov, 12:09", "২৭ নভে, ১২:০৯"),
    events: [
      paymentEvent("pev-1005-1", "pending", "27 Nov, 12:05", "২৭ নভে, ১২:০৫", "Checkout started", "চেকআউট শুরু"),
      paymentEvent("pev-1005-2", "failed", "27 Nov, 12:09", "২৭ নভে, ১২:০৯", "Gateway failure callback", "গেটওয়ে ব্যর্থতা কলব্যাক"),
    ],
  },
  {
    id: "pay-1006", orderId: "order-1006", method: "online", providerLabel: l("SSLCommerz (mock)", "এসএসএলকমার্জ (মক)"),
    status: "delayed", reference: "GATE-1006", amountPoisha: money(3170), currency: "BDT",
    redirectObserved: true, createdAtLabel: l("26 Nov, 20:31", "২৬ নভে, ২০:৩১"), updatedAtLabel: l("27 Nov, 22:45", "২৭ নভে, ২২:৪৫"),
    events: [
      paymentEvent("pev-1006-1", "pending", "26 Nov, 20:31", "২৬ নভে, ২০:৩১", "Checkout started", "চেকআউট শুরু"),
      paymentEvent("pev-1006-2", "delayed", "27 Nov, 22:45", "২৭ নভে, ২২:৪৫", "Gateway notification delayed", "গেটওয়ে বিজ্ঞপ্তি বিলম্বিত"),
    ],
  },
  {
    id: "pay-1007", orderId: "order-1007", method: "cod", providerLabel: l("CareU COD ledger (mock)", "কেয়ারইউ কেওডি খাতা (মক)"),
    status: "uncertain", reference: "COD-1007", amountPoisha: money(4360), currency: "BDT",
    redirectObserved: false, createdAtLabel: l("26 Nov, 17:18", "২৬ নভে, ১৭:১৮"), updatedAtLabel: l("28 Nov, 09:10", "২৮ নভে, ০৯:১০"),
    events: [
      paymentEvent("pev-1007-1", "pending", "26 Nov, 17:18", "২৬ নভে, ১৭:১৮", "COD order placed", "কেওডি অর্ডার দেওয়া"),
      paymentEvent("pev-1007-2", "uncertain", "28 Nov, 09:10", "২৮ নভে, ০৯:১০", "Collection shortfall under review", "সংগ্রহের ঘাটতি পর্যালোচনাধীন"),
    ],
  },
  {
    id: "pay-1008", orderId: "order-1008", method: "cod", providerLabel: l("CareU COD ledger (mock)", "কেয়ারইউ কেওডি খাতা (মক)"),
    status: "reconciled", reference: "COD-1008", amountPoisha: money(2710), currency: "BDT",
    redirectObserved: false, createdAtLabel: l("26 Nov, 11:02", "২৬ নভে, ১১:০২"), updatedAtLabel: l("27 Nov, 18:40", "২৭ নভে, ১৮:৪০"),
    events: [
      paymentEvent("pev-1008-1", "pending", "26 Nov, 11:02", "২৬ নভে, ১১:০২", "COD order placed", "কেওডি অর্ডার দেওয়া"),
      paymentEvent("pev-1008-2", "reconciled", "27 Nov, 18:40", "২৭ নভে, ১৮:৪০", "CareU review completed", "কেয়ারইউ পর্যালোচনা সম্পন্ন", { reference: "ADJ-1008" }),
    ],
  },
  {
    id: "pay-1009", orderId: "order-1009", method: "online", providerLabel: l("SSLCommerz (mock)", "এসএসএলকমার্জ (মক)"),
    status: "settled", reference: "GATE-1009", amountPoisha: money(1800), currency: "BDT",
    redirectObserved: false, createdAtLabel: l("25 Nov, 15:40", "২৫ নভে, ১৫:৪০"), updatedAtLabel: l("25 Nov, 15:43", "২৫ নভে, ১৫:৪৩"),
    events: [
      paymentEvent("pev-1009-1", "pending", "25 Nov, 15:40", "২৫ নভে, ১৫:৪০", "Checkout started", "চেকআউট শুরু"),
      paymentEvent("pev-1009-2", "settled", "25 Nov, 15:43", "২৫ নভে, ১৫:৪৩", "Verified server callback", "যাচাইকৃত সার্ভার কলব্যাক", { reference: "GATE-1009" }),
    ],
  },
  {
    id: "pay-1010", orderId: "order-1010", method: "online", providerLabel: l("SSLCommerz (mock)", "এসএসএলকমার্জ (মক)"),
    status: "failed", reference: "GATE-1010", amountPoisha: money(1370), currency: "BDT",
    redirectObserved: true, createdAtLabel: l("25 Nov, 08:16", "২৫ নভে, ০৮:১৬"), updatedAtLabel: l("25 Nov, 08:20", "২৫ নভে, ০৮:২০"),
    events: [
      paymentEvent("pev-1010-1", "pending", "25 Nov, 08:16", "২৫ নভে, ০৮:১৬", "Checkout started", "চেকআউট শুরু"),
      paymentEvent("pev-1010-2", "failed", "25 Nov, 08:20", "২৫ নভে, ০৮:২০", "Gateway failure callback", "গেটওয়ে ব্যর্থতা কলব্যাক"),
    ],
  },
];

export const opsFixtureCollections: MockAdminCodCollection[] = [
  {
    id: "col-1002", shipmentId: "shp-1002-a", reference: "COL-1002", amountPoisha: money(1940),
    holderKind: "courier", holderLabel: l("CareU courier 04", "কেয়ারইউ কুরিয়ার ০৪"), status: "courier_held",
    evidenceLabel: l("Collection label only", "শুধু সংগ্রহ লেবেল"), actorPersonaId: DELIVERY_OPS,
    createdAtLabel: l("28 Nov, 15:10", "২৮ নভে, ১৫:১০"),
  },
  {
    id: "col-1003", shipmentId: "shp-1003-a", reference: "COL-1003", amountPoisha: money(2510),
    holderKind: "careu_staff", holderLabel: l("CareU delivery staff 02", "কেয়ারইউ ডেলিভারি স্টাফ ০২"), status: "remitted",
    evidenceLabel: l("Collection label only", "শুধু সংগ্রহ লেবেল"), actorPersonaId: DELIVERY_OPS,
    createdAtLabel: l("28 Nov, 13:05", "২৮ নভে, ১৩:০৫"),
  },
  {
    id: "col-1007", shipmentId: "shp-1007-a", reference: "COL-1007", amountPoisha: money(3860),
    holderKind: "courier", holderLabel: l("CareU courier 07", "কেয়ারইউ কুরিয়ার ০৭"), status: "courier_held",
    evidenceLabel: l("Collection label only", "শুধু সংগ্রহ লেবেল"), actorPersonaId: DELIVERY_OPS,
    createdAtLabel: l("28 Nov, 09:10", "২৮ নভে, ০৯:১০"),
  },
  {
    id: "col-1008", shipmentId: "shp-1008-a", reference: "COL-1008", amountPoisha: money(2710),
    holderKind: "courier", holderLabel: l("CareU courier 11", "কেয়ারইউ কুরিয়ার ১১"), status: "remitted",
    evidenceLabel: l("Collection label only", "শুধু সংগ্রহ লেবেল"), actorPersonaId: DELIVERY_OPS,
    createdAtLabel: l("27 Nov, 17:20", "২৭ নভে, ১৭:২০"),
  },
];

export const opsFixtureRemittances: MockAdminCodRemittance[] = [
  {
    id: "rem-1003", shipmentId: "shp-1003-a", collectionId: "col-1003", amountPoisha: money(2510),
    method: "bank_transfer", destinationReference: "BANK-MOCK-1003", status: "reconciled",
    actorPersonaId: FINANCE, createdAtLabel: l("28 Nov, 14:30", "২৮ নভে, ১৪:৩০"),
  },
  {
    id: "rem-1008", shipmentId: "shp-1008-a", collectionId: "col-1008", amountPoisha: money(2710),
    method: "mobile_wallet", destinationReference: "WALLET-MOCK-1008", status: "reconciled",
    actorPersonaId: FINANCE, createdAtLabel: l("27 Nov, 18:40", "২৭ নভে, ১৮:৪০"),
  },
];

export const opsFixtureDiscrepancies: MockAdminCodDiscrepancy[] = [
  {
    id: "disc-1007", shipmentId: "shp-1007-a", amountPoisha: money(500), status: "open",
    reasonLabel: l("Collection shortfall under review", "সংগ্রহের ঘাটতি পর্যালোচনাধীন"),
    evidenceLabel: l("Count sheet label only", "শুধু গণনা শীট লেবেল"), actorPersonaId: FINANCE,
    createdAtLabel: l("28 Nov, 09:10", "২৮ নভে, ০৯:১০"),
  },
  {
    id: "disc-1008", shipmentId: "shp-1008-a", amountPoisha: money(120), status: "resolved",
    reasonLabel: l("Count difference reviewed", "গণনার পার্থক্য পর্যালোচিত"),
    evidenceLabel: l("Review note label only", "শুধু পর্যালোচনা নোট লেবেল"), actorPersonaId: FINANCE,
    createdAtLabel: l("27 Nov, 17:40", "২৭ নভে, ১৭:৪০"),
    resolutionNote: "Reviewed and evidenced in this browser only.",
    adjustmentAmountPoisha: money(120), resolvedAtLabel: l("27 Nov, 18:40", "২৭ নভে, ১৮:৪০"),
    resolvedByPersonaId: FINANCE,
  },
];

function assignmentEvent(
  id: string,
  action: MockDeliveryAssignmentEvent["action"],
  kind: MockDeliveryAssignmentEvent["assigneeKind"],
  label: string | null,
  en: string,
  bn: string,
  actorPersonaId = DELIVERY_OPS,
): MockDeliveryAssignmentEvent {
  return { id, action, assigneeKind: kind, assigneeLabel: label, atLabel: l(en, bn), actorPersonaId };
}

export const opsFixtureAssignments: MockAdminDeliveryAssignment[] = [
  {
    id: "asn-1001-a", shipmentId: "shp-1001-a", method: "careu_managed", assigneeKind: null, assigneeLabel: null,
    scheduledAtLabel: l("Not scheduled", "নির্ধারিত নেই"), status: "unassigned",
    updatedAtLabel: l("28 Nov, 12:10", "২৮ নভে, ১২:১০"), history: [],
  },
  {
    id: "asn-1002-a", shipmentId: "shp-1002-a", method: "careu_managed", assigneeKind: "courier", assigneeLabel: "CareU courier 04",
    scheduledAtLabel: l("28 Nov, 14:00", "২৮ নভে, ১৪:০০"), status: "assigned",
    updatedAtLabel: l("28 Nov, 14:40", "২৮ নভে, ১৪:৪০"),
    history: [assignmentEvent("ae-1002-1", "assigned", "courier", "CareU courier 04", "28 Nov, 13:00", "২৮ নভে, ১৩:০০")],
  },
  {
    id: "asn-1003-a", shipmentId: "shp-1003-a", method: "careu_managed", assigneeKind: "careu_staff", assigneeLabel: "CareU delivery staff 02",
    scheduledAtLabel: l("28 Nov, 11:00", "২৮ নভে, ১১:০০"), status: "proof_recorded",
    updatedAtLabel: l("28 Nov, 13:05", "২৮ নভে, ১৩:০৫"),
    history: [
      assignmentEvent("ae-1003-1", "assigned", "careu_staff", "CareU delivery staff 02", "28 Nov, 10:00", "২৮ নভে, ১০:০০"),
      assignmentEvent("ae-1003-2", "proof_recorded", "careu_staff", "CareU delivery staff 02", "28 Nov, 13:05", "২৮ নভে, ১৩:০৫"),
    ],
  },
  {
    id: "asn-1004-a", shipmentId: "shp-1004-a", method: "careu_managed", assigneeKind: null, assigneeLabel: null,
    scheduledAtLabel: l("Not scheduled", "নির্ধারিত নেই"), status: "unassigned",
    updatedAtLabel: l("27 Nov, 16:45", "২৭ নভে, ১৬:৪৫"), history: [],
  },
  {
    id: "asn-1006-a", shipmentId: "shp-1006-a", method: "careu_managed", assigneeKind: "courier", assigneeLabel: "CareU courier 09",
    scheduledAtLabel: l("27 Nov, 19:00", "২৭ নভে, ১৯:০০"), status: "proof_recorded",
    updatedAtLabel: l("27 Nov, 22:40", "২৭ নভে, ২২:৪০"),
    history: [assignmentEvent("ae-1006-1", "proof_recorded", "courier", "CareU courier 09", "27 Nov, 22:40", "২৭ নভে, ২২:৪০")],
  },
  {
    id: "asn-1007-a", shipmentId: "shp-1007-a", method: "careu_managed", assigneeKind: "courier", assigneeLabel: "CareU courier 07",
    scheduledAtLabel: l("28 Nov, 08:00", "২৮ নভে, ০৮:০০"), status: "assigned",
    updatedAtLabel: l("28 Nov, 08:05", "২৮ নভে, ০৮:০৫"),
    history: [
      assignmentEvent("ae-1007-1", "assigned", "courier", "CareU courier 07", "27 Nov, 17:00", "২৭ নভে, ১৭:০০"),
      assignmentEvent("ae-1007-2", "reassigned", "courier", "CareU courier 07", "28 Nov, 08:05", "২৮ নভে, ০৮:০৫"),
    ],
  },
  {
    id: "asn-1008-a", shipmentId: "shp-1008-a", method: "careu_managed", assigneeKind: "careu_staff", assigneeLabel: "CareU delivery staff 05",
    scheduledAtLabel: l("27 Nov, 15:00", "২৭ নভে, ১৫:০০"), status: "assigned",
    updatedAtLabel: l("27 Nov, 16:50", "২৭ নভে, ১৬:৫০"),
    history: [assignmentEvent("ae-1008-1", "assigned", "careu_staff", "CareU delivery staff 05", "27 Nov, 14:00", "২৭ নভে, ১৪:০০")],
  },
  {
    id: "asn-1009-a", shipmentId: "shp-1009-a", method: "careu_managed", assigneeKind: null, assigneeLabel: null,
    scheduledAtLabel: l("Not scheduled", "নির্ধারিত নেই"), status: "unassigned",
    updatedAtLabel: l("26 Nov, 10:20", "২৬ নভে, ১০:২০"), history: [],
  },
];

export const opsFixtureProofs: MockAdminProofRecord[] = [
  {
    id: "proof-1003", shipmentId: "shp-1003-a", assignmentId: "asn-1003-a", confirmation: true,
    recipientLabel: "Mock recipient 03", photoLabel: "operations.proof.photoPlaceholder", signatureLabel: "operations.proof.signaturePlaceholder",
    identityLabel: l("CareU delivery staff 02", "কেয়ারইউ ডেলিভারি স্টাফ ০২"),
    recordedAtLabel: l("28 Nov, 13:05", "২৮ নভে, ১৩:০৫"), actorPersonaId: DELIVERY_OPS,
  },
  {
    id: "proof-1006", shipmentId: "shp-1006-a", assignmentId: "asn-1006-a", confirmation: true,
    recipientLabel: "Mock recipient 06", photoLabel: "operations.proof.photoPlaceholder", signatureLabel: "operations.proof.signaturePlaceholder",
    identityLabel: l("CareU courier 09", "কেয়ারইউ কুরিয়ার ০৯"),
    recordedAtLabel: l("27 Nov, 22:40", "২৭ নভে, ২২:৪০"), actorPersonaId: DELIVERY_OPS,
  },
];

export const opsFixtureActivity: MockOpsActivityEvent[] = [
  {
    id: "oevt-1", subjectKind: "payment", subjectId: "pay-1001", action: "reconcile_payment",
    actorPersonaId: FINANCE, reasonCode: "payment_verification", reason: "Callback reference verified",
    createdAtLabel: l("28 Nov, 10:26", "২৮ নভে, ১০:২৬"),
  },
  {
    id: "oevt-2", subjectKind: "shipment", subjectId: "shp-1002-a", action: "advance_shipment",
    actorPersonaId: DELIVERY_OPS, reasonCode: "shipment_progress", reason: "Handed to CareU courier",
    createdAtLabel: l("28 Nov, 14:40", "২৮ নভে, ১৪:৪০"),
  },
  {
    id: "oevt-3", subjectKind: "cod_collection", subjectId: "col-1007", action: "record_cod_collection",
    actorPersonaId: DELIVERY_OPS, reasonCode: "cash_collection", reason: "CareU courier collection recorded",
    createdAtLabel: l("28 Nov, 09:10", "২৮ নভে, ০৯:১০"),
  },
  {
    id: "oevt-4", subjectKind: "delivery_assignment", subjectId: "asn-1007-a", action: "reassign_delivery",
    actorPersonaId: DELIVERY_OPS, reasonCode: "delivery_reassignment", reason: "Route coverage adjusted",
    createdAtLabel: l("28 Nov, 08:05", "২৮ নভে, ০৮:০৫"),
  },
  {
    id: "oevt-5", subjectKind: "proof", subjectId: "proof-1003", action: "record_proof",
    actorPersonaId: DELIVERY_OPS, reasonCode: "proof_recorded", reason: "Delivery confirmation captured",
    createdAtLabel: l("28 Nov, 13:05", "২৮ নভে, ১৩:০৫"),
  },
  {
    id: "oevt-6", subjectKind: "payment", subjectId: "pay-1003", action: "reconcile_payment",
    actorPersonaId: FINANCE, reasonCode: "payment_verification", reason: "COD remittance matched",
    createdAtLabel: l("28 Nov, 14:30", "২৮ নভে, ১৪:৩০"),
  },
];

export function fixtureOpsState(): OpsDataState {
  return {
    orders: opsFixtureOrders,
    shipments: opsFixtureShipments,
    payments: opsFixturePayments,
    collections: opsFixtureCollections,
    remittances: opsFixtureRemittances,
    discrepancies: opsFixtureDiscrepancies,
    assignments: opsFixtureAssignments,
    proofs: opsFixtureProofs,
    activity: opsFixtureActivity,
  };
}

export function localized(en: string, bn: string): LocalizedText {
  return l(en, bn);
}
