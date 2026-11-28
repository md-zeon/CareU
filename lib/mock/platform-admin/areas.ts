import { l } from "@/lib/mock/types";
import type { AdminArea, AdminPersonaScope, AdminPlatformRole } from "./types";

export const ADMIN_AREA_SLUGS = {
  overview: "overview",
  sellers: "sellers",
  catalog: "catalog",
  orders: "orders",
  returnsSupport: "returns-support",
  content: "content",
} as const;

const allRoles: AdminPlatformRole[] = [
  "platform_admin",
  "catalogue_pricing",
  "inventory_procurement",
  "delivery_operations",
  "customer_support",
  "finance_settlements",
];

const adminOnly: AdminPlatformRole[] = ["platform_admin"];
const catalogRoles: AdminPlatformRole[] = ["platform_admin", "catalogue_pricing", "inventory_procurement"];
const operationsRoles: AdminPlatformRole[] = [
  "platform_admin",
  "delivery_operations",
  "finance_settlements",
  "customer_support",
];
const supportRoles: AdminPlatformRole[] = ["platform_admin", "customer_support", "finance_settlements"];

export const adminAreas: AdminArea[] = [
  {
    id: "area-overview",
    slug: ADMIN_AREA_SLUGS.overview,
    label: l("Overview", "ওভারভিউ"),
    description: l("Platform wide metrics, charts, alerts, and recent activity.", "প্ল্যাটফর্মজুড়ে মেট্রিক, চার্ট, সতর্কতা এবং সাম্প্রতিক কার্যকলাপ।"),
    iconKey: "layout",
    href: "/admin",
    group: "overview",
    sortOrder: 0,
    status: "available",
    allowedPersonaRoles: allRoles,
  },
  {
    id: "area-sellers",
    slug: ADMIN_AREA_SLUGS.sellers,
    label: l("Sellers and listings", "বিক্রেতা ও লিস্টিং"),
    description: l("Seller applications, shops, listing moderation, and trust actions.", "বিক্রেতা আবেদন, দোকান, লিস্টিং পর্যালোচনা এবং বিশ্বাস ব্যবস্থাপনা।"),
    iconKey: "store",
    href: "/admin/sellers",
    group: "operations",
    sortOrder: 1,
    status: "available",
    allowedPersonaRoles: ["platform_admin", "catalogue_pricing", "customer_support"],
  },
  {
    id: "area-catalog",
    slug: ADMIN_AREA_SLUGS.catalog,
    label: l("Catalog and inventory", "ক্যাটালগ ও ইনভেন্টরি"),
    description: l("Catalogue, pricing, procurement, and inventory operations for CareU and sellers.", "কেয়ারইউ ও বিক্রেতাদের জন্য ক্যাটালগ, মূল্য, ক্রয় ও ইনভেন্টরি অপারেশন।"),
    iconKey: "package",
    href: "/admin/catalog",
    group: "operations",
    sortOrder: 2,
    status: "placeholder",
    allowedPersonaRoles: catalogRoles,
  },
  {
    id: "area-orders",
    slug: ADMIN_AREA_SLUGS.orders,
    label: l("Orders and delivery", "অর্ডার ও ডেলিভারি"),
    description: l("Orders, payments, CareU owned COD, and delivery operations.", "অর্ডার, পেমেন্ট, কেয়ারইউ পরিচালিত কেওডি এবং ডেলিভারি অপারেশন।"),
    iconKey: "truck",
    href: "/admin/orders",
    group: "operations",
    sortOrder: 3,
    status: "available",
    allowedPersonaRoles: operationsRoles,
  },
  {
    id: "area-returns-support",
    slug: ADMIN_AREA_SLUGS.returnsSupport,
    label: l("Returns and support", "ফেরত ও সাপোর্ট"),
    description: l("Returns, refunds, disputes, support cases, and settlements with separate views.", "ফেরত, রিফান্ড, বিরোধ, সাপোর্ট কেস এবং আলাদা দৃশ্যে সেটেলমেন্ট।"),
    iconKey: "shield",
    href: "/admin/returns-support",
    group: "governance",
    sortOrder: 4,
    status: "placeholder",
    allowedPersonaRoles: supportRoles,
  },
  {
    id: "area-content",
    slug: ADMIN_AREA_SLUGS.content,
    label: l("Content and insights", "কনটেন্ট ও ইনসাইট"),
    description: l("Site content, theme, notifications, and platform analytics.", "সাইট কনটেন্ট, থিম, বিজ্ঞপ্তি এবং প্ল্যাটফর্ম অ্যানালিটিক্স।"),
    iconKey: "settings",
    href: "/admin/content",
    group: "governance",
    sortOrder: 5,
    status: "placeholder",
    allowedPersonaRoles: adminOnly,
  },
];

export const adminPersonaScopes: AdminPersonaScope[] = [
  {
    roleKey: "platform_admin",
    label: l("Platform admin", "প্ল্যাটফর্ম অ্যাডমিন"),
    visibleAreaIds: adminAreas.map((area) => area.id),
    restrictedAreaIds: [],
    overviewNote: l("All platform areas are visible in this prototype view.", "এই প্রোটোটাইপ ভিউতে সব প্ল্যাটফর্ম এলাকা দৃশ্যমান।"),
  },
  {
    roleKey: "catalogue_pricing",
    label: l("Catalogue and pricing", "ক্যাটালগ ও মূল্য"),
    visibleAreaIds: ["area-overview", "area-sellers", "area-catalog"],
    restrictedAreaIds: ["area-orders", "area-returns-support", "area-content"],
    overviewNote: l("Catalogue and pricing entry points are emphasised. Other areas are restricted in this view.", "ক্যাটালগ ও মূল্যের প্রবেশ পথ জোর দেওয়া হয়েছে। অন্যান্য এলাকা এই ভিউতে সীমাবদ্ধ।"),
  },
  {
    roleKey: "inventory_procurement",
    label: l("Inventory and procurement", "ইনভেন্টরি ও ক্রয়"),
    visibleAreaIds: ["area-overview", "area-catalog"],
    restrictedAreaIds: ["area-sellers", "area-orders", "area-returns-support", "area-content"],
    overviewNote: l("Inventory entry points are emphasised. Delivery and finance actions stay out of this view.", "ইনভেন্টরির প্রবেশ পথ জোর দেওয়া হয়েছে। ডেলিভারি ও ফাইন্যান্স কাজ এই ভিউতে নেই।"),
  },
  {
    roleKey: "delivery_operations",
    label: l("Delivery operations", "ডেলিভারি অপারেশন"),
    visibleAreaIds: ["area-overview", "area-orders"],
    restrictedAreaIds: ["area-sellers", "area-catalog", "area-returns-support", "area-content"],
    overviewNote: l("Orders, COD, and delivery entry points are emphasised in this view.", "অর্ডার, কেওডি এবং ডেলিভারির প্রবেশ পথ এই ভিউতে জোর দেওয়া হয়েছে।"),
  },
  {
    roleKey: "customer_support",
    label: l("Customer support", "কাস্টমার সাপোর্ট"),
    visibleAreaIds: ["area-overview", "area-sellers", "area-orders", "area-returns-support"],
    restrictedAreaIds: ["area-catalog", "area-content"],
    overviewNote: l("Support views and read only order reports are emphasised. Finance views are not part of this role.", "সাপোর্ট দৃশ্য এবং শুধু পড়ার অর্ডার রিপোর্ট জোর দেওয়া হয়েছে। ফাইন্যান্স দৃশ্য এই ভূমিকার অংশ নয়।"),
  },
  {
    roleKey: "finance_settlements",
    label: l("Finance and settlements", "ফাইন্যান্স ও সেটেলমেন্ট"),
    visibleAreaIds: ["area-overview", "area-orders", "area-returns-support"],
    restrictedAreaIds: ["area-sellers", "area-catalog", "area-content"],
    overviewNote: l("Payment and cash collection views are emphasised. Delivery actions are not part of this role.", "পেমেন্ট ও কেওডি সংগ্রহের দৃশ্য জোর দেওয়া হয়েছে। ডেলিভারি কাজ এই ভূমিকার অংশ নয়।"),
  },
];
