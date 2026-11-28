/** Browser only contracts for the platform orders operations prototype. */

import type { LocalizedText } from "../../../mock/types.ts";
import type { AdminPlatformRole } from "../types.ts";

export const OPS_AREAS = ["hub", "orders", "payments", "cod", "delivery"] as const;
export type OpsAreaId = (typeof OPS_AREAS)[number];

export const OPS_ACTIONS = [
  "advance_shipment",
  "reconcile_payment",
  "record_cod_collection",
  "record_cod_remittance",
  "resolve_cod_discrepancy",
  "assign_delivery",
  "reassign_delivery",
  "record_proof",
] as const;
export type OpsActionId = (typeof OPS_ACTIONS)[number];

export const OPS_REASON_CODES = [
  "shipment_progress",
  "payment_verification",
  "cash_collection",
  "cash_remittance",
  "cash_adjustment",
  "delivery_assignment",
  "delivery_reassignment",
  "proof_recorded",
  "other",
] as const;
export type OpsReasonCode = (typeof OPS_REASON_CODES)[number];

export const OPS_SCENARIOS = ["default", "empty", "loading", "error", "success", "stale", "validation"] as const;
export type OpsScenario = (typeof OPS_SCENARIOS)[number];

export const OPS_ORDER_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled", "returned"] as const;
export type OpsOrderStatus = (typeof OPS_ORDER_STATUSES)[number];

export const OPS_SHIPMENT_STATUSES = [
  "pending",
  "packed",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "returned",
] as const;
export type OpsShipmentStatus = (typeof OPS_SHIPMENT_STATUSES)[number];

export const OPS_PAYMENT_STATUSES = ["pending", "settled", "failed", "delayed", "uncertain", "reconciled"] as const;
export type OpsPaymentStatus = (typeof OPS_PAYMENT_STATUSES)[number];

export const OPS_COD_STATUSES = [
  "none",
  "collected",
  "courier_held",
  "remitted",
  "discrepancy_open",
  "resolved",
] as const;
export type OpsCodStatus = (typeof OPS_COD_STATUSES)[number];

export const OPS_DELIVERY_STATUSES = ["unassigned", "assigned", "proof_recorded"] as const;
export type OpsDeliveryStatus = (typeof OPS_DELIVERY_STATUSES)[number];

export const OPS_PAYMENT_METHODS = ["online", "cod"] as const;
export type OpsPaymentMethod = (typeof OPS_PAYMENT_METHODS)[number];

export const OPS_DELIVERY_METHODS = ["careu_managed", "seller_managed"] as const;
export type OpsDeliveryMethod = (typeof OPS_DELIVERY_METHODS)[number];

export const OPS_ASSIGNEE_KINDS = ["careu_staff", "courier", "seller_staff"] as const;
export type OpsAssigneeKind = (typeof OPS_ASSIGNEE_KINDS)[number];

export const OPS_REMITTANCE_METHODS = ["bank_transfer", "mobile_wallet"] as const;
export type OpsRemittanceMethod = (typeof OPS_REMITTANCE_METHODS)[number];

export const OPS_SORTS = ["newest", "reference", "status"] as const;
export type OpsSort = (typeof OPS_SORTS)[number];

export const OPS_FILTERS = [
  "all",
  "careu_first_party",
  "third_party",
  "careu_managed",
  "seller_managed",
  "online",
  "cod",
  "courier_held",
  "discrepancy_open",
] as const;
export type OpsFilter = (typeof OPS_FILTERS)[number];

/** Decimal string of integer poisha so mock records survive JSON serialisation. */
export type OpsMoney = string;

export type MockAdminOrderItemSnapshot = {
  id: string;
  shipmentId: string;
  title: LocalizedText;
  variantLabel: LocalizedText;
  quantity: number;
  unitPricePoisha: OpsMoney;
  lineTotalPoisha: OpsMoney;
};

export type MockShipmentStatusEvent = {
  id: string;
  status: OpsShipmentStatus;
  atLabel: LocalizedText;
  actorPersonaId: string;
  note?: string;
};

export type MockAdminShipmentView = {
  id: string;
  orderId: string;
  shopId: string;
  shopLabel: LocalizedText;
  sellerKind: "careu_first_party" | "third_party";
  method: OpsDeliveryMethod;
  paymentMethod: OpsPaymentMethod;
  status: OpsShipmentStatus;
  codStatus: OpsCodStatus;
  trackingCode: string | null;
  deliveryFeePoisha: OpsMoney;
  currency: "BDT";
  items: MockAdminOrderItemSnapshot[];
  statusHistory: MockShipmentStatusEvent[];
};

export type MockPaymentEvent = {
  id: string;
  status: OpsPaymentStatus;
  atLabel: LocalizedText;
  sourceLabel: LocalizedText;
  reference?: string;
  note?: string;
};

export type MockAdminPaymentView = {
  id: string;
  orderId: string;
  method: OpsPaymentMethod;
  providerLabel: LocalizedText;
  status: OpsPaymentStatus;
  reference: string;
  amountPoisha: OpsMoney;
  currency: "BDT";
  redirectObserved: boolean;
  createdAtLabel: LocalizedText;
  updatedAtLabel: LocalizedText;
  events: MockPaymentEvent[];
};

export type MockAdminCodCollection = {
  id: string;
  shipmentId: string;
  reference: string;
  amountPoisha: OpsMoney;
  holderKind: "careu_staff" | "courier";
  holderLabel: LocalizedText;
  status: "collected" | "courier_held" | "remitted";
  evidenceLabel: LocalizedText;
  actorPersonaId: string;
  createdAtLabel: LocalizedText;
};

export type MockAdminCodRemittance = {
  id: string;
  shipmentId: string;
  collectionId: string | null;
  amountPoisha: OpsMoney;
  method: OpsRemittanceMethod;
  destinationReference: string;
  status: "recorded" | "failed" | "reconciled";
  actorPersonaId: string;
  createdAtLabel: LocalizedText;
};

export type MockAdminCodDiscrepancy = {
  id: string;
  shipmentId: string;
  amountPoisha: OpsMoney;
  status: "open" | "resolved";
  reasonLabel: LocalizedText;
  evidenceLabel: LocalizedText;
  actorPersonaId: string;
  createdAtLabel: LocalizedText;
  resolutionNote?: string;
  adjustmentAmountPoisha?: OpsMoney;
  resolvedAtLabel?: LocalizedText;
  resolvedByPersonaId?: string;
};

export type MockDeliveryAssignmentEvent = {
  id: string;
  action: "assigned" | "reassigned" | "proof_recorded";
  assigneeKind: OpsAssigneeKind | null;
  assigneeLabel: string | null;
  atLabel: LocalizedText;
  actorPersonaId: string;
  reason?: string;
};

export type MockAdminDeliveryAssignment = {
  id: string;
  shipmentId: string;
  method: OpsDeliveryMethod;
  assigneeKind: OpsAssigneeKind | null;
  assigneeLabel: string | null;
  scheduledAtLabel: LocalizedText;
  status: OpsDeliveryStatus;
  updatedAtLabel: LocalizedText;
  history: MockDeliveryAssignmentEvent[];
};

export type MockAdminProofRecord = {
  id: string;
  shipmentId: string;
  assignmentId: string;
  confirmation: true;
  recipientLabel: string;
  photoLabel: string;
  signatureLabel: string;
  identityLabel: LocalizedText;
  recordedAtLabel: LocalizedText;
  actorPersonaId: string;
};

export type MockAdminOrderView = {
  id: string;
  orderNumber: string;
  placedAtLabel: LocalizedText;
  customerLabel: LocalizedText;
  method: OpsPaymentMethod;
  status: OpsOrderStatus;
  currency: "BDT";
  subtotalPoisha: OpsMoney;
  deliveryFeePoisha: OpsMoney;
  discountPoisha: OpsMoney;
  taxPoisha: OpsMoney;
  totalPoisha: OpsMoney;
  paymentId: string;
  shipmentIds: string[];
};

export type MockOpsActivityEvent = {
  id: string;
  subjectKind:
    | "order"
    | "shipment"
    | "payment"
    | "cod_collection"
    | "cod_remittance"
    | "cod_discrepancy"
    | "delivery_assignment"
    | "proof";
  subjectId: string;
  action: OpsActionId;
  actorPersonaId: string;
  reasonCode: OpsReasonCode;
  reason: string;
  createdAtLabel: LocalizedText;
};

export type OpsPersonaScope = {
  roleKey: AdminPlatformRole;
  visibleAreaIds: OpsAreaId[];
  /** Empty means read only. */
  allowedActions: OpsActionId[];
  readOnly: boolean;
};

export type OpsListPage<T> = {
  rows: T[];
  page: number;
  pageSize: number;
  totalPages: number;
  totalRows: number;
  sort: OpsSort;
  status: string;
  filter: string;
};

export type OpsHubSummary = {
  orders: number;
  processingOrders: number;
  pendingPayments: number;
  openDiscrepancies: number;
  unassignedCareuShipments: number;
  deliveriesInProgress: number;
  shipments: number;
};

export type OpsDataState = {
  orders: MockAdminOrderView[];
  shipments: MockAdminShipmentView[];
  payments: MockAdminPaymentView[];
  collections: MockAdminCodCollection[];
  remittances: MockAdminCodRemittance[];
  discrepancies: MockAdminCodDiscrepancy[];
  assignments: MockAdminDeliveryAssignment[];
  proofs: MockAdminProofRecord[];
  activity: MockOpsActivityEvent[];
};

export type OpsCodRow = {
  shipment: MockAdminShipmentView;
  collection: MockAdminCodCollection | null;
  remittance: MockAdminCodRemittance | null;
  discrepancy: MockAdminCodDiscrepancy | null;
  status: OpsCodStatus;
};

export type OpsDeliveryRow = {
  shipment: MockAdminShipmentView;
  assignment: MockAdminDeliveryAssignment | null;
  proof: MockAdminProofRecord | null;
  status: OpsDeliveryStatus;
};

export type OpsAttentionItem = {
  id: string;
  kind: "payment" | "cod" | "delivery";
  reference: string;
  label: LocalizedText;
};
