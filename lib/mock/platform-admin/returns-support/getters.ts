/** Pure getters for the browser only returns support prototype. */

import type { Locale } from "../../../i18n/routing.ts";
import {
  DEFAULT_SCENARIO,
  l,
  withScenario,
  type LocalizedText,
  type MockScenario,
  type ScenarioResult,
} from "../../../mock/types.ts";
import { accountOrderItems, mockAccountOrders, mockAccountShipments } from "../../account/fixtures.ts";
import {
  DISPUTE_STATUSES,
  ELIGIBILITY_STATUSES,
  PAYOUT_BATCH_STATUSES,
  REFUND_STATUSES,
  RETURN_STATUSES,
  RETURNS_SUPPORT_AREAS,
  RETURNS_SUPPORT_FILTERS,
  RETURNS_SUPPORT_SCENARIOS,
  RETURNS_SUPPORT_SORTS,
  SUPPORT_CASE_STATUSES,
  type DisputeReview,
  type EligibilityEntry,
  type EligibilityStatus,
  type PayoutBatchReview,
  type PayoutBatchStatus,
  type RefundReview,
  type ReturnRequest,
  type ReturnsSupportAreaId,
  type ReturnsSupportAttentionItem,
  type ReturnsSupportDataState,
  type ReturnsSupportFilter,
  type ReturnsSupportHubSummary,
  type ReturnsSupportListPage,
  type ReturnsSupportScenario,
  type ReturnsSupportSort,
  type SellerBalanceView,
  type SupportCaseReview,
} from "./types.ts";
import { getSharedRefunds, getSharedReturns } from "./shared.ts";

export const RETURNS_SUPPORT_PAGE_SIZE = 6;

type QueryValue = string | number | string[] | undefined | null;

export type ReturnsSupportRow =
  | ReturnRequest
  | RefundReview
  | DisputeReview
  | SupportCaseReview
  | SellerBalanceView
  | PayoutBatchReview;

export type ReturnsSupportDetail = ReturnsSupportRow;

function firstValue(value: QueryValue): string | undefined {
  if (typeof value === "number") return String(value);
  return Array.isArray(value) ? value[0] : value ?? undefined;
}

function sequenceFromId(id: string): number {
  const match = id.match(/(\d+)$/);
  return match ? Number(match[1]) : 0;
}

export function parseReturnsSupportScenario(value: QueryValue): ReturnsSupportScenario {
  const raw = firstValue(value);
  return raw && (RETURNS_SUPPORT_SCENARIOS as readonly string[]).includes(raw)
    ? (raw as ReturnsSupportScenario)
    : DEFAULT_SCENARIO;
}

export function parseReturnsSupportPage(value: QueryValue): number {
  const parsed = Number(firstValue(value));
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
}

export function parseReturnsSupportSort(value: QueryValue): ReturnsSupportSort {
  const raw = firstValue(value);
  return raw && (RETURNS_SUPPORT_SORTS as readonly string[]).includes(raw)
    ? (raw as ReturnsSupportSort)
    : "newest";
}

export function parseReturnsSupportFilter(value: QueryValue): ReturnsSupportFilter {
  const raw = firstValue(value);
  return raw && (RETURNS_SUPPORT_FILTERS as readonly string[]).includes(raw)
    ? (raw as ReturnsSupportFilter)
    : "all";
}

export function parseReturnsSupportStatus(value: QueryValue, allowed: readonly string[]): string {
  const raw = firstValue(value);
  return raw && allowed.includes(raw) ? raw : "all";
}

export function returnsSupportText(value: LocalizedText, locale: Locale): string {
  return locale === "bn" ? value.bn : value.en;
}

function asMockScenario(scenario: ReturnsSupportScenario): MockScenario {
  return scenario === "empty" || scenario === "loading" || scenario === "error" || scenario === "success"
    ? scenario
    : "default";
}

type PageOptions = {
  locale: Locale;
  scenario?: ReturnsSupportScenario;
  status?: string;
  filter?: ReturnsSupportFilter;
  sort?: ReturnsSupportSort;
  page?: QueryValue;
  statuses: readonly string[];
  getStatus: (row: ReturnsSupportRow) => string;
  getReference: (row: ReturnsSupportRow) => string;
  matchesFilter?: (row: ReturnsSupportRow, filter: ReturnsSupportFilter) => boolean;
};

export function buildReturnsSupportListPage(
  rows: readonly ReturnsSupportRow[],
  options: PageOptions,
): ReturnsSupportListPage<ReturnsSupportRow> {
  const status = options.status ?? "all";
  const filter = options.filter ?? "all";
  const sort = options.sort ?? "newest";
  const supportsStatus = status !== "all" && options.statuses.includes(status);

  const filtered = rows.filter((row) => {
    if (supportsStatus && options.getStatus(row) !== status) return false;
    if (filter === "all" || !options.matchesFilter) return true;
    return options.matchesFilter(row, filter);
  });

  const sorted = [...filtered].sort((left, right) => {
    if (sort === "reference") {
      return options
        .getReference(left)
        .localeCompare(options.getReference(right), options.locale === "bn" ? "bn" : "en");
    }
    if (sort === "status") return options.getStatus(left).localeCompare(options.getStatus(right));
    return sequenceFromId(options.getReference(left)) - sequenceFromId(options.getReference(right));
  });
  if (sort === "newest") sorted.reverse();

  const totalRows = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / RETURNS_SUPPORT_PAGE_SIZE));
  const page = Math.min(parseReturnsSupportPage(options.page), totalPages);
  return {
    rows: sorted.slice((page - 1) * RETURNS_SUPPORT_PAGE_SIZE, page * RETURNS_SUPPORT_PAGE_SIZE),
    page,
    pageSize: RETURNS_SUPPORT_PAGE_SIZE,
    totalPages,
    totalRows,
    sort,
    status,
    filter,
  };
}

function scenarioPage<T>(
  page: T,
  scenario: ReturnsSupportScenario,
  emptyPage: T,
): ScenarioResult<T> {
  return withScenario(page, {
    scenario: asMockScenario(scenario),
    emptyData: emptyPage,
    errorMessage: l(
      "This review list could not be loaded in the prototype.",
      "এই পর্যালোচনা তালিকা প্রোটোটাইপে লোড করা যায়নি।",
    ),
  });
}

function isFirstParty(row: ReturnsSupportRow): boolean {
  return (
    ("isFirstParty" in row && row.isFirstParty === true) ||
    ("shopId" in row && row.shopId === "shop-caru")
  );
}

function shopIdOf(row: ReturnsSupportRow): string | undefined {
  return "shopId" in row ? row.shopId : undefined;
}

function rowMatchesFilter(row: ReturnsSupportRow, filter: ReturnsSupportFilter, state: ReturnsSupportDataState): boolean {
  if (filter === "careu_first_party") return isFirstParty(row);
  if (filter === "third_party") return !isFirstParty(row);
  if (filter === "cod") {
    return "orderNumber" in row && mockAccountOrders.some(
      (order) => order.orderNumber === row.orderNumber && order.paymentMethod === "cod",
    );
  }
  if (filter === "online") {
    return "orderNumber" in row && mockAccountOrders.some(
      (order) => order.orderNumber === row.orderNumber && order.paymentMethod === "online",
    );
  }
  if (filter === "blocked") {
    return rowMatchesBlocked(row, state);
  }
  if (filter === "unresolved") {
    return rowMatchesUnresolved(row);
  }
  if (filter === "needs_attention") {
    return rowMatchesAttention(row, state);
  }
  return true;
}

function rowMatchesBlocked(row: ReturnsSupportRow, state: ReturnsSupportDataState): boolean {
  if (isUnresolvedDispute(state, shopIdOf(row), itemIdOf(row))) return true;
  const status = "status" in row ? String(row.status) : "";
  return status === "BLOCKED";
}

function rowMatchesUnresolved(row: ReturnsSupportRow): boolean {
  if ("status" in row) {
    return row.status === "REQUESTED" || row.status === "OPEN" || row.status === "UNDER_REVIEW" || row.status === "PENDING_APPROVAL";
  }
  return false;
}

function rowMatchesAttention(row: ReturnsSupportRow, state: ReturnsSupportDataState): boolean {
  if (rowMatchesUnresolved(row) || rowMatchesBlocked(row, state)) return true;
  return "status" in row && (row.status === "FAILED" || row.status === "PARTIAL");
}

function itemIdOf(row: ReturnsSupportRow): string | undefined {
  if ("itemId" in row) return row.itemId;
  if ("itemIds" in row) return row.itemIds[0];
  return undefined;
}

function isUnresolvedDispute(
  state: ReturnsSupportDataState,
  shopId: string | undefined,
  itemId: string | undefined,
): boolean {
  if (!shopId || !itemId) return false;
  return state.disputes.some(
    (dispute) =>
      dispute.shopId === shopId &&
      dispute.itemId === itemId &&
      (dispute.status === "OPEN" || dispute.status === "UNDER_REVIEW"),
  );
}

function relatedRefundIsOpen(state: ReturnsSupportDataState, refundId: string | undefined): boolean {
  if (!refundId) return false;
  const refund = state.refunds.find((item) => item.id === refundId);
  if (!refund) return false;
  return !(["COMPLETED", "FAILED", "REJECTED"] as string[]).includes(refund.status);
}

export function deriveEligibilityStatus(
  entry: EligibilityEntry,
  state: ReturnsSupportDataState,
): { status: EligibilityStatus; reasonLabel: LocalizedText } {
  const order = mockAccountOrders.find((item) => item.orderNumber === entry.orderNumber);
  if (order?.overallStatus === "cancelled") {
    return { status: "VOID", reasonLabel: l("Order is cancelled.", "অর্ডার বাতিল।") };
  }

  const payoutItem = state.batches
    .flatMap((batch) => batch.items)
    .find((item) => item.id === entry.payoutItemId);
  if (payoutItem?.status === "PAID") {
    return { status: "SETTLED", reasonLabel: l("Payout item is paid.", "পেমেন্ট আইটেম পরিশোধিত।") };
  }

  if (isUnresolvedDispute(state, entry.shopId, entry.itemId)) {
    return {
      status: "BLOCKED",
      reasonLabel: l("Unresolved dispute blocks only this shop and item.", "অমীমাংসিত বিরোধ শুধু এই দোকান ও পণ্যকে ব্লক করে।"),
    };
  }

  if (relatedRefundIsOpen(state, entry.refundId)) {
    return {
      status: "BLOCKED",
      reasonLabel: l("Related refund is not terminal.", "সংশ্লিষ্ট রিফান্ড চূড়ান্ত নয়।"),
    };
  }

  if (entry.status === "VOID" || entry.status === "SETTLED" || entry.status === "BLOCKED" || entry.status === "ELIGIBLE") {
    return { status: entry.status, reasonLabel: entry.reasonLabel };
  }

  if (entry.deliveryStatus !== "delivered") {
    return {
      status: "PENDING",
      reasonLabel: l("Awaiting delivery and the pending return window marker.", "ডেলিভারি ও অপেক্ষমাণ রিটার্ন সময়সীমা চিহ্নের অপেক্ষায়।"),
    };
  }

  return { status: "PENDING", reasonLabel: entry.reasonLabel };
}

export function deriveBalanceViews(state: ReturnsSupportDataState): SellerBalanceView[] {
  return state.balances.map((balance) => ({
    ...balance,
    eligibilityEntries: balance.eligibilityEntries.map((entry) => {
      const derived = deriveEligibilityStatus(entry, state);
      return { ...entry, status: derived.status, reasonLabel: derived.reasonLabel };
    }),
  }));
}

export function deriveBatchStatus(batch: PayoutBatchReview): PayoutBatchStatus {
  const statuses = batch.items.map((item) => item.status);
  if (statuses.length > 0) {
    if (statuses.every((status) => status === "PAID")) return "COMPLETED";
    if (statuses.every((status) => status === "FAILED")) return "FAILED";
    if (statuses.includes("PAID") && statuses.includes("FAILED")) return "PARTIAL";
    if (statuses.includes("PROCESSING")) return "PROCESSING";
  }
  if (["DRAFT", "PENDING_APPROVAL", "APPROVED", "PROCESSING", "COMPLETED", "PARTIAL", "FAILED"].includes(batch.status)) {
    return batch.status;
  }
  return "DRAFT";
}

export function deriveBatchViews(state: ReturnsSupportDataState): PayoutBatchReview[] {
  return state.batches.map((batch) => ({ ...batch, status: deriveBatchStatus(batch) }));
}

function combinedReturns(state: ReturnsSupportDataState): ReturnRequest[] {
  const shared = getSharedReturns();
  const byId = new Map<string, ReturnRequest>();
  for (const record of [...shared, ...state.returns]) byId.set(record.id, record);
  return [...byId.values()];
}

function combinedRefunds(state: ReturnsSupportDataState): RefundReview[] {
  const shared = getSharedRefunds();
  const byId = new Map<string, RefundReview>();
  for (const record of [...shared, ...state.refunds]) byId.set(record.id, record);
  return [...byId.values()];
}

function rowsForArea(state: ReturnsSupportDataState, area: ReturnsSupportAreaId): ReturnsSupportRow[] {
  switch (area) {
    case "returns":
      return combinedReturns(state);
    case "refunds":
      return combinedRefunds(state);
    case "disputes":
      return state.disputes;
    case "support":
      return state.cases;
    case "balances":
      return deriveBalanceViews(state).filter((balance) => !balance.isFirstParty);
    case "payouts":
      return deriveBatchViews(state);
  }
}

function statusesForArea(area: ReturnsSupportAreaId): readonly string[] {
  switch (area) {
    case "returns":
      return RETURN_STATUSES;
    case "refunds":
      return REFUND_STATUSES;
    case "disputes":
      return DISPUTE_STATUSES;
    case "support":
      return SUPPORT_CASE_STATUSES;
    case "balances":
      return ELIGIBILITY_STATUSES;
    case "payouts":
      return PAYOUT_BATCH_STATUSES;
  }
}

function statusForArea(area: ReturnsSupportAreaId, row: ReturnsSupportRow): string {
  if (area === "balances") {
    const balance = row as SellerBalanceView;
    return balance.eligibilityEntries.some((entry) => entry.status === "BLOCKED") ? "BLOCKED" : "ELIGIBLE";
  }
  return "status" in row ? row.status : "all";
}

function referenceForArea(area: ReturnsSupportAreaId, row: ReturnsSupportRow): string {
  if (area === "balances") return (row as SellerBalanceView).shopId;
  if ("id" in row) return row.id;
  return "unknown";
}

export function getAreaQueue(
  area: ReturnsSupportAreaId,
  state: ReturnsSupportDataState,
  options: Omit<PageOptions, "statuses" | "getStatus" | "getReference">,
): ScenarioResult<ReturnsSupportListPage<ReturnsSupportRow>> {
  const rows = rowsForArea(state, area);
  const page = buildReturnsSupportListPage(rows, {
    ...options,
    statuses: statusesForArea(area),
    getStatus: (row) => statusForArea(area, row),
    getReference: (row) => referenceForArea(area, row),
    matchesFilter: (row, filter) => rowMatchesFilter(row, filter, state),
  });
  return scenarioPage(
    page,
    options.scenario ?? "default",
    { ...page, rows: [], totalRows: 0, totalPages: 1, page: 1 },
  );
}

export function getAreaDetail(
  area: ReturnsSupportAreaId,
  id: string,
  state: ReturnsSupportDataState,
): ReturnsSupportDetail | null {
  if (!RETURNS_SUPPORT_AREAS.includes(area)) return null;
  if (area === "returns") return combinedReturns(state).find((item) => item.id === id) ?? null;
  if (area === "refunds") return combinedRefunds(state).find((item) => item.id === id) ?? null;
  if (area === "disputes") return state.disputes.find((item) => item.id === id) ?? null;
  if (area === "support") return state.cases.find((item) => item.id === id) ?? null;
  if (area === "balances") return deriveBalanceViews(state).find((item) => item.shopId === id) ?? null;
  return deriveBatchViews(state).find((item) => item.id === id) ?? null;
}

export function getReturnById(id: string, state: ReturnsSupportDataState): ReturnRequest | null {
  return combinedReturns(state).find((item) => item.id === id) ?? null;
}

export function getRefundForReturn(returnId: string, state: ReturnsSupportDataState): RefundReview | null {
  return combinedRefunds(state).find((item) => item.returnRequestId === returnId) ?? null;
}

export function buildReturnsSupportStatusTabs<T>(
  rows: readonly T[],
  statuses: readonly string[],
  getStatus: (row: T) => string,
): { status: string; count: number }[] {
  return [
    { status: "all", count: rows.length },
    ...statuses.map((status) => ({ status, count: rows.filter((row) => getStatus(row) === status).length })),
  ];
}

export function getAreaStatusTabs(
  area: ReturnsSupportAreaId,
  state: ReturnsSupportDataState,
): { status: string; count: number }[] {
  const rows = rowsForArea(state, area);
  return buildReturnsSupportStatusTabs(rows, statusesForArea(area), (row) => statusForArea(area, row));
}

export function getReturnsSupportHubSummary(state: ReturnsSupportDataState): ReturnsSupportHubSummary {
  const returns = combinedReturns(state);
  const refunds = combinedRefunds(state);
  const balances = deriveBalanceViews(state);
  return {
    requests: returns.length,
    openReturns: returns.filter((item) => item.status === "REQUESTED" || item.status === "UNDER_REVIEW").length,
    pendingRefunds: refunds.filter(
      (item) => item.status !== "COMPLETED" && item.status !== "FAILED" && item.status !== "REJECTED",
    ).length,
    openDisputes: state.disputes.filter(
      (item) => item.status === "OPEN" || item.status === "UNDER_REVIEW",
    ).length,
    openCases: state.cases.filter((item) => item.status !== "RESOLVED" && item.status !== "CLOSED").length,
    blockedBalances: balances.reduce(
      (total, balance) => total + balance.eligibilityEntries.filter((entry) => entry.status === "BLOCKED").length,
      0,
    ),
    approvalBatches: deriveBatchViews(state).filter((item) => item.status === "PENDING_APPROVAL").length,
  };
}

export function getRecentReturnsSupportActivity(
  activity: readonly ReturnsSupportDataState["activity"][number][],
  limit = 6,
): ReturnsSupportDataState["activity"] {
  return [...activity].reverse().slice(0, limit);
}

export function getReturnsSupportAttentionItems(state: ReturnsSupportDataState): ReturnsSupportAttentionItem[] {
  const items: ReturnsSupportAttentionItem[] = [];

  for (const record of combinedReturns(state)) {
    if (record.status === "REQUESTED") {
      items.push({
        id: record.id,
        area: "returns",
        reference: record.id,
        label: l("Return request needs review", "রিটার্ন অনুরোধ পর্যালোচনা প্রয়োজন"),
      });
    }
  }
  for (const record of combinedRefunds(state)) {
    if (record.status === "REQUESTED" || record.status === "UNDER_REVIEW") {
      items.push({
        id: record.id,
        area: "refunds",
        reference: record.id,
        label: l("Refund needs review", "রিফান্ড পর্যালোচনা প্রয়োজন"),
      });
    }
  }
  for (const record of state.disputes) {
    if (record.status === "OPEN" || record.status === "UNDER_REVIEW") {
      items.push({
        id: record.id,
        area: "disputes",
        reference: record.id,
        label: l("Dispute needs a decision", "বিরোধে সিদ্ধান্ত প্রয়োজন"),
      });
    }
  }
  for (const record of state.cases) {
    if (record.status === "OPEN" || record.status === "WAITING_CUSTOMER") {
      items.push({
        id: record.id,
        area: "support",
        reference: record.id,
        label: l("Support case needs attention", "সহায়তা কেসে মনোযোগ প্রয়োজন"),
      });
    }
  }
  for (const batch of deriveBatchViews(state)) {
    if (batch.status === "PENDING_APPROVAL" || batch.status === "PARTIAL" || batch.status === "FAILED") {
      items.push({
        id: batch.id,
        area: "payouts",
        reference: batch.id,
        label: l("Payout batch needs attention", "পেমেন্ট ব্যাচে মনোযোগ প্রয়োজন"),
      });
    }
  }

  return items.slice(0, 8);
}

export type OwnedReturnContext = {
  orderNumber: string;
  itemId: string;
  shipmentId: string;
  shopId: string;
  itemTitle: LocalizedText;
  snapshotAmountPoisha: string;
  customerPersonaId: string;
};

export function getCustomerOwnedItem(
  personaId: string,
  orderNumber: string,
  itemId: string,
): OwnedReturnContext | null {
  const order = mockAccountOrders.find(
    (item) => item.orderNumber === orderNumber && item.customerPersonaId === personaId,
  );
  if (!order) return null;
  const item = accountOrderItems.find(
    (candidate) => candidate.id === itemId && candidate.orderId === order.id,
  );
  if (!item) return null;
  const shipment = mockAccountShipments.find((candidate) => candidate.shipmentId === item.shipmentId);
  if (!shipment) return null;
  return {
    orderNumber,
    itemId,
    shipmentId: shipment.shipmentId,
    shopId: shipment.shopId,
    itemTitle: item.titleSnapshot,
    snapshotAmountPoisha: (BigInt(item.lineTotalBdt) * 100n).toString(),
    customerPersonaId: personaId,
  };
}

export function getCustomerOwnedItems(personaId: string, orderNumber: string): OwnedReturnContext[] {
  const order = mockAccountOrders.find(
    (item) => item.orderNumber === orderNumber && item.customerPersonaId === personaId,
  );
  if (!order) return [];
  return accountOrderItems
    .filter((item) => item.orderId === order.id)
    .flatMap((item) => {
      const context = getCustomerOwnedItem(personaId, orderNumber, item.id);
      return context ? [context] : [];
    });
}
