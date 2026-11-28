/**
 * Browser only operations store. Actions change mock state in memory and in
 * localStorage; no Prisma query, HTTP call, server action or audit row is used.
 */

import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { z } from "zod";
import { bdtToPoisha } from "../../money/index.ts";
import { l, type LocalizedText } from "../../mock/types.ts";
import {
  fixtureOpsState,
  opsActionAllowed,
  PLATFORM_PERSONA_IDS,
  roleKeyForPlatformPersona,
} from "../../mock/platform-admin/operations/index.ts";
import type {
  MockAdminCodCollection,
  MockAdminCodDiscrepancy,
  MockAdminCodRemittance,
  MockAdminDeliveryAssignment,
  MockAdminPaymentView,
  MockAdminProofRecord,
  MockAdminShipmentView,
  MockOpsActivityEvent,
  OpsAssigneeKind,
  OpsReasonCode,
  OpsShipmentStatus,
} from "../../mock/platform-admin/operations/index.ts";
import { OPS_MESSAGE_KEYS, OPS_VALIDATION_MESSAGE_KEYS } from "./operations-message-keys.ts";
import {
  createAdvanceShipmentSchema,
  createCodCollectionSchema,
  createCodDiscrepancySchema,
  createCodRemittanceSchema,
  createDeliveryAssignmentSchema,
  createDeliveryReassignmentSchema,
  createProofSchema,
  createReconcilePaymentSchema,
  opsLocaleSchema,
  storedOpsStateSchema,
} from "./operations-schemas.ts";
import {
  OPS_STORAGE_KEY,
  OPS_STORAGE_VERSION,
  type AdvanceShipmentInput,
  type AssignDeliveryInput,
  type OpsError,
  type OpsFailure,
  type OpsResult,
  type OpsStore,
  type OpsStoredState,
  type RecordCodCollectionInput,
  type RecordCodRemittanceInput,
  type RecordProofInput,
  type ReconcilePaymentInput,
  type ResolveCodDiscrepancyInput,
} from "./operations-types.ts";

const advanceSchema = createAdvanceShipmentSchema(OPS_VALIDATION_MESSAGE_KEYS);
const reconcileSchema = createReconcilePaymentSchema(OPS_VALIDATION_MESSAGE_KEYS);
const collectionSchema = createCodCollectionSchema(OPS_VALIDATION_MESSAGE_KEYS);
const remittanceSchema = createCodRemittanceSchema(OPS_VALIDATION_MESSAGE_KEYS);
const discrepancySchema = createCodDiscrepancySchema(OPS_VALIDATION_MESSAGE_KEYS);
const assignSchema = createDeliveryAssignmentSchema(OPS_VALIDATION_MESSAGE_KEYS);
const reassignSchema = createDeliveryReassignmentSchema(OPS_VALIDATION_MESSAGE_KEYS);
const proofSchema = createProofSchema(OPS_VALIDATION_MESSAGE_KEYS);

const shipmentTransitions: Record<OpsShipmentStatus, OpsShipmentStatus[]> = {
  pending: ["packed"],
  packed: ["shipped"],
  shipped: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
  returned: [],
};

let sequence = 0;

function nextId(prefix: string): string {
  sequence += 1;
  return `${prefix}-${Date.now().toString(36)}-${sequence}`;
}

function fixtureState(): OpsStoredState {
  return { ...fixtureOpsState(), personaId: null };
}

export const initialOpsState = fixtureState();

function failure(
  code: OpsError["code"],
  messageKey: string,
  fieldErrors?: OpsError["fieldErrors"],
): OpsFailure {
  return { ok: false, error: { code, messageKey, fieldErrors } };
}

function formatTimeLabels(): LocalizedText {
  const now = new Date();
  return {
    en: new Intl.DateTimeFormat("en-BD", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(now),
    bn: new Intl.DateTimeFormat("bn-BD", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(now),
  };
}

function normalizeState(persisted: unknown): OpsStoredState {
  const parsed = storedOpsStateSchema.safeParse(persisted);
  if (!parsed.success) return fixtureState();
  const value = parsed.data;
  const personaId =
    typeof value.personaId === "string" && PLATFORM_PERSONA_IDS.includes(value.personaId)
      ? value.personaId
      : null;
  return { ...value, personaId };
}

function guardAction(
  state: OpsStoredState,
  activePersonaId: string,
  action: Parameters<typeof opsActionAllowed>[1],
): OpsFailure | null {
  const roleKey = roleKeyForPlatformPersona(activePersonaId);
  if (state.personaId !== activePersonaId || !roleKey) {
    return failure("forbidden", OPS_MESSAGE_KEYS.forbidden);
  }
  if (!opsActionAllowed(roleKey, action)) {
    return failure("forbidden", OPS_MESSAGE_KEYS.forbidden);
  }
  return null;
}

function guardLocale(input: { locale: string }): OpsFailure | null {
  if (!opsLocaleSchema.safeParse(input.locale).success) {
    return failure("invalid", OPS_MESSAGE_KEYS.invalidLocale);
  }
  return null;
}

function event(
  subjectKind: MockOpsActivityEvent["subjectKind"],
  subjectId: string,
  action: MockOpsActivityEvent["action"],
  actorPersonaId: string,
  reasonCode: OpsReasonCode,
  reason: string,
): MockOpsActivityEvent {
  return {
    id: nextId("oevt"),
    subjectKind,
    subjectId,
    action,
    actorPersonaId,
    reasonCode,
    reason,
    createdAtLabel: formatTimeLabels(),
  };
}

function localizedInput(value: string): LocalizedText {
  return l(value, value);
}

function holderLabel(kind: "careu_staff" | "courier"): LocalizedText {
  return kind === "courier"
    ? l("CareU courier (mock)", "কেয়ারইউ কুরিয়ার (মক)")
    : l("CareU delivery staff (mock)", "কেয়ারইউ ডেলিভারি স্টাফ (মক)");
}

function assigneeIdentity(kind: OpsAssigneeKind | null, label: string | null): LocalizedText {
  const value = label ?? "Unknown assignee";
  return kind === "courier" ? l(value, value) : l(value, value);
}

export function createOpsStore() {
  return createStore<OpsStore>()(
    persist<OpsStore, [], [], OpsStoredState>(
      (set, get) => ({
        ...initialOpsState,

        resetForPersona: (personaId) => {
          if (!PLATFORM_PERSONA_IDS.includes(personaId)) {
            set(fixtureState());
            return;
          }
          set({ ...fixtureState(), personaId });
        },

        advanceShipment: (input: AdvanceShipmentInput, activePersonaId: string): OpsResult<MockAdminShipmentView> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "advance_shipment") ?? guardLocale(input);
          if (blocked) return blocked;
          if (input.stale) return failure("stale", OPS_MESSAGE_KEYS.stale);
          const shipment = state.shipments.find((item) => item.id === input.shipmentId);
          if (!shipment) return failure("not_found", OPS_MESSAGE_KEYS.notFound);

          const parsed = advanceSchema.safeParse({
            nextStatus: input.nextStatus,
            reasonCode: input.reasonCode,
            reason: input.reason,
          });
          if (!parsed.success) {
            return failure("invalid", OPS_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }
          if (!shipmentTransitions[shipment.status].includes(parsed.data.nextStatus)) {
            return failure("conflict", OPS_MESSAGE_KEYS.invalidTransition);
          }

          const label = formatTimeLabels();
          const updated: MockAdminShipmentView = {
            ...shipment,
            status: parsed.data.nextStatus,
            statusHistory: [
              ...shipment.statusHistory,
              {
                id: nextId("hist"),
                status: parsed.data.nextStatus,
                atLabel: label,
                actorPersonaId: activePersonaId,
                note: parsed.data.reason,
              },
            ],
          };
          set({
            shipments: state.shipments.map((item) => (item.id === shipment.id ? updated : item)),
            activity: [
              ...state.activity,
              event("shipment", shipment.id, "advance_shipment", activePersonaId, parsed.data.reasonCode, parsed.data.reason),
            ],
          });
          return { ok: true, data: updated };
        },

        reconcilePayment: (input: ReconcilePaymentInput, activePersonaId: string): OpsResult<MockAdminPaymentView> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "reconcile_payment") ?? guardLocale(input);
          if (blocked) return blocked;
          if (input.stale) return failure("stale", OPS_MESSAGE_KEYS.stale);
          const payment = state.payments.find((item) => item.id === input.paymentId);
          if (!payment) return failure("not_found", OPS_MESSAGE_KEYS.notFound);
          if (payment.status === "failed" || payment.status === "settled" || payment.status === "reconciled") {
            return failure("conflict", OPS_MESSAGE_KEYS.terminal);
          }

          const parsed = reconcileSchema.safeParse({
            verificationReference: input.verificationReference,
            targetStatus: input.targetStatus,
            reasonCode: input.reasonCode,
            reason: input.reason,
          });
          if (!parsed.success) {
            return failure("invalid", OPS_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }
          const expected: "settled" | "reconciled" = payment.status === "pending" ? "settled" : "reconciled";
          if (parsed.data.targetStatus !== expected) {
            return failure("invalid", OPS_MESSAGE_KEYS.invalid, {
              targetStatus: [OPS_MESSAGE_KEYS.invalidTransition],
            });
          }

          const label = formatTimeLabels();
          const updated: MockAdminPaymentView = {
            ...payment,
            status: parsed.data.targetStatus,
            updatedAtLabel: label,
            events: [
              ...payment.events,
              {
                id: nextId("pev"),
                status: parsed.data.targetStatus,
                atLabel: label,
                sourceLabel: l(
                  "Verified server callback or gateway query",
                  "যাচাইকৃত সার্ভার কলব্যাক বা গেটওয়ে কোয়েরি",
                ),
                reference: parsed.data.verificationReference,
                note: parsed.data.reason,
              },
            ],
          };
          set({
            payments: state.payments.map((item) => (item.id === payment.id ? updated : item)),
            activity: [
              ...state.activity,
              event("payment", payment.id, "reconcile_payment", activePersonaId, parsed.data.reasonCode, parsed.data.reason),
            ],
          });
          return { ok: true, data: updated };
        },

        recordCodCollection: (
          input: RecordCodCollectionInput,
          activePersonaId: string,
        ): OpsResult<MockAdminCodCollection> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "record_cod_collection") ?? guardLocale(input);
          if (blocked) return blocked;
          if (input.stale) return failure("stale", OPS_MESSAGE_KEYS.stale);
          const shipment = state.shipments.find((item) => item.id === input.shipmentId);
          if (!shipment) return failure("not_found", OPS_MESSAGE_KEYS.notFound);
          if (shipment.paymentMethod !== "cod") return failure("invalid", OPS_MESSAGE_KEYS.codRequired);
          if (state.collections.some((item) => item.shipmentId === shipment.id)) {
            return failure("conflict", OPS_MESSAGE_KEYS.terminal);
          }

          const parsed = collectionSchema.safeParse({
            reference: input.reference,
            amountBdt: input.amountBdt,
            holderKind: input.holderKind,
            evidenceLabel: input.evidenceLabel,
            reasonCode: input.reasonCode,
            reason: input.reason,
          });
          if (!parsed.success) {
            return failure("invalid", OPS_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }
          const reference = parsed.data.reference.toUpperCase();
          if (state.collections.some((item) => item.reference.toUpperCase() === reference)) {
            return failure("conflict", OPS_MESSAGE_KEYS.duplicateReference, {
              reference: [OPS_MESSAGE_KEYS.duplicateReference],
            });
          }

          const status = parsed.data.holderKind === "courier" ? "courier_held" : "collected";
          const label = formatTimeLabels();
          const collection: MockAdminCodCollection = {
            id: nextId("col"),
            shipmentId: shipment.id,
            reference,
            amountPoisha: bdtToPoisha(BigInt(parsed.data.amountBdt)).toString(),
            holderKind: parsed.data.holderKind,
            holderLabel: holderLabel(parsed.data.holderKind),
            status,
            evidenceLabel: localizedInput(parsed.data.evidenceLabel),
            actorPersonaId: activePersonaId,
            createdAtLabel: label,
          };
          set({
            collections: [...state.collections, collection],
            shipments: state.shipments.map((item) =>
              item.id === shipment.id && item.codStatus !== "discrepancy_open"
                ? { ...item, codStatus: status }
                : item,
            ),
            activity: [
              ...state.activity,
              event("cod_collection", collection.id, "record_cod_collection", activePersonaId, parsed.data.reasonCode, parsed.data.reason),
            ],
          });
          return { ok: true, data: collection };
        },

        recordCodRemittance: (
          input: RecordCodRemittanceInput,
          activePersonaId: string,
        ): OpsResult<MockAdminCodRemittance> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "record_cod_remittance") ?? guardLocale(input);
          if (blocked) return blocked;
          if (input.stale) return failure("stale", OPS_MESSAGE_KEYS.stale);
          const shipment = state.shipments.find((item) => item.id === input.shipmentId);
          if (!shipment) return failure("not_found", OPS_MESSAGE_KEYS.notFound);
          if (shipment.paymentMethod !== "cod") return failure("invalid", OPS_MESSAGE_KEYS.codRequired);
          const collection = state.collections.find((item) => item.shipmentId === shipment.id);
          if (!collection) return failure("not_found", OPS_MESSAGE_KEYS.notFound);
          if (collection.status === "remitted") return failure("conflict", OPS_MESSAGE_KEYS.terminal);

          const parsed = remittanceSchema.safeParse({
            destinationReference: input.destinationReference,
            amountBdt: input.amountBdt,
            method: input.method,
            reasonCode: input.reasonCode,
            reason: input.reason,
          });
          if (!parsed.success) {
            return failure("invalid", OPS_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }
          const amountPoisha = bdtToPoisha(BigInt(parsed.data.amountBdt)).toString();
          if (amountPoisha !== collection.amountPoisha) {
            return failure("conflict", OPS_MESSAGE_KEYS.amountMismatch, {
              amountBdt: [OPS_MESSAGE_KEYS.amountMismatch],
            });
          }
          const destinationReference = parsed.data.destinationReference.toUpperCase();
          if (state.remittances.some((item) => item.destinationReference.toUpperCase() === destinationReference)) {
            return failure("conflict", OPS_MESSAGE_KEYS.duplicateReference, {
              destinationReference: [OPS_MESSAGE_KEYS.duplicateReference],
            });
          }

          const remittance: MockAdminCodRemittance = {
            id: nextId("rem"),
            shipmentId: shipment.id,
            collectionId: collection.id,
            amountPoisha,
            method: parsed.data.method,
            destinationReference,
            status: "recorded",
            actorPersonaId: activePersonaId,
            createdAtLabel: formatTimeLabels(),
          };
          const hasOpenDiscrepancy = state.discrepancies.some(
            (item) => item.shipmentId === shipment.id && item.status === "open",
          );
          set({
            remittances: [...state.remittances, remittance],
            collections: state.collections.map((item) =>
              item.id === collection.id ? { ...item, status: "remitted" } : item,
            ),
            shipments: state.shipments.map((item) =>
              item.id === shipment.id && !hasOpenDiscrepancy ? { ...item, codStatus: "remitted" } : item,
            ),
            activity: [
              ...state.activity,
              event("cod_remittance", remittance.id, "record_cod_remittance", activePersonaId, parsed.data.reasonCode, parsed.data.reason),
            ],
          });
          return { ok: true, data: remittance };
        },

        resolveCodDiscrepancy: (
          input: ResolveCodDiscrepancyInput,
          activePersonaId: string,
        ): OpsResult<MockAdminCodDiscrepancy> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "resolve_cod_discrepancy") ?? guardLocale(input);
          if (blocked) return blocked;
          if (input.stale) return failure("stale", OPS_MESSAGE_KEYS.stale);
          const discrepancy = state.discrepancies.find((item) => item.id === input.discrepancyId);
          if (!discrepancy) return failure("not_found", OPS_MESSAGE_KEYS.notFound);
          if (discrepancy.status !== "open") return failure("conflict", OPS_MESSAGE_KEYS.terminal);

          const parsed = discrepancySchema.safeParse({
            adjustmentAmountBdt: input.adjustmentAmountBdt,
            evidenceLabel: input.evidenceLabel,
            reasonCode: input.reasonCode,
            reason: input.reason,
          });
          if (!parsed.success) {
            return failure("invalid", OPS_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }

          const label = formatTimeLabels();
          const updated: MockAdminCodDiscrepancy = {
            ...discrepancy,
            status: "resolved",
            evidenceLabel: localizedInput(parsed.data.evidenceLabel),
            resolutionNote: parsed.data.reason,
            adjustmentAmountPoisha: bdtToPoisha(BigInt(parsed.data.adjustmentAmountBdt)).toString(),
            resolvedAtLabel: label,
            resolvedByPersonaId: activePersonaId,
          };
          const stillOpen = state.discrepancies.some(
            (item) => item.shipmentId === discrepancy.shipmentId && item.id !== discrepancy.id && item.status === "open",
          );
          set({
            discrepancies: state.discrepancies.map((item) => (item.id === discrepancy.id ? updated : item)),
            shipments: state.shipments.map((item) =>
              item.id === discrepancy.shipmentId && !stillOpen ? { ...item, codStatus: "resolved" } : item,
            ),
            activity: [
              ...state.activity,
              event("cod_discrepancy", discrepancy.id, "resolve_cod_discrepancy", activePersonaId, parsed.data.reasonCode, parsed.data.reason),
            ],
          });
          return { ok: true, data: updated };
        },

        assignDelivery: (input: AssignDeliveryInput, activePersonaId: string): OpsResult<MockAdminDeliveryAssignment> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "assign_delivery") ?? guardLocale(input);
          if (blocked) return blocked;
          if (input.stale) return failure("stale", OPS_MESSAGE_KEYS.stale);
          const shipment = state.shipments.find((item) => item.id === input.shipmentId);
          if (!shipment) return failure("not_found", OPS_MESSAGE_KEYS.notFound);
          if (shipment.method !== "careu_managed") {
            return failure("forbidden", OPS_MESSAGE_KEYS.sellerManaged);
          }
          const existing = state.assignments.find((item) => item.shipmentId === shipment.id);
          if (existing && existing.status !== "unassigned") {
            return failure("conflict", OPS_MESSAGE_KEYS.terminal);
          }

          const parsed = assignSchema.safeParse({
            assigneeLabel: input.assigneeLabel,
            assigneeKind: input.assigneeKind,
            scheduledAtLabel: input.scheduledAtLabel,
            reasonCode: input.reasonCode,
            reason: input.reason,
          });
          if (!parsed.success) {
            return failure("invalid", OPS_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }

          const label = formatTimeLabels();
          const assignment: MockAdminDeliveryAssignment = existing
            ? {
                ...existing,
                assigneeKind: parsed.data.assigneeKind,
                assigneeLabel: parsed.data.assigneeLabel,
                scheduledAtLabel: localizedInput(parsed.data.scheduledAtLabel),
                status: "assigned",
                updatedAtLabel: label,
                history: [
                  ...existing.history,
                  {
                    id: nextId("aevt"),
                    action: "assigned",
                    assigneeKind: parsed.data.assigneeKind,
                    assigneeLabel: parsed.data.assigneeLabel,
                    atLabel: label,
                    actorPersonaId: activePersonaId,
                    reason: parsed.data.reason,
                  },
                ],
              }
            : {
                id: nextId("asn"),
                shipmentId: shipment.id,
                method: shipment.method,
                assigneeKind: parsed.data.assigneeKind,
                assigneeLabel: parsed.data.assigneeLabel,
                scheduledAtLabel: localizedInput(parsed.data.scheduledAtLabel),
                status: "assigned",
                updatedAtLabel: label,
                history: [
                  {
                    id: nextId("aevt"),
                    action: "assigned",
                    assigneeKind: parsed.data.assigneeKind,
                    assigneeLabel: parsed.data.assigneeLabel,
                    atLabel: label,
                    actorPersonaId: activePersonaId,
                    reason: parsed.data.reason,
                  },
                ],
              };

          set({
            assignments: existing
              ? state.assignments.map((item) => (item.id === existing.id ? assignment : item))
              : [...state.assignments, assignment],
            activity: [
              ...state.activity,
              event("delivery_assignment", assignment.id, "assign_delivery", activePersonaId, parsed.data.reasonCode, parsed.data.reason),
            ],
          });
          return { ok: true, data: assignment };
        },

        reassignDelivery: (input: AssignDeliveryInput, activePersonaId: string): OpsResult<MockAdminDeliveryAssignment> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "reassign_delivery") ?? guardLocale(input);
          if (blocked) return blocked;
          if (input.stale) return failure("stale", OPS_MESSAGE_KEYS.stale);
          const shipment = state.shipments.find((item) => item.id === input.shipmentId);
          if (!shipment) return failure("not_found", OPS_MESSAGE_KEYS.notFound);
          if (shipment.method !== "careu_managed") {
            return failure("forbidden", OPS_MESSAGE_KEYS.sellerManaged);
          }
          const existing = state.assignments.find((item) => item.shipmentId === shipment.id);
          if (!existing || existing.status !== "assigned") {
            return failure("conflict", OPS_MESSAGE_KEYS.terminal);
          }

          const parsed = reassignSchema.safeParse({
            assigneeLabel: input.assigneeLabel,
            assigneeKind: input.assigneeKind,
            scheduledAtLabel: input.scheduledAtLabel,
            reasonCode: input.reasonCode,
            reason: input.reason,
          });
          if (!parsed.success) {
            return failure("invalid", OPS_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }

          const label = formatTimeLabels();
          const updated: MockAdminDeliveryAssignment = {
            ...existing,
            assigneeKind: parsed.data.assigneeKind,
            assigneeLabel: parsed.data.assigneeLabel,
            scheduledAtLabel: localizedInput(parsed.data.scheduledAtLabel),
            updatedAtLabel: label,
            history: [
              ...existing.history,
              {
                id: nextId("aevt"),
                action: "reassigned",
                assigneeKind: parsed.data.assigneeKind,
                assigneeLabel: parsed.data.assigneeLabel,
                atLabel: label,
                actorPersonaId: activePersonaId,
                reason: parsed.data.reason,
              },
            ],
          };
          set({
            assignments: state.assignments.map((item) => (item.id === existing.id ? updated : item)),
            activity: [
              ...state.activity,
              event("delivery_assignment", updated.id, "reassign_delivery", activePersonaId, parsed.data.reasonCode, parsed.data.reason),
            ],
          });
          return { ok: true, data: updated };
        },

        recordProof: (input: RecordProofInput, activePersonaId: string): OpsResult<MockAdminProofRecord> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "record_proof") ?? guardLocale(input);
          if (blocked) return blocked;
          if (input.stale) return failure("stale", OPS_MESSAGE_KEYS.stale);
          const shipment = state.shipments.find((item) => item.id === input.shipmentId);
          if (!shipment) return failure("not_found", OPS_MESSAGE_KEYS.notFound);
          if (shipment.method !== "careu_managed") {
            return failure("forbidden", OPS_MESSAGE_KEYS.sellerManaged);
          }
          const assignment = state.assignments.find((item) => item.shipmentId === shipment.id);
          if (!assignment || assignment.status !== "assigned") {
            return failure("conflict", OPS_MESSAGE_KEYS.invalidTransition);
          }
          if (state.proofs.some((item) => item.shipmentId === shipment.id)) {
            return failure("conflict", OPS_MESSAGE_KEYS.terminal);
          }

          const parsed = proofSchema.safeParse({
            recipientLabel: input.recipientLabel,
            confirmation: input.confirmation,
            photoLabel: input.photoLabel,
            signatureLabel: input.signatureLabel,
            reasonCode: input.reasonCode,
            reason: input.reason,
          });
          if (!parsed.success) {
            return failure("invalid", OPS_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }

          const label = formatTimeLabels();
          const proof: MockAdminProofRecord = {
            id: nextId("proof"),
            shipmentId: shipment.id,
            assignmentId: assignment.id,
            confirmation: true,
            recipientLabel: parsed.data.recipientLabel,
            photoLabel: parsed.data.photoLabel || "operations.proof.photoPlaceholder",
            signatureLabel: parsed.data.signatureLabel || "operations.proof.signaturePlaceholder",
            identityLabel: assigneeIdentity(assignment.assigneeKind, assignment.assigneeLabel),
            recordedAtLabel: label,
            actorPersonaId: activePersonaId,
          };
          const updatedAssignment: MockAdminDeliveryAssignment = {
            ...assignment,
            status: "proof_recorded",
            updatedAtLabel: label,
            history: [
              ...assignment.history,
              {
                id: nextId("aevt"),
                action: "proof_recorded",
                assigneeKind: assignment.assigneeKind,
                assigneeLabel: assignment.assigneeLabel,
                atLabel: label,
                actorPersonaId: activePersonaId,
                reason: parsed.data.reason,
              },
            ],
          };
          set({
            proofs: [...state.proofs, proof],
            assignments: state.assignments.map((item) => (item.id === assignment.id ? updatedAssignment : item)),
            activity: [
              ...state.activity,
              event("proof", proof.id, "record_proof", activePersonaId, parsed.data.reasonCode, parsed.data.reason),
            ],
          });
          return { ok: true, data: proof };
        },

        clear: () => set(fixtureState()),
      }),
      {
        name: OPS_STORAGE_KEY,
        version: OPS_STORAGE_VERSION,
        skipHydration: true,
        partialize: (state): OpsStoredState => ({
          personaId: state.personaId,
          orders: state.orders,
          shipments: state.shipments,
          payments: state.payments,
          collections: state.collections,
          remittances: state.remittances,
          discrepancies: state.discrepancies,
          assignments: state.assignments,
          proofs: state.proofs,
          activity: state.activity,
        }),
        merge: (persisted, current) => ({ ...current, ...normalizeState(persisted) }),
      },
    ),
  );
}

export type OpsStoreApi = ReturnType<typeof createOpsStore>;
