/** State and actions for the browser only platform operations prototype. */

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
  MockOpsActivityEvent,
  OpsActionId,
  OpsAssigneeKind,
  OpsDataState,
  OpsReasonCode,
  OpsRemittanceMethod,
  OpsShipmentStatus,
} from "../../mock/platform-admin/operations/index.ts";

export const OPS_STORAGE_KEY = "careu.prototype.admin-operations-v1";
export const OPS_STORAGE_VERSION = 1;

export type OpsLocale = "en" | "bn";

export type OpsStoredState = OpsDataState & {
  personaId: string | null;
};

export type OpsBaseInput = {
  locale: OpsLocale;
  stale?: boolean;
};

type ReasonInput = {
  reasonCode: OpsReasonCode;
  reason: string;
};

export type AdvanceShipmentInput = OpsBaseInput &
  ReasonInput & {
    shipmentId: string;
    nextStatus: OpsShipmentStatus;
  };

export type ReconcilePaymentInput = OpsBaseInput &
  ReasonInput & {
    paymentId: string;
    verificationReference: string;
    targetStatus: "settled" | "reconciled";
  };

export type RecordCodCollectionInput = OpsBaseInput &
  ReasonInput & {
    shipmentId: string;
    reference: string;
    amountBdt: string;
    holderKind: "careu_staff" | "courier";
    evidenceLabel: string;
  };

export type RecordCodRemittanceInput = OpsBaseInput &
  ReasonInput & {
    shipmentId: string;
    destinationReference: string;
    amountBdt: string;
    method: OpsRemittanceMethod;
  };

export type ResolveCodDiscrepancyInput = OpsBaseInput &
  ReasonInput & {
    discrepancyId: string;
    adjustmentAmountBdt: string;
    evidenceLabel: string;
  };

export type AssignDeliveryInput = OpsBaseInput &
  ReasonInput & {
    shipmentId: string;
    assigneeLabel: string;
    assigneeKind: OpsAssigneeKind;
    scheduledAtLabel: string;
  };

export type RecordProofInput = OpsBaseInput &
  ReasonInput & {
    shipmentId: string;
    recipientLabel: string;
    confirmation: boolean;
    photoLabel?: string;
    signatureLabel?: string;
  };

export type OpsErrorCode = "invalid" | "forbidden" | "not_found" | "conflict" | "stale";

export type OpsError = {
  code: OpsErrorCode;
  messageKey: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export type OpsFailure = { ok: false; error: OpsError };
export type OpsResult<T> = { ok: true; data: T } | OpsFailure;

export type OpsActions = {
  resetForPersona: (personaId: string) => void;
  advanceShipment: (input: AdvanceShipmentInput, activePersonaId: string) => OpsResult<MockAdminShipmentView>;
  reconcilePayment: (input: ReconcilePaymentInput, activePersonaId: string) => OpsResult<MockAdminPaymentView>;
  recordCodCollection: (input: RecordCodCollectionInput, activePersonaId: string) => OpsResult<MockAdminCodCollection>;
  recordCodRemittance: (input: RecordCodRemittanceInput, activePersonaId: string) => OpsResult<MockAdminCodRemittance>;
  resolveCodDiscrepancy: (
    input: ResolveCodDiscrepancyInput,
    activePersonaId: string,
  ) => OpsResult<MockAdminCodDiscrepancy>;
  assignDelivery: (input: AssignDeliveryInput, activePersonaId: string) => OpsResult<MockAdminDeliveryAssignment>;
  reassignDelivery: (input: AssignDeliveryInput, activePersonaId: string) => OpsResult<MockAdminDeliveryAssignment>;
  recordProof: (input: RecordProofInput, activePersonaId: string) => OpsResult<MockAdminProofRecord>;
  clear: () => void;
};

export type OpsStore = OpsStoredState & OpsActions;

export type OpsActionResultMap = {
  advance_shipment: MockAdminShipmentView;
  reconcile_payment: MockAdminPaymentView;
  record_cod_collection: MockAdminCodCollection;
  record_cod_remittance: MockAdminCodRemittance;
  resolve_cod_discrepancy: MockAdminCodDiscrepancy;
  assign_delivery: MockAdminDeliveryAssignment;
  reassign_delivery: MockAdminDeliveryAssignment;
  record_proof: MockAdminProofRecord;
};

export type OpsEntityType = MockOpsActivityEvent["subjectKind"];
export type OpsGuardAction = OpsActionId;
export type OpsOrder = MockAdminOrderView;
export type OpsItemSnapshot = MockAdminOrderItemSnapshot;
