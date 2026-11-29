/** Pure getters for the browser only platform operations prototype. */

import type { Locale } from "../../../i18n/routing.ts";
import {
  DEFAULT_SCENARIO,
  l,
  withScenario,
  type MockScenario,
  type ScenarioResult,
} from "../../../mock/types.ts";
import {
  OPS_COD_STATUSES,
  OPS_DELIVERY_STATUSES,
  OPS_FILTERS,
  OPS_ORDER_STATUSES,
  OPS_PAYMENT_STATUSES,
  OPS_SCENARIOS,
  OPS_SORTS,
  type MockAdminCodCollection,
  type MockAdminCodDiscrepancy,
  type MockAdminCodRemittance,
  type MockAdminDeliveryAssignment,
  type MockAdminOrderView,
  type MockAdminPaymentView,
  type MockAdminProofRecord,
  type MockAdminShipmentView,
  type MockOpsActivityEvent,
  type OpsAttentionItem,
  type OpsCodRow,
  type OpsDataState,
  type OpsDeliveryRow,
  type OpsFilter,
  type OpsHubSummary,
  type OpsListPage,
  type OpsScenario,
  type OpsSort,
} from "./types.ts";

export const OPS_PAGE_SIZE = 6;

type QueryValue = string | number | string[] | undefined | null;

function firstValue(value: QueryValue): string | undefined {
  if (typeof value === "number") return String(value);
  return Array.isArray(value) ? value[0] : value ?? undefined;
}

function sequenceFromId(id: string): number {
  const match = id.match(/(\d+)$/);
  return match ? Number(match[1]) : 0;
}

function localizedLabel(value: { en: string; bn: string }, locale: Locale): string {
  return locale === "bn" ? value.bn : value.en;
}

function asScenario(value: QueryValue): OpsScenario {
  const raw = firstValue(value);
  return raw && (OPS_SCENARIOS as readonly string[]).includes(raw) ? (raw as OpsScenario) : DEFAULT_SCENARIO;
}

function asMockScenario(scenario: OpsScenario): MockScenario {
  return scenario === "empty" || scenario === "loading" || scenario === "error" || scenario === "success"
    ? scenario
    : "default";
}

export function parseOpsScenario(value: QueryValue): OpsScenario {
  return asScenario(value);
}

export function parseOpsPage(value: QueryValue): number {
  const parsed = Number(firstValue(value));
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
}

export function parseOpsSort(value: QueryValue): OpsSort {
  const raw = firstValue(value);
  return raw && (OPS_SORTS as readonly string[]).includes(raw) ? (raw as OpsSort) : "newest";
}

export function parseOpsFilter(value: QueryValue): OpsFilter {
  const raw = firstValue(value);
  return raw && (OPS_FILTERS as readonly string[]).includes(raw) ? (raw as OpsFilter) : "all";
}

export function parseOpsStatus<T extends string>(value: QueryValue, allowed: readonly T[]): "all" | T {
  const raw = firstValue(value);
  return raw && (allowed as readonly string[]).includes(raw) ? (raw as T) : "all";
}

export function parseOpsOrderStatus(value: QueryValue): "all" | (typeof OPS_ORDER_STATUSES)[number] {
  return parseOpsStatus(value, OPS_ORDER_STATUSES);
}

export function parseOpsPaymentStatus(value: QueryValue): "all" | (typeof OPS_PAYMENT_STATUSES)[number] {
  return parseOpsStatus(value, OPS_PAYMENT_STATUSES);
}

export function parseOpsCodStatus(value: QueryValue): "all" | (typeof OPS_COD_STATUSES)[number] {
  return parseOpsStatus(value, OPS_COD_STATUSES);
}

export function parseOpsDeliveryStatus(value: QueryValue): "all" | (typeof OPS_DELIVERY_STATUSES)[number] {
  return parseOpsStatus(value, OPS_DELIVERY_STATUSES);
}

type ListOptions<T> = {
  locale: Locale;
  scenario?: OpsScenario;
  status?: string;
  filter?: OpsFilter;
  sort?: OpsSort;
  page?: QueryValue;
  supportedStatuses?: readonly string[];
  getStatus: (row: T) => string;
  getReference: (row: T) => string;
  matchesFilter?: (row: T, filter: OpsFilter) => boolean;
};

/**
 * Counts, tabs and page totals are derived at read time. Never trust a page
 * value from the URL: invalid values fall back to page 1.
 */
export function buildOpsListPage<T>(rows: readonly T[], options: ListOptions<T>): OpsListPage<T> {
  const status = options.status ?? "all";
  const filter = options.filter ?? "all";
  const sort = options.sort ?? "newest";
  const supportsStatus = status !== "all" && (options.supportedStatuses ?? []).includes(status);

  const filtered = rows.filter((row) => {
    if (supportsStatus && options.getStatus(row) !== status) return false;
    if (filter === "all" || !options.matchesFilter) return true;
    return options.matchesFilter(row, filter);
  });

  const sorted = [...filtered].sort((left, right) => {
    if (sort === "reference") {
      return options.getReference(left).localeCompare(options.getReference(right), options.locale === "bn" ? "bn" : "en");
    }
    if (sort === "status") return options.getStatus(left).localeCompare(options.getStatus(right));
    return sequenceFromId(options.getReference(left)) - sequenceFromId(options.getReference(right));
  });
  if (sort === "newest") sorted.reverse();

  const totalRows = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / OPS_PAGE_SIZE));
  const page = Math.min(parseOpsPage(options.page), totalPages);
  return {
    rows: sorted.slice((page - 1) * OPS_PAGE_SIZE, page * OPS_PAGE_SIZE),
    page,
    pageSize: OPS_PAGE_SIZE,
    totalPages,
    totalRows,
    sort,
    status,
    filter,
  };
}

function scenarioPage<T>(page: OpsListPage<T>, scenario: OpsScenario): ScenarioResult<OpsListPage<T>> {
  return withScenario(page, {
    scenario: asMockScenario(scenario),
    emptyData: { ...page, rows: [], totalRows: 0, totalPages: 1, page: 1 },
    errorMessage: {
      en: "This operations list could not be loaded in the prototype.",
      bn: "এই অপারেশন তালিকা প্রোটোটাইপে লোড করা যায়নি।",
    },
  });
}

function matchesOrderFilter(order: MockAdminOrderView, filter: OpsFilter): boolean {
  if (filter === "online" || filter === "cod") return order.method === filter;
  return true;
}

export function getOrderPage(
  orders: readonly MockAdminOrderView[],
  options: ListOptions<MockAdminOrderView>,
): ScenarioResult<OpsListPage<MockAdminOrderView>> {
  return scenarioPage(
    buildOpsListPage(orders, {
      ...options,
      supportedStatuses: OPS_ORDER_STATUSES,
      getStatus: (row) => row.status,
      getReference: (row) => row.id,
      matchesFilter: matchesOrderFilter,
    }),
    options.scenario ?? "default",
  );
}

export function getPaymentPage(
  payments: readonly MockAdminPaymentView[],
  options: ListOptions<MockAdminPaymentView>,
): ScenarioResult<OpsListPage<MockAdminPaymentView>> {
  return scenarioPage(
    buildOpsListPage(payments, {
      ...options,
      supportedStatuses: OPS_PAYMENT_STATUSES,
      getStatus: (row) => row.status,
      getReference: (row) => row.id,
      matchesFilter: (row, filter) => (filter === "online" || filter === "cod" ? row.method === filter : true),
    }),
    options.scenario ?? "default",
  );
}

function matchesCodFilter(row: OpsCodRow, filter: OpsFilter): boolean {
  if (filter === "careu_first_party" || filter === "third_party") return row.shipment.sellerKind === filter;
  if (filter === "careu_managed" || filter === "seller_managed") return row.shipment.method === filter;
  if (filter === "courier_held") return row.status === "courier_held";
  if (filter === "discrepancy_open") return row.status === "discrepancy_open";
  return true;
}

export function getCodPage(
  rows: readonly OpsCodRow[],
  options: ListOptions<OpsCodRow>,
): ScenarioResult<OpsListPage<OpsCodRow>> {
  return scenarioPage(
    buildOpsListPage(rows, {
      ...options,
      supportedStatuses: OPS_COD_STATUSES,
      getStatus: (row) => row.status,
      getReference: (row) => row.shipment.id,
      matchesFilter: matchesCodFilter,
    }),
    options.scenario ?? "default",
  );
}

function matchesDeliveryFilter(row: OpsDeliveryRow, filter: OpsFilter): boolean {
  if (filter === "careu_first_party" || filter === "third_party") return row.shipment.sellerKind === filter;
  if (filter === "careu_managed" || filter === "seller_managed") return row.shipment.method === filter;
  return true;
}

export function getDeliveryPage(
  rows: readonly OpsDeliveryRow[],
  options: ListOptions<OpsDeliveryRow>,
): ScenarioResult<OpsListPage<OpsDeliveryRow>> {
  return scenarioPage(
    buildOpsListPage(rows, {
      ...options,
      supportedStatuses: OPS_DELIVERY_STATUSES,
      getStatus: (row) => row.status,
      getReference: (row) => row.shipment.id,
      matchesFilter: matchesDeliveryFilter,
    }),
    options.scenario ?? "default",
  );
}

export function buildStatusTabs<T>(
  rows: readonly T[],
  statuses: readonly string[],
  getStatus: (row: T) => string,
): { status: string; count: number }[] {
  return [
    { status: "all", count: rows.length },
    ...statuses.map((status) => ({
      status,
      count: rows.filter((row) => getStatus(row) === status).length,
    })),
  ];
}

export function getOrder(state: OpsDataState, id: string): MockAdminOrderView | null {
  return state.orders.find((order) => order.id === id) ?? null;
}

export function getPayment(state: OpsDataState, id: string): MockAdminPaymentView | null {
  return state.payments.find((payment) => payment.id === id) ?? null;
}

export function getPaymentForOrder(state: OpsDataState, orderId: string): MockAdminPaymentView | null {
  return state.payments.find((payment) => payment.orderId === orderId) ?? null;
}

export function getShipmentsForOrder(state: OpsDataState, orderId: string): MockAdminShipmentView[] {
  return state.shipments.filter((shipment) => shipment.orderId === orderId);
}

export function getShipment(state: OpsDataState, id: string): MockAdminShipmentView | null {
  return state.shipments.find((shipment) => shipment.id === id) ?? null;
}

export function getAssignmentForShipment(
  state: OpsDataState,
  shipmentId: string,
): MockAdminDeliveryAssignment | null {
  return state.assignments.find((assignment) => assignment.shipmentId === shipmentId) ?? null;
}

export function getProofForShipment(state: OpsDataState, shipmentId: string): MockAdminProofRecord | null {
  return state.proofs.find((proof) => proof.shipmentId === shipmentId) ?? null;
}

export function getCollectionForShipment(
  state: OpsDataState,
  shipmentId: string,
): MockAdminCodCollection | null {
  return state.collections.find((collection) => collection.shipmentId === shipmentId) ?? null;
}

export function getRemittanceForShipment(
  state: OpsDataState,
  shipmentId: string,
): MockAdminCodRemittance | null {
  return state.remittances.find((remittance) => remittance.shipmentId === shipmentId) ?? null;
}

export function getDiscrepancyForShipment(
  state: OpsDataState,
  shipmentId: string,
): MockAdminCodDiscrepancy | null {
  return state.discrepancies.find((discrepancy) => discrepancy.shipmentId === shipmentId) ?? null;
}

export function buildCodRows(state: OpsDataState): OpsCodRow[] {
  return state.shipments
    .filter((shipment) => shipment.paymentMethod === "cod")
    .map((shipment) => ({
      shipment,
      collection: getCollectionForShipment(state, shipment.id),
      remittance: getRemittanceForShipment(state, shipment.id),
      discrepancy: getDiscrepancyForShipment(state, shipment.id),
      status: shipment.codStatus,
    }));
}

export function buildDeliveryRows(state: OpsDataState): OpsDeliveryRow[] {
  return state.shipments.map((shipment) => {
    const assignment = getAssignmentForShipment(state, shipment.id);
    return {
      shipment,
      assignment,
      proof: getProofForShipment(state, shipment.id),
      status: assignment?.status ?? "unassigned",
    };
  });
}

export function buildOpsHubSummary(state: OpsDataState): OpsHubSummary {
  return {
    orders: state.orders.length,
    processingOrders: state.orders.filter((order) => order.status === "processing" || order.status === "pending").length,
    pendingPayments: state.payments.filter((payment) => payment.status === "pending" || payment.status === "delayed" || payment.status === "uncertain").length,
    openDiscrepancies: state.discrepancies.filter((item) => item.status === "open").length,
    unassignedCareuShipments: state.shipments.filter(
      (shipment) => shipment.method === "careu_managed" && getAssignmentForShipment(state, shipment.id)?.status === "unassigned",
    ).length,
    deliveriesInProgress: state.shipments.filter((shipment) => shipment.status === "shipped" || shipment.status === "out_for_delivery").length,
    shipments: state.shipments.length,
  };
}

export function getRecentOpsActivity(
  activity: readonly MockOpsActivityEvent[],
  limit = 6,
): MockOpsActivityEvent[] {
  // Activity is appended oldest first. Generated ids end in a fresh counter that
  // collides with the fixture suffixes, so sorting by trailing digits would bury
  // actions taken in this browser behind the seeded events.
  return [...activity].reverse().slice(0, limit);
}

export function getOpsAttentionItems(state: OpsDataState): OpsAttentionItem[] {
  const items: OpsAttentionItem[] = [];

  for (const payment of state.payments) {
    if (payment.status === "pending" || payment.status === "delayed" || payment.status === "uncertain") {
      items.push({
        id: payment.id,
        kind: "payment",
        reference: payment.reference,
        label: payment.status === "pending"
          ? l("Payment needs verification", "পেমেন্ট যাচাই প্রয়োজন")
          : l("Payment needs reconciliation", "পেমেন্ট মিলানো প্রয়োজন"),
      });
    }
  }

  for (const discrepancy of state.discrepancies) {
    if (discrepancy.status === "open") {
      items.push({
        id: discrepancy.id,
        kind: "cod",
        reference: discrepancy.id,
        label: discrepancy.reasonLabel,
      });
    }
  }

  for (const shipment of state.shipments) {
    const assignment = getAssignmentForShipment(state, shipment.id);
    if (shipment.method === "careu_managed" && (!assignment || assignment.status === "unassigned")) {
      items.push({
        id: shipment.id,
        kind: "delivery",
        reference: shipment.trackingCode ?? shipment.id,
        label: l("Delivery not assigned", "ডেলিভারি অ্যাসাইন করা হয়নি"),
      });
    }
  }

  return items.slice(0, 8);
}

export function opsText(value: { en: string; bn: string }, locale: Locale): string {
  return localizedLabel(value, locale);
}

export function sortOpsIds(ids: readonly string[]): string[] {
  return [...ids].sort((left, right) => sequenceFromId(left) - sequenceFromId(right));
}
