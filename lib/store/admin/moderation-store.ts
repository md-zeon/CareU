/**
 * Browser only moderation store. Decisions change mock records in memory and in
 * localStorage; no Prisma query, HTTP call, server action, or audit row is written.
 */

import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { z } from "zod";
import {
  canAccessModerationFlow,
  canPerformModerationAction,
  getModerationRecord,
  isTerminalForReview,
  moderationFixtureRecords,
  moderationFixtureTrustActions,
  PLATFORM_PERSONA_IDS,
  roleKeyForPlatformPersona,
  statusAfterDecision,
} from "../../mock/platform-admin/moderation/index.ts";
import type {
  ModerationFlowId,
  ModerationRecord,
  MockReviewEvent,
  MockSellerApplicationReview,
  MockShopReview,
  MockListingReview,
  MockTrustAction,
  MockTrustReview,
} from "../../mock/platform-admin/moderation/index.ts";
import type { LocalizedText } from "../../mock/types.ts";
import { MODERATION_MESSAGE_KEYS, MODERATION_VALIDATION_MESSAGE_KEYS } from "./moderation-message-keys.ts";
import {
  createModerationDecisionSchema,
  moderationLocaleSchema,
  storedModerationStateSchema,
} from "./moderation-schemas.ts";
import {
  MODERATION_STORAGE_KEY,
  MODERATION_STORAGE_VERSION,
  type ModerationDecisionInput,
  type ModerationError,
  type ModerationFailure,
  type ModerationResult,
  type ModerationResubmitInput,
  type ModerationStore,
  type ModerationStoredState,
} from "./moderation-types.ts";

const decisionSchema = createModerationDecisionSchema(MODERATION_VALIDATION_MESSAGE_KEYS);
let sequence = 0;

function nextId(prefix: string): string {
  sequence += 1;
  return `${prefix}-${Date.now().toString(36)}-${sequence}`;
}

function fixtureState(): ModerationStoredState {
  const records = moderationFixtureRecords();
  return {
    personaId: null,
    applications: records.applications,
    shops: records.shops,
    listings: records.listings,
    trust: records.trust,
    trustActions: moderationFixtureTrustActions(),
  };
}

export const initialModerationState = fixtureState();

function failure(code: ModerationError["code"], messageKey: string, fieldErrors?: ModerationError["fieldErrors"]): ModerationFailure {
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

function recordsFromState(state: ModerationStoredState): Record<ModerationFlowId, ModerationRecord[]> {
  return {
    applications: state.applications,
    shops: state.shops,
    listings: state.listings,
    trust: state.trust,
  };
}

function updateRecord<T extends ModerationRecord>(records: T[], id: string, change: (record: T) => T): T[] {
  return records.map((record) => (record.id === id ? change(record) : record));
}

function normalizeState(persisted: unknown): ModerationStoredState {
  const parsed = storedModerationStateSchema.safeParse(persisted);
  if (!parsed.success) return fixtureState();
  const value = parsed.data;
  const personaId =
    typeof value.personaId === "string" && PLATFORM_PERSONA_IDS.includes(value.personaId)
      ? value.personaId
      : null;
  return {
    personaId,
    applications: value.applications as MockSellerApplicationReview[],
    shops: value.shops as MockShopReview[],
    listings: value.listings as MockListingReview[],
    trust: value.trust as MockTrustReview[],
    trustActions: value.trustActions as MockTrustAction[],
  };
}

function guardPersona(
  state: ModerationStoredState,
  activePersonaId: string,
): ModerationFailure | null {
  if (state.personaId !== activePersonaId || !roleKeyForPlatformPersona(activePersonaId)) {
    return failure("forbidden", MODERATION_MESSAGE_KEYS.forbidden);
  }
  return null;
}

function canResubmit(flow: ModerationFlowId, status: string, roleKey: string): boolean {
  if (!canPerformModerationAction(roleKey, "resubmit")) return false;
  if (flow === "applications") return status === "rejected";
  if (flow === "listings") return status === "changes_requested";
  return false;
}

export function createModerationStore() {
  return createStore<ModerationStore>()(
    persist<ModerationStore, [], [], ModerationStoredState>(
      (set, get) => ({
        ...initialModerationState,

        resetForPersona: (personaId) => {
          if (!PLATFORM_PERSONA_IDS.includes(personaId)) {
            set(fixtureState());
            return;
          }
          set({ ...fixtureState(), personaId });
        },

        decide: (input: ModerationDecisionInput, activePersonaId: string): ModerationResult<ModerationRecord> => {
          const state = get();
          const blocked = guardPersona(state, activePersonaId);
          if (blocked) return blocked;

          const roleKey = roleKeyForPlatformPersona(activePersonaId);
          if (!roleKey) return failure("forbidden", MODERATION_MESSAGE_KEYS.forbidden);
          if (!moderationLocaleSchema.safeParse(input.locale).success) {
            return failure("invalid", MODERATION_MESSAGE_KEYS.invalidLocale);
          }

          const record = getModerationRecord(input.flow, input.id, recordsFromState(state));
          if (!record) return failure("not_found", MODERATION_MESSAGE_KEYS.notFound);
          if (!canAccessModerationFlow(roleKey, input.flow) || !canPerformModerationAction(roleKey, input.decision)) {
            return failure("forbidden", MODERATION_MESSAGE_KEYS.forbidden);
          }
          if (isTerminalForReview(input.flow, record.status)) {
            return failure("conflict", MODERATION_MESSAGE_KEYS.conflict);
          }

          const parsed = decisionSchema.safeParse({
            decision: input.decision,
            reasonCode: input.reasonCode,
            note: input.note,
          });
          if (!parsed.success) {
            return failure("invalid", MODERATION_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }

          const nextStatus = statusAfterDecision(input.flow, parsed.data.decision);
          if (!nextStatus) return failure("invalid", MODERATION_MESSAGE_KEYS.invalidDecision);

          const label = formatTimeLabels();
          const event: MockReviewEvent = {
            id: nextId("event"),
            reviewId: record.id,
            subjectKind: record.subjectKind,
            subjectId: record.subjectId,
            eventType: input.flow === "trust" ? "trust_action" : "decision",
            actorPersonaId: activePersonaId,
            decision: parsed.data.decision,
            reasonCode: parsed.data.reasonCode,
            note: parsed.data.note,
            createdAtLabel: label,
          };
          const patch = {
            status: nextStatus,
            decision: parsed.data.decision,
            reasonCode: parsed.data.reasonCode,
            note: parsed.data.note,
            reviewerPersonaId: activePersonaId,
            decidedAtLabel: label,
            history: [...record.history, event],
          };

          const trustAction: MockTrustAction | null =
            input.flow === "trust" && parsed.data.reasonCode
              ? {
                  id: nextId("trust-action"),
                  subjectKind: record.subjectKind,
                  subjectId: record.subjectId,
                  action: parsed.data.decision,
                  reasonCode: parsed.data.reasonCode,
                  note: parsed.data.note,
                  reviewerPersonaId: activePersonaId,
                  createdAtLabel: label,
                  evidenceRefs: [...record.documentRefs, ...record.mediaRefs],
                }
              : null;

          const updated = { ...record, ...patch } as ModerationRecord;
          switch (input.flow) {
            case "applications":
              set({
                applications: updateRecord(state.applications, record.id, (item) => ({
                  ...item,
                  ...patch,
                })),
              });
              break;
            case "shops":
              set({
                shops: updateRecord(state.shops, record.id, (item) => ({
                  ...item,
                  ...patch,
                  listingVisibilityLabel:
                    nextStatus === "active"
                      ? { en: "Listings visible", bn: "লিস্টিং দৃশ্যমান" }
                      : { en: "Listings hidden from storefront", bn: "লিস্টিং স্টোরফ্রন্টে লুকানো" },
                })),
              });
              break;
            case "listings":
              set({
                listings: updateRecord(state.listings, record.id, (item) => ({ ...item, ...patch })),
              });
              break;
            case "trust":
              set({
                trust: updateRecord(state.trust, record.id, (item) => ({ ...item, ...patch })),
                trustActions: trustAction ? [...state.trustActions, trustAction] : state.trustActions,
              });
              break;
          }
          return { ok: true, data: updated };
        },

        resubmit: (input: ModerationResubmitInput, activePersonaId: string): ModerationResult<ModerationRecord> => {
          const state = get();
          const blocked = guardPersona(state, activePersonaId);
          if (blocked) return blocked;
          const roleKey = roleKeyForPlatformPersona(activePersonaId);
          if (!roleKey) return failure("forbidden", MODERATION_MESSAGE_KEYS.forbidden);
          if (!moderationLocaleSchema.safeParse(input.locale).success) {
            return failure("invalid", MODERATION_MESSAGE_KEYS.invalidLocale);
          }

          const record = getModerationRecord(input.flow, input.id, recordsFromState(state));
          if (!record) return failure("not_found", MODERATION_MESSAGE_KEYS.notFound);
          if (!canAccessModerationFlow(roleKey, input.flow)) {
            return failure("forbidden", MODERATION_MESSAGE_KEYS.forbidden);
          }
          if (!canResubmit(input.flow, record.status, roleKey)) {
            return failure("conflict", MODERATION_MESSAGE_KEYS.resubmitConflict);
          }

          const label = formatTimeLabels();
          const event: MockReviewEvent = {
            id: nextId("event"),
            reviewId: record.id,
            subjectKind: record.subjectKind,
            subjectId: record.subjectId,
            eventType: "resubmission",
            actorPersonaId: activePersonaId,
            createdAtLabel: label,
          };
          const patch = {
            status: "pending" as const,
            decision: undefined,
            reasonCode: undefined,
            note: undefined,
            reviewerPersonaId: undefined,
            decidedAtLabel: undefined,
            resubmissionCount: record.resubmissionCount + 1,
            history: [...record.history, event],
          };
          const updated = { ...record, ...patch } as ModerationRecord;

          if (input.flow === "applications") {
            set({
              applications: updateRecord(state.applications, record.id, (item) => ({ ...item, ...patch })),
            });
          } else if (input.flow === "listings") {
            set({
              listings: updateRecord(state.listings, record.id, (item) => ({ ...item, ...patch })),
            });
          } else {
            return failure("invalid", MODERATION_MESSAGE_KEYS.invalid);
          }
          return { ok: true, data: updated };
        },

        clear: () => set(fixtureState()),
      }),
      {
        name: MODERATION_STORAGE_KEY,
        version: MODERATION_STORAGE_VERSION,
        skipHydration: true,
        partialize: (state): ModerationStoredState => ({
          personaId: state.personaId,
          applications: state.applications,
          shops: state.shops,
          listings: state.listings,
          trust: state.trust,
          trustActions: state.trustActions,
        }),
        merge: (persisted, current) => ({ ...current, ...normalizeState(persisted) }),
      },
    ),
  );
}

export type ModerationStoreApi = ReturnType<typeof createModerationStore>;
