"use client";

import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { roleKeyForPlatformPersona } from "@/lib/mock/platform-admin/moderation";
import type {
  ModerationFlowId,
  ModerationRecord,
  MockTrustAction,
} from "@/lib/mock/platform-admin/moderation";
import { usePrototypeSession } from "@/lib/prototype/session";
import {
  useModerationStore,
  useModerationStoreContext,
} from "./moderation-provider";
import type { ModerationStore } from "./moderation-types";

export { useModerationStore, useModerationStoreContext } from "./moderation-provider";

export function useModerationReady(): boolean {
  return useModerationStoreContext().ready;
}

export function useModerationStoreShallow<T>(selector: (state: ModerationStore) => T): T {
  const { store } = useModerationStoreContext();
  return useStore(store, useShallow(selector));
}

export function useModerationActions() {
  return useModerationStoreShallow((state) => ({
    decide: state.decide,
    resubmit: state.resubmit,
    resetForPersona: state.resetForPersona,
    clear: state.clear,
  }));
}

export function useModerationPersonaId(): string | null {
  const { activePersona } = usePrototypeSession();
  return activePersona.kind === "platform" ? activePersona.mockPersonaId ?? null : null;
}

export function useModerationRoleKey() {
  return roleKeyForPlatformPersona(useModerationPersonaId());
}

export function useModerationFlowRecords(flow: ModerationFlowId): ModerationRecord[] {
  return useModerationStore((state) => state[flow]);
}

export function useModerationRecord(flow: ModerationFlowId, id: string): ModerationRecord | null {
  return useModerationStore((state) =>
    state[flow].find((record) => record.id === id || record.subjectId === id) ?? null,
  );
}

export function useModerationTrustActions(subjectId: string): MockTrustAction[] {
  return useModerationStoreShallow((state) =>
    state.trustActions.filter((action) => action.subjectId === subjectId),
  );
}
