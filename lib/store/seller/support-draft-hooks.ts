"use client";

import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import {
  useSellerSupportDraftStore,
  useSellerSupportDraftStoreContext,
} from "./support-draft-provider";
import type { SellerSupportStore } from "./support-draft-types";

export {
  useSellerSupportDraftStore,
  useSellerSupportDraftStoreContext,
} from "./support-draft-provider";

export function useSellerSupportDraftReady(): boolean {
  return useSellerSupportDraftStoreContext().ready;
}

export function useSellerSupportDraftStoreShallow<T>(selector: (state: SellerSupportStore) => T): T {
  const { store } = useSellerSupportDraftStoreContext();
  return useStore(store, useShallow(selector));
}

export function useSellerSupportDraftActions() {
  return useSellerSupportDraftStoreShallow((state) => ({
    resetForPersona: state.resetForPersona,
    saveCaseDraft: state.saveCaseDraft,
    saveReplyDraft: state.saveReplyDraft,
    clearSupportDrafts: state.clearSupportDrafts,
  }));
}

export function useSellerSupportCaseDraft() {
  return useSellerSupportDraftStore((state) => state.caseDraft);
}

export function useSellerReplyDraft(caseId: string | null | undefined): string {
  return useSellerSupportDraftStore((state) => (caseId ? state.replyDrafts[caseId] ?? "" : ""));
}
