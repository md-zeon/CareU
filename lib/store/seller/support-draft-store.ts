/**
 * Browser only store for seller support drafts and replies. It has a versioned
 * key and never creates a real support case, uploads a file, or sends a reply.
 */

import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { mockSellerCases } from "../../mock/seller/cases.ts";
import {
  SELLER_SHOP_PERSONA_IDS,
  shopIdForSellerPersona,
} from "./shop-types.ts";
import {
  SELLER_SUPPORT_ATTACHMENT_KEYS,
  SELLER_SUPPORT_CASE_TYPES,
  SELLER_SUPPORT_DESCRIPTION_MAX_LENGTH,
  SELLER_SUPPORT_MESSAGE_KEYS,
  SELLER_SUPPORT_REPLY_MAX_LENGTH,
  type SellerSupportDraft,
  type SellerSupportResult,
  type SellerSupportStoredState,
  type SellerSupportStore,
} from "./support-draft-types.ts";

export const SELLER_SUPPORT_DRAFT_STORAGE_KEY = "careu.prototype.seller-support-draft-v1";
export const SELLER_SUPPORT_DRAFT_STORAGE_VERSION = 1;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function failure(messageKey: string, code: "forbidden" | "invalid" | "not_found" = "invalid") {
  return { ok: false as const, error: { code, messageKey } };
}

function allowedCaseIds(shopId: string | null, personaId: string | null): Set<string> {
  if (!shopId || !personaId) return new Set<string>();
  return new Set(
    mockSellerCases
      .filter((item) => item.shopId === shopId && item.sellerPersonaIds.includes(personaId))
      .map((item) => item.caseId),
  );
}

function normalizeAttachments(raw: unknown): SellerSupportDraft["attachmentPlaceholderKeys"] {
  if (!Array.isArray(raw)) return [];
  return [
    ...new Set(
      raw.filter(
        (item): item is SellerSupportDraft["attachmentPlaceholderKeys"][number] =>
          (SELLER_SUPPORT_ATTACHMENT_KEYS as readonly string[]).includes(item as string),
      ),
    ),
  ];
}

function normalizeDraft(raw: unknown): SellerSupportDraft | null {
  const value = asRecord(raw);
  if (!value) return null;
  if (!(SELLER_SUPPORT_CASE_TYPES as readonly string[]).includes(value.caseType as string)) return null;
  if (typeof value.description !== "string") return null;
  if (!value.description.trim() || value.description.length > SELLER_SUPPORT_DESCRIPTION_MAX_LENGTH) return null;
  if (typeof value.updatedAt !== "string") return null;
  return {
    caseType: value.caseType as SellerSupportDraft["caseType"],
    description: value.description,
    attachmentPlaceholderKeys: normalizeAttachments(value.attachmentPlaceholderKeys),
    updatedAt: value.updatedAt,
  };
}

function normalizeReplies(raw: unknown, allowedIds: Set<string>): Record<string, string> {
  const value = asRecord(raw);
  if (!value) return {};
  const result: Record<string, string> = {};
  for (const [caseId, reply] of Object.entries(value)) {
    if (!allowedIds.has(caseId) || typeof reply !== "string") continue;
    const trimmed = reply.trim();
    if (trimmed && trimmed.length <= SELLER_SUPPORT_REPLY_MAX_LENGTH) result[caseId] = trimmed;
  }
  return result;
}

function emptyState(): SellerSupportStoredState {
  return { personaId: null, shopId: null, caseDraft: null, replyDrafts: {} };
}

export const initialSellerSupportState: SellerSupportStoredState = emptyState();

export function createSellerSupportDraftStore() {
  return createStore<SellerSupportStore>()(
    persist<SellerSupportStore, [], [], SellerSupportStoredState>(
      (set, get) => ({
        ...initialSellerSupportState,

        resetForPersona: (personaId) => {
          const shopId = shopIdForSellerPersona(personaId);
          set(shopId ? { ...emptyState(), personaId, shopId } : emptyState());
        },

        saveCaseDraft: (personaId, draft): SellerSupportResult<SellerSupportDraft> => {
          const expectedShopId = shopIdForSellerPersona(personaId);
          if (
            !expectedShopId ||
            get().personaId !== personaId ||
            get().shopId !== expectedShopId
          ) {
            return failure(SELLER_SUPPORT_MESSAGE_KEYS.forbidden, "forbidden");
          }
          const normalized = normalizeDraft(draft);
          if (!normalized) return failure(SELLER_SUPPORT_MESSAGE_KEYS.invalidDraft);
          set({ ...get(), caseDraft: normalized });
          return { ok: true, data: normalized };
        },

        saveReplyDraft: (personaId, caseId, reply): SellerSupportResult<string> => {
          const expectedShopId = shopIdForSellerPersona(personaId);
          if (
            !expectedShopId ||
            get().personaId !== personaId ||
            get().shopId !== expectedShopId
          ) {
            return failure(SELLER_SUPPORT_MESSAGE_KEYS.forbidden, "forbidden");
          }
          if (!allowedCaseIds(expectedShopId, personaId).has(caseId)) {
            return failure(SELLER_SUPPORT_MESSAGE_KEYS.notFound, "not_found");
          }
          const normalized = reply.trim();
          if (!normalized || normalized.length > SELLER_SUPPORT_REPLY_MAX_LENGTH) {
            return failure(SELLER_SUPPORT_MESSAGE_KEYS.invalidDraft);
          }
          set({ ...get(), replyDrafts: { ...get().replyDrafts, [caseId]: normalized } });
          return { ok: true, data: normalized };
        },

        clearSupportDrafts: () => set(emptyState()),
      }),
      {
        name: SELLER_SUPPORT_DRAFT_STORAGE_KEY,
        version: SELLER_SUPPORT_DRAFT_STORAGE_VERSION,
        skipHydration: true,
        partialize: (state): SellerSupportStoredState => ({
          personaId: state.personaId,
          shopId: state.shopId,
          caseDraft: state.caseDraft,
          replyDrafts: state.replyDrafts,
        }),
        merge: (persisted, current) => {
          const value = asRecord(persisted) ?? {};
          const personaId =
            typeof value.personaId === "string" &&
            (SELLER_SHOP_PERSONA_IDS as readonly string[]).includes(value.personaId)
              ? value.personaId
              : null;
          const expectedShopId = shopIdForSellerPersona(personaId);
          const shopId =
            expectedShopId && typeof value.shopId === "string" && value.shopId === expectedShopId
              ? value.shopId
              : null;
          const ids = shopId ? allowedCaseIds(shopId, personaId) : new Set<string>();
          return {
            ...current,
            personaId: shopId ? personaId : null,
            shopId,
            caseDraft: shopId ? normalizeDraft(value.caseDraft) : null,
            replyDrafts: shopId ? normalizeReplies(value.replyDrafts, ids) : {},
          };
        },
      },
    ),
  );
}

export type SellerSupportDraftStoreApi = ReturnType<typeof createSellerSupportDraftStore>;
