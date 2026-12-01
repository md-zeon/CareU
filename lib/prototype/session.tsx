"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { defaultPrototypeSession, getPrototypePersonaById, prototypePersonaOptions } from "./config";
import { readPrototypeSession, writePrototypeSession } from "./storage";
import type { PrototypePersonaOption, PrototypeSession } from "./types";

type PrototypeSessionContextValue = {
  session: PrototypeSession;
  activePersona: PrototypePersonaOption;
  hydrated: boolean;
  setActivePersona: (id: string) => void;
  togglePanel: () => void;
  openPanel: () => void;
  closePanel: () => void;
};

const PrototypeSessionContext = createContext<PrototypeSessionContextValue | null>(null);
const PROTOTYPE_SESSION_EVENT = "careu:prototype-session";

let cachedClientSession: PrototypeSession | null = null;

function normalizeSession(session: PrototypeSession): PrototypeSession {
  if (!getPrototypePersonaById(session.activePersonaId)) return defaultPrototypeSession;
  return session;
}

function sameSession(left: PrototypeSession, right: PrototypeSession): boolean {
  return (
    left.activePersonaId === right.activePersonaId &&
    left.isPanelOpen === right.isPanelOpen &&
    left.version === right.version
  );
}

/**
 * The server snapshot is the deterministic default persona. React uses it for
 * server rendering and for hydration, so a persisted seller/admin persona cannot
 * flip a gated shell from its server-rendered gate mid-hydration.
 */
function getClientSessionSnapshot(): PrototypeSession {
  const next = normalizeSession(readPrototypeSession());
  if (!cachedClientSession || !sameSession(cachedClientSession, next)) {
    cachedClientSession = next;
  }
  return cachedClientSession;
}

function getServerSessionSnapshot(): PrototypeSession {
  return defaultPrototypeSession;
}

function subscribeToSession(onStoreChange: () => void) {
  const notify = () => {
    cachedClientSession = null;
    onStoreChange();
  };
  window.addEventListener("storage", notify);
  window.addEventListener(PROTOTYPE_SESSION_EVENT, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(PROTOTYPE_SESSION_EVENT, notify);
  };
}

function subscribeToNothing() {
  return () => undefined;
}

function getClientMountedSnapshot() {
  return true;
}

function getServerMountedSnapshot() {
  return false;
}

/**
 * Boundary-local mounted flag. A persisted persona must not change a streamed
 * gate's first render: React uses the server snapshot while hydrating, then
 * reads the client snapshot after that boundary has committed.
 */
export function usePrototypeMounted(): boolean {
  return useSyncExternalStore(subscribeToNothing, getClientMountedSnapshot, getServerMountedSnapshot);
}

export function PrototypeSessionProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(
    subscribeToSession,
    getClientSessionSnapshot,
    getServerSessionSnapshot,
  );
  const hydrated = usePrototypeMounted();

  const updateSession = useCallback((updater: (prev: PrototypeSession) => PrototypeSession) => {
    const next = normalizeSession(updater(readPrototypeSession()));
    writePrototypeSession(next);
    cachedClientSession = next;
    window.dispatchEvent(new Event(PROTOTYPE_SESSION_EVENT));
  }, []);

  const setActivePersona = useCallback(
    (id: string) => {
      if (!getPrototypePersonaById(id)) return;
      updateSession((prev) => ({ ...prev, activePersonaId: id }));
    },
    [updateSession],
  );

  const togglePanel = useCallback(
    () => updateSession((prev) => ({ ...prev, isPanelOpen: !prev.isPanelOpen })),
    [updateSession],
  );
  const openPanel = useCallback(
    () => updateSession((prev) => ({ ...prev, isPanelOpen: true })),
    [updateSession],
  );
  const closePanel = useCallback(
    () => updateSession((prev) => ({ ...prev, isPanelOpen: false })),
    [updateSession],
  );

  const activePersona = useMemo(
    () => getPrototypePersonaById(session.activePersonaId) ?? prototypePersonaOptions[0],
    [session.activePersonaId],
  );

  const value = useMemo(
    () => ({ session, activePersona, hydrated, setActivePersona, togglePanel, openPanel, closePanel }),
    [session, activePersona, hydrated, setActivePersona, togglePanel, openPanel, closePanel],
  );

  return <PrototypeSessionContext.Provider value={value}>{children}</PrototypeSessionContext.Provider>;
}

export function usePrototypeSession(): PrototypeSessionContextValue {
  const ctx = useContext(PrototypeSessionContext);
  if (!ctx) {
    throw new Error("usePrototypeSession must be used within PrototypeSessionProvider");
  }
  return ctx;
}
