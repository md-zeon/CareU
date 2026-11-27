/** Typed read contract for the support prototype. No HTTP, Prisma, or writes. */

import type { Locale } from "@/lib/i18n/routing";
import type { LocalizedText } from "../types";
import { l } from "../types";
import { mockAccountShipments } from "../account/fixtures";
import { mockOrders, mockShipments } from "../orders";
import { mockShops } from "../shops";
import {
  CASE_LIST_CAP,
  SEARCH_RESULT_CAP,
  type ArticleDetail,
  type HelpArticle,
  type HelpCategory,
  type PolicyPage,
  type SupportCaseDetail,
  type SupportCaseView,
  type SupportOrderContext,
  type SupportResult,
  type SupportScenario,
} from "./types";
import {
  hasSupportContextArgs,
  matchesHelpArticle,
  supportError,
  supportFailure,
  supportNotFound,
  supportSuccess,
} from "./logic";
import {
  mockHelpArticles,
  mockHelpCategories,
  mockPolicyPages,
  mockSupportCaseEvents,
} from "./fixtures";

function defaultScenario(): SupportScenario {
  return {
    id: "default",
    helpVariant: "default",
    articleVariant: "default",
    policyVariant: "default",
    intakeVariant: "default",
    caseVariant: "default",
  };
}

function storageFailure<T>(messageKey = "storageErrorMessage"): SupportResult<T> {
  return supportFailure(supportError("storage_error", messageKey, true));
}

function pick(text: LocalizedText, locale: Locale): string {
  return locale === "bn" ? text.bn : text.en;
}

export function getHelpCategories(
  locale: Locale,
  scenario: SupportScenario = defaultScenario(),
): SupportResult<HelpCategory[]> {
  if (scenario.helpVariant === "error") return storageFailure();
  const counts = new Map<string, number>();
  for (const article of mockHelpArticles) {
    counts.set(article.categoryId, (counts.get(article.categoryId) ?? 0) + 1);
  }
  const categories = mockHelpCategories
    .map((category) => ({ ...category, articleCount: counts.get(category.categoryId) ?? 0 }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  void locale;
  return supportSuccess(categories);
}

export function searchArticles(
  locale: Locale,
  query: string,
  scenario: SupportScenario = defaultScenario(),
): SupportResult<HelpArticle[]> {
  if (scenario.helpVariant === "error") return storageFailure();
  if (scenario.helpVariant === "empty" || scenario.helpVariant === "loading") {
    return supportSuccess([]);
  }
  const needle = query.trim();
  if (!needle) return supportSuccess([]);
  const matches = mockHelpArticles.filter((article) => matchesHelpArticle(article, needle, locale));
  return supportSuccess(matches.slice(0, SEARCH_RESULT_CAP));
}

export function getPopularArticles(
  scenario: SupportScenario = defaultScenario(),
): SupportResult<HelpArticle[]> {
  if (scenario.helpVariant === "error") return storageFailure();
  if (scenario.helpVariant === "empty" || scenario.helpVariant === "loading") {
    return supportSuccess([]);
  }
  return supportSuccess(mockHelpArticles.filter((article) => article.popular).slice(0, SEARCH_RESULT_CAP));
}

export function getArticlesForCategory(
  categoryId: string,
  scenario: SupportScenario = defaultScenario(),
): SupportResult<HelpArticle[]> {
  if (scenario.helpVariant === "error") return storageFailure();
  if (scenario.helpVariant === "empty" || scenario.helpVariant === "loading") {
    return supportSuccess([]);
  }
  return supportSuccess(
    mockHelpArticles.filter((article) => article.categoryId === categoryId).slice(0, SEARCH_RESULT_CAP),
  );
}

export function getArticle(
  locale: Locale,
  slug: string,
  scenario: SupportScenario = defaultScenario(),
): SupportResult<ArticleDetail> {
  if (scenario.articleVariant === "error") return storageFailure();
  if (scenario.articleVariant === "not_found" || scenario.articleVariant === "loading") {
    return supportNotFound("articleNotFoundMessage");
  }
  const article = mockHelpArticles.find((item) => item.slug === slug);
  if (!article) return supportNotFound("articleNotFoundMessage");
  const category = mockHelpCategories.find((item) => item.categoryId === article.categoryId);
  if (!category) return supportNotFound("articleNotFoundMessage");
  const detail: ArticleDetail = {
    ...article,
    category,
    breadcrumb: [
      { label: l("Home", "হোম"), href: `/${locale}` },
      { label: l("Help centre", "সাহায্য কেন্দ্র"), href: `/${locale}/support` },
      { label: category.label, href: `/${locale}/support?category=${encodeURIComponent(category.categoryId)}` },
    ],
  };
  return supportSuccess(detail);
}

export function getPolicyPage(
  slug: string,
  scenario: SupportScenario = defaultScenario(),
): SupportResult<PolicyPage> {
  if (scenario.policyVariant === "error") return storageFailure();
  if (scenario.policyVariant === "not_found" || scenario.policyVariant === "loading") {
    return supportNotFound("policyNotFoundMessage");
  }
  const page = mockPolicyPages.find((item) => item.slug === slug || item.kind === slug);
  if (!page) return supportNotFound("policyNotFoundMessage");
  return supportSuccess(page);
}

/** Orders and shipments come from the shared fixtures; ownership is checked here. */
export function resolveSupportContext(
  customerId: string,
  orderRef?: string,
  shipmentId?: string,
  scenario: SupportScenario = defaultScenario(),
): SupportResult<SupportOrderContext | null> {
  if (scenario.intakeVariant === "error") return storageFailure();
  if (scenario.intakeVariant === "unknown_context" || scenario.intakeVariant === "loading") {
    return supportNotFound("contextNotFoundMessage");
  }
  if (!hasSupportContextArgs(orderRef, shipmentId)) return supportSuccess(null);
  if (!orderRef) return supportNotFound("contextNotFoundMessage");

  const order = mockOrders.find(
    (item) => item.id === orderRef || item.orderNumber === orderRef,
  );

  if (!order) {
    const demoShipment = shipmentId
      ? mockAccountShipments.find(
          (item) =>
            item.shipmentId === shipmentId &&
            orderRef === "CU-DEMO-STATES" && item.orderNumber === orderRef,
        )
      : undefined;
    if (!demoShipment) return supportNotFound("contextNotFoundMessage");
    if (demoShipment.customerId !== customerId) {
      return supportFailure(supportError("forbidden", "contextNotFoundMessage"));
    }
    const context: SupportOrderContext = {
      orderId: orderRef,
      orderNumber: demoShipment.orderNumber,
      shipmentId: demoShipment.shipmentId,
      shopName: demoShipment.shopName,
      statusLabel: l("Shipment on file", "চালান রেকর্ডে আছে"),
    };
    return supportSuccess(context);
  }

  if (order.customerPersonaId !== customerId) {
    return supportFailure(supportError("forbidden", "contextNotFoundMessage"));
  }

  const shipment = shipmentId ? mockShipments.find((item) => item.id === shipmentId) : undefined;
  if (shipmentId && (!shipment || shipment.orderId !== order.id)) {
    return supportNotFound("contextNotFoundMessage");
  }

  const shop = mockShops.find((item) => item.id === (shipment?.shopId ?? "shop-caru"));
  const context: SupportOrderContext = {
    orderId: order.id,
    orderNumber: order.orderNumber,
    shipmentId: shipment?.id,
    shopName: shop?.name ?? l("CareU", "কেয়ারইউ"),
    statusLabel: l("Order on file", "অর্ডার রেকর্ডে আছে"),
  };
  return supportSuccess(context);
}

function ownsCase(customerId: string, item: SupportCaseView): boolean {
  return item.customerPersonaId === customerId;
}

export function listCases(
  customerId: string,
  storedCases: readonly SupportCaseView[],
  scenario: SupportScenario = defaultScenario(),
): SupportResult<SupportCaseView[]> {
  if (scenario.caseVariant === "error") return storageFailure();
  if (
    scenario.caseVariant === "empty" ||
    scenario.caseVariant === "loading" ||
    scenario.caseVariant === "not_found"
  ) {
    return supportSuccess([]);
  }
  const owned = storedCases
    .filter((item) => ownsCase(customerId, item))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, CASE_LIST_CAP);
  return supportSuccess(owned);
}

export function getCase(
  customerId: string,
  caseId: string,
  storedCases: readonly SupportCaseView[],
  scenario: SupportScenario = defaultScenario(),
): SupportResult<SupportCaseDetail> {
  if (scenario.caseVariant === "error") return storageFailure();
  if (scenario.caseVariant === "not_found" || scenario.caseVariant === "loading") {
    return supportNotFound("caseNotFoundMessage");
  }
  const target = storedCases.find((item) => item.caseId === caseId);
  if (!target) return supportNotFound("caseNotFoundMessage");
  if (!ownsCase(customerId, target)) {
    return supportFailure(supportError("forbidden", "caseNotFoundMessage"));
  }
  const fixtureEvents = mockSupportCaseEvents.filter((event) => event.caseId === caseId);
  const events = fixtureEvents.length > 0
    ? fixtureEvents
    : [
        {
          eventId: `${caseId}-event-1`,
          caseId,
          status: "open" as const,
          at: target.createdAt,
          note: l("Case received", "কেস পাওয়া গেছে"),
        },
      ];
  return supportSuccess({ ...target, events: events.map((event) => ({ ...event })) });
}

/** Used by the UI where a localized fixture value is needed outside a component. */
export function localizedValue(text: LocalizedText, locale: Locale): string {
  return pick(text, locale);
}
