/** Shared zod validation for the operations prototype. No schema touches Prisma. */

import { z } from "zod";
import {
  isOpsReasonAllowedForAction,
  OPS_REASON_CODES,
  type OpsActionId,
} from "../../mock/platform-admin/operations/index.ts";

export type OpsValidationMessages = {
  reasonRequired: string;
  reasonTooLong: string;
  invalidReason: string;
  referenceRequired: string;
  invalidReference: string;
  evidenceRequired: string;
  invalidAmount: string;
  invalidTargetStatus: string;
  invalidAssignee: string;
  invalidAssigneeKind: string;
  invalidMethod: string;
  invalidSchedule: string;
  recipientRequired: string;
  invalidConfirmation: string;
  noteTooLong: string;
};

const referencePattern = /^[A-Z0-9][A-Z0-9-]{3,39}$/;
const wholeAmountPattern = /^[1-9]\d*$/;

function reasonShape(messages: OpsValidationMessages) {
  return {
    reasonCode: z.enum(OPS_REASON_CODES, { error: messages.reasonRequired }),
    reason: z.string().trim().min(3, messages.reasonRequired).max(280, messages.reasonTooLong),
  };
}

function refineReason(action: OpsActionId, messages: OpsValidationMessages) {
  return (value: { reasonCode: (typeof OPS_REASON_CODES)[number] }, context: z.RefinementCtx) => {
    if (!isOpsReasonAllowedForAction(action, value.reasonCode)) {
      context.addIssue({ code: "custom", path: ["reasonCode"], message: messages.invalidReason });
    }
  };
}

export function createOpsReasonSchema(action: OpsActionId, messages: OpsValidationMessages) {
  return z.object(reasonShape(messages)).strict().superRefine(refineReason(action, messages));
}

export function createAdvanceShipmentSchema(messages: OpsValidationMessages) {
  return z
    .object({
      nextStatus: z.enum(["packed", "shipped", "out_for_delivery", "delivered"], {
        error: messages.invalidTargetStatus,
      }),
      ...reasonShape(messages),
    })
    .strict()
    .superRefine(refineReason("advance_shipment", messages));
}

export function createReconcilePaymentSchema(messages: OpsValidationMessages) {
  return z
    .object({
      verificationReference: z.string().trim().regex(referencePattern, messages.invalidReference),
      targetStatus: z.enum(["settled", "reconciled"], { error: messages.invalidTargetStatus }),
      ...reasonShape(messages),
    })
    .strict()
    .superRefine(refineReason("reconcile_payment", messages));
}

export function createCodCollectionSchema(messages: OpsValidationMessages) {
  return z
    .object({
      reference: z.string().trim().regex(referencePattern, messages.referenceRequired),
      amountBdt: z.string().trim().regex(wholeAmountPattern, messages.invalidAmount),
      holderKind: z.enum(["careu_staff", "courier"], { error: messages.invalidAssigneeKind }),
      evidenceLabel: z.string().trim().min(2, messages.evidenceRequired).max(120, messages.noteTooLong),
      ...reasonShape(messages),
    })
    .strict()
    .superRefine(refineReason("record_cod_collection", messages));
}

export function createCodRemittanceSchema(messages: OpsValidationMessages) {
  return z
    .object({
      destinationReference: z.string().trim().regex(referencePattern, messages.invalidReference),
      amountBdt: z.string().trim().regex(wholeAmountPattern, messages.invalidAmount),
      method: z.enum(["bank_transfer", "mobile_wallet"], { error: messages.invalidMethod }),
      ...reasonShape(messages),
    })
    .strict()
    .superRefine(refineReason("record_cod_remittance", messages));
}

export function createCodDiscrepancySchema(messages: OpsValidationMessages) {
  return z
    .object({
      adjustmentAmountBdt: z.string().trim().regex(wholeAmountPattern, messages.invalidAmount),
      evidenceLabel: z.string().trim().min(2, messages.evidenceRequired).max(120, messages.noteTooLong),
      ...reasonShape(messages),
    })
    .strict()
    .superRefine(refineReason("resolve_cod_discrepancy", messages));
}

export function createDeliveryAssignmentSchema(messages: OpsValidationMessages) {
  return z
    .object({
      assigneeLabel: z.string().trim().min(2, messages.invalidAssignee).max(80, messages.invalidAssignee),
      assigneeKind: z.enum(["careu_staff", "courier"], { error: messages.invalidAssigneeKind }),
      scheduledAtLabel: z.string().trim().min(2, messages.invalidSchedule).max(80, messages.invalidSchedule),
      ...reasonShape(messages),
    })
    .strict()
    .superRefine(refineReason("assign_delivery", messages));
}

export function createDeliveryReassignmentSchema(messages: OpsValidationMessages) {
  return z
    .object({
      assigneeLabel: z.string().trim().min(2, messages.invalidAssignee).max(80, messages.invalidAssignee),
      assigneeKind: z.enum(["careu_staff", "courier"], { error: messages.invalidAssigneeKind }),
      scheduledAtLabel: z.string().trim().min(2, messages.invalidSchedule).max(80, messages.invalidSchedule),
      ...reasonShape(messages),
    })
    .strict()
    .superRefine(refineReason("reassign_delivery", messages));
}

export function createProofSchema(messages: OpsValidationMessages) {
  return z
    .object({
      recipientLabel: z.string().trim().min(2, messages.recipientRequired).max(80, messages.recipientRequired),
      confirmation: z.boolean().refine((value) => value === true, messages.invalidConfirmation),
      photoLabel: z.string().trim().max(120, messages.noteTooLong).optional(),
      signatureLabel: z.string().trim().max(120, messages.noteTooLong).optional(),
      ...reasonShape(messages),
    })
    .strict()
    .superRefine(refineReason("record_proof", messages));
}

export const opsLocaleSchema = z.enum(["en", "bn"]);

const localizedTextSchema = z.object({ en: z.string(), bn: z.string() });

const itemSnapshotSchema = z.object({
  id: z.string(),
  shipmentId: z.string(),
  title: localizedTextSchema,
  variantLabel: localizedTextSchema,
  quantity: z.number().int().positive(),
  unitPricePoisha: z.string(),
  lineTotalPoisha: z.string(),
});

const shipmentStatusEventSchema = z.object({
  id: z.string(),
  status: z.enum(["pending", "packed", "shipped", "out_for_delivery", "delivered", "cancelled", "returned"]),
  atLabel: localizedTextSchema,
  actorPersonaId: z.string(),
  note: z.string().optional(),
});

const shipmentSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  shopId: z.string(),
  shopLabel: localizedTextSchema,
  sellerKind: z.enum(["careu_first_party", "third_party"]),
  method: z.enum(["careu_managed", "seller_managed"]),
  paymentMethod: z.enum(["online", "cod"]),
  status: z.enum(["pending", "packed", "shipped", "out_for_delivery", "delivered", "cancelled", "returned"]),
  codStatus: z.enum(["none", "collected", "courier_held", "remitted", "discrepancy_open", "resolved"]),
  trackingCode: z.string().nullable(),
  deliveryFeePoisha: z.string(),
  currency: z.literal("BDT"),
  items: z.array(itemSnapshotSchema),
  statusHistory: z.array(shipmentStatusEventSchema),
});

const orderSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  placedAtLabel: localizedTextSchema,
  customerLabel: localizedTextSchema,
  method: z.enum(["online", "cod"]),
  status: z.enum(["pending", "processing", "shipped", "delivered", "cancelled", "returned"]),
  currency: z.literal("BDT"),
  subtotalPoisha: z.string(),
  deliveryFeePoisha: z.string(),
  discountPoisha: z.string(),
  taxPoisha: z.string(),
  totalPoisha: z.string(),
  paymentId: z.string(),
  shipmentIds: z.array(z.string()),
});

const paymentEventSchema = z.object({
  id: z.string(),
  status: z.enum(["pending", "settled", "failed", "delayed", "uncertain", "reconciled"]),
  atLabel: localizedTextSchema,
  sourceLabel: localizedTextSchema,
  reference: z.string().optional(),
  note: z.string().optional(),
});

const paymentSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  method: z.enum(["online", "cod"]),
  providerLabel: localizedTextSchema,
  status: z.enum(["pending", "settled", "failed", "delayed", "uncertain", "reconciled"]),
  reference: z.string(),
  amountPoisha: z.string(),
  currency: z.literal("BDT"),
  redirectObserved: z.boolean(),
  createdAtLabel: localizedTextSchema,
  updatedAtLabel: localizedTextSchema,
  events: z.array(paymentEventSchema),
});

const collectionSchema = z.object({
  id: z.string(),
  shipmentId: z.string(),
  reference: z.string(),
  amountPoisha: z.string(),
  holderKind: z.enum(["careu_staff", "courier"]),
  holderLabel: localizedTextSchema,
  status: z.enum(["collected", "courier_held", "remitted"]),
  evidenceLabel: localizedTextSchema,
  actorPersonaId: z.string(),
  createdAtLabel: localizedTextSchema,
});

const remittanceSchema = z.object({
  id: z.string(),
  shipmentId: z.string(),
  collectionId: z.string().nullable(),
  amountPoisha: z.string(),
  method: z.enum(["bank_transfer", "mobile_wallet"]),
  destinationReference: z.string(),
  status: z.enum(["recorded", "failed", "reconciled"]),
  actorPersonaId: z.string(),
  createdAtLabel: localizedTextSchema,
});

const discrepancySchema = z.object({
  id: z.string(),
  shipmentId: z.string(),
  amountPoisha: z.string(),
  status: z.enum(["open", "resolved"]),
  reasonLabel: localizedTextSchema,
  evidenceLabel: localizedTextSchema,
  actorPersonaId: z.string(),
  createdAtLabel: localizedTextSchema,
  resolutionNote: z.string().optional(),
  adjustmentAmountPoisha: z.string().optional(),
  resolvedAtLabel: localizedTextSchema.optional(),
  resolvedByPersonaId: z.string().optional(),
});

const assignmentEventSchema = z.object({
  id: z.string(),
  action: z.enum(["assigned", "reassigned", "proof_recorded"]),
  assigneeKind: z.enum(["careu_staff", "courier", "seller_staff"]).nullable(),
  assigneeLabel: z.string().nullable(),
  atLabel: localizedTextSchema,
  actorPersonaId: z.string(),
  reason: z.string().optional(),
});

const assignmentSchema = z.object({
  id: z.string(),
  shipmentId: z.string(),
  method: z.enum(["careu_managed", "seller_managed"]),
  assigneeKind: z.enum(["careu_staff", "courier", "seller_staff"]).nullable(),
  assigneeLabel: z.string().nullable(),
  scheduledAtLabel: localizedTextSchema,
  status: z.enum(["unassigned", "assigned", "proof_recorded"]),
  updatedAtLabel: localizedTextSchema,
  history: z.array(assignmentEventSchema),
});

const proofSchema = z.object({
  id: z.string(),
  shipmentId: z.string(),
  assignmentId: z.string(),
  confirmation: z.literal(true),
  recipientLabel: z.string(),
  photoLabel: z.string(),
  signatureLabel: z.string(),
  identityLabel: localizedTextSchema,
  recordedAtLabel: localizedTextSchema,
  actorPersonaId: z.string(),
});

const activitySchema = z.object({
  id: z.string(),
  subjectKind: z.enum([
    "order",
    "shipment",
    "payment",
    "cod_collection",
    "cod_remittance",
    "cod_discrepancy",
    "delivery_assignment",
    "proof",
  ]),
  subjectId: z.string(),
  action: z.enum([
    "advance_shipment",
    "reconcile_payment",
    "record_cod_collection",
    "record_cod_remittance",
    "resolve_cod_discrepancy",
    "assign_delivery",
    "reassign_delivery",
    "record_proof",
  ]),
  actorPersonaId: z.string(),
  reasonCode: z.enum(OPS_REASON_CODES),
  reason: z.string(),
  createdAtLabel: localizedTextSchema,
});

/** Persisted state is validated before merge; corruption falls back to fixtures. */
export const storedOpsStateSchema = z.object({
  personaId: z.string().nullable(),
  orders: z.array(orderSchema),
  shipments: z.array(shipmentSchema),
  payments: z.array(paymentSchema),
  collections: z.array(collectionSchema),
  remittances: z.array(remittanceSchema),
  discrepancies: z.array(discrepancySchema),
  assignments: z.array(assignmentSchema),
  proofs: z.array(proofSchema),
  activity: z.array(activitySchema),
});
