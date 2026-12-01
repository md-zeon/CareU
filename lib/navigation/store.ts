/** Browser-only navigation presentation store. No server, database or HTTP writes. */

import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { z } from "zod";
import { roleKeyForContentPersona } from "../mock/platform-admin/content/scope.ts";
import { publishNavigationConfig } from "./bridge.ts";
import { isNavigationGroupInArea } from "./groups.ts";
import { navigationRegistry } from "./registry.ts";
import {
  presentationOverrideSchema,
  sanitizeNavigationConfig,
  validateNavigationConfig,
} from "./schemas.ts";
import {
  NAVIGATION_ACTIVITY_LIMIT,
  NAVIGATION_REASON_CODES,
  NAVIGATION_STORAGE_KEY,
  NAVIGATION_STORAGE_VERSION,
  type DraftOverrideInput,
  type NavigationActionId,
  type NavigationError,
  type NavigationEvent,
  type NavigationFailure,
  type NavigationNotice,
  type NavigationPersistedState,
  type NavigationResult,
  type NavigationState,
  type PublishNavigationInput,
  type ResetNavigationInput,
} from "./store-types.ts";
import type { NavigationConfig, PresentationOverride } from "./types.ts";

const STORAGE_NOTICE: NavigationNotice = {
  kind: "storage",
  messageKey: "Navigation.editor.storageError",
};
const INVALID_NOTICE: NavigationNotice = {
  kind: "invalid",
  messageKey: "Navigation.editor.invalidConfig",
};
const FIXED_TIME_LABEL = "Prototype · fixed time";

const reasonSchema = z.object({
  reason: z.string().trim().min(1),
  reasonCode: z.enum(NAVIGATION_REASON_CODES),
});

const storedEventSchema = z.object({
  id: z.string().min(1),
  actorPersonaId: z.string().min(1),
  action: z.enum(["publish", "reset"]),
  routeId: z.string().nullable(),
  reason: z.string(),
  reasonCode: z.enum(NAVIGATION_REASON_CODES),
  at: z.string(),
});

const storedStateSchema = z.object({
  version: z.literal(NAVIGATION_STORAGE_VERSION),
  published: z.record(z.string(), presentationOverrideSchema),
  activity: z.array(storedEventSchema),
});

type NavigationActions = {
  resetForPersona: (personaId: string | null) => void;
  setDraftOverride: (
    input: DraftOverrideInput,
    actorPersonaId: string,
  ) => NavigationResult<NavigationConfig>;
  publishNavigationDraft: (
    input: PublishNavigationInput,
    actorPersonaId: string,
  ) => NavigationResult<NavigationConfig>;
  resetNavigationConfig: (
    input: ResetNavigationInput,
    actorPersonaId: string,
  ) => NavigationResult<NavigationConfig>;
  syncPublishedFromStorage: (value: unknown) => void;
  clear: () => void;
};

export type NavigationStore = NavigationState & NavigationActions;
export type NavigationStoreApi = ReturnType<typeof createNavigationStore>;

function cloneConfig(config: NavigationConfig): NavigationConfig {
  const copy: Record<string, PresentationOverride> = {};
  for (const [routeId, override] of Object.entries(config)) {
    copy[routeId] = {
      ...override,
      ...(override.label ? { label: { ...override.label } } : {}),
    };
  }
  return copy;
}

function initialNavigationState(): NavigationState {
  return {
    version: NAVIGATION_STORAGE_VERSION,
    published: {},
    draft: {},
    activity: [],
    personaId: null,
    notice: null,
  };
}

function failure(
  code: NavigationError["code"],
  messageKey: string,
  fieldErrors?: Record<string, string[]>,
): NavigationFailure {
  return { ok: false, error: { code, messageKey, fieldErrors } };
}

function fieldErrors(error: z.ZodError): Record<string, string[]> {
  return z.flattenError(error).fieldErrors as Record<string, string[]>;
}

function canEditNavigation(personaId: string | null | undefined): boolean {
  const role = roleKeyForContentPersona(personaId);
  return role === "super_admin" || role === "platform_admin";
}

/** Display-only prototype gate; the active persona must also own the editor state. */
export function guardNavigationAction(
  state: NavigationState,
  actorPersonaId: string,
  action: NavigationActionId,
): NavigationFailure | null {
  void action;
  if (!canEditNavigation(actorPersonaId) || state.personaId !== actorPersonaId) {
    return failure("forbidden", "Navigation.editor.personaDenied");
  }
  return null;
}

function nextEventId(state: NavigationState): string {
  const marker = "nav-event-local-";
  const highest = state.activity.reduce((current, event) => {
    if (!event.id.startsWith(marker)) return current;
    const suffix = Number(event.id.slice(marker.length));
    return Number.isSafeInteger(suffix) ? Math.max(current, suffix) : current;
  }, 0);
  return `${marker}${highest + 1}`;
}

function appendEvent(
  state: NavigationState,
  action: NavigationEvent["action"],
  actorPersonaId: string,
  reason: string,
  reasonCode: NavigationEvent["reasonCode"],
): NavigationEvent[] {
  const event: NavigationEvent = {
    id: nextEventId(state),
    actorPersonaId,
    action,
    routeId: null,
    reason,
    reasonCode,
    at: FIXED_TIME_LABEL,
  };
  return [...state.activity, event].slice(-NAVIGATION_ACTIVITY_LIMIT);
}

function browserStateStorage(): StateStorage {
  return {
    getItem: (name) => (typeof window === "undefined" ? null : window.localStorage.getItem(name)),
    setItem: (name, value) => {
      if (typeof window !== "undefined") window.localStorage.setItem(name, value);
    },
    removeItem: (name) => {
      if (typeof window !== "undefined") window.localStorage.removeItem(name);
    },
  };
}

export function createNavigationStore(options: { storage?: StateStorage } = {}) {
  const sourceStorage = options.storage ?? browserStateStorage();
  let storageFailed = false;

  const adapter: StateStorage = {
    getItem: (name) => {
      try {
        return sourceStorage.getItem(name);
      } catch {
        storageFailed = true;
        return null;
      }
    },
    setItem: (name, value) => {
      try {
        sourceStorage.setItem(name, value);
      } catch {
        storageFailed = true;
      }
    },
    removeItem: (name) => {
      try {
        sourceStorage.removeItem(name);
      } catch {
        storageFailed = true;
      }
    },
  };

  function normalizeState(persisted: unknown): NavigationState {
    const base = initialNavigationState();
    const parsed = storedStateSchema.safeParse(persisted);
    if (!parsed.success) {
      return { ...base, notice: storageFailed ? STORAGE_NOTICE : INVALID_NOTICE };
    }
    const sanitized = sanitizeNavigationConfig(parsed.data.published, navigationRegistry);
    return {
      ...base,
      version: parsed.data.version,
      published: sanitized.config,
      activity: parsed.data.activity.slice(-NAVIGATION_ACTIVITY_LIMIT),
      notice: storageFailed ? STORAGE_NOTICE : sanitized.invalid ? INVALID_NOTICE : null,
    };
  }

  return createStore<NavigationStore>()(
    persist<NavigationStore, [], [], NavigationPersistedState>(
      (set, get) => ({
        ...initialNavigationState(),

        resetForPersona: (personaId) => {
          const editorPersonaId = canEditNavigation(personaId) ? personaId : null;
          set((state) => ({
            personaId: editorPersonaId,
            draft: cloneConfig(state.published),
            notice: storageFailed ? STORAGE_NOTICE : state.notice,
          }));
        },

        setDraftOverride: (input, actorPersonaId) => {
          const state = get();
          const blocked = guardNavigationAction(state, actorPersonaId, "edit_navigation_draft");
          if (blocked) return blocked;
          const entry = navigationRegistry.find((item) => item.routeId === input.routeId);
          if (!entry) return failure("not_found", "Navigation.editor.invalidConfig");
          if (input.override === null) {
            const draft = { ...state.draft };
            delete draft[input.routeId];
            set({ draft });
            return { ok: true, data: draft };
          }
          const parsed = presentationOverrideSchema.safeParse(input.override);
          if (!parsed.success) {
            return failure("invalid", "Navigation.editor.invalidConfig", fieldErrors(parsed.error));
          }
          if (
            parsed.data.enabled !== undefined &&
            entry.lockedPresentationFields.includes("enabled") &&
            parsed.data.enabled !== entry.defaultEnabled
          ) {
            return failure("locked", "Navigation.editor.locked");
          }
          if (
            parsed.data.group !== undefined &&
            !isNavigationGroupInArea(entry.area, parsed.data.group)
          ) {
            return failure("invalid", "Navigation.editor.invalidConfig", {
              group: ["Navigation.editor.invalidConfig"],
            });
          }
          const draft = { ...state.draft, [input.routeId]: parsed.data };
          set({ draft });
          return { ok: true, data: draft };
        },

        publishNavigationDraft: (input, actorPersonaId) => {
          const state = get();
          const blocked = guardNavigationAction(state, actorPersonaId, "publish_navigation_draft");
          if (blocked) return blocked;
          const parsedReason = reasonSchema.safeParse(input);
          if (!parsedReason.success) {
            return failure("invalid", "Navigation.editor.reasonPlaceholder", fieldErrors(parsedReason.error));
          }
          const validation = validateNavigationConfig(input.draft, navigationRegistry);
          if (!validation.success) {
            const fieldErrorsResult: Record<string, string[]> = {};
            for (const issue of validation.issues) {
              const routeId = issue.split(":", 1)[0] || "config";
              fieldErrorsResult[routeId] = [...(fieldErrorsResult[routeId] ?? []), issue];
            }
            return failure("invalid", "Navigation.editor.invalidConfig", fieldErrorsResult);
          }

          const published = cloneConfig(validation.config);
          set({
            published,
            draft: cloneConfig(published),
            activity: appendEvent(
              state,
              "publish",
              actorPersonaId,
              parsedReason.data.reason,
              parsedReason.data.reasonCode,
            ),
          });
          if (storageFailed) set({ notice: STORAGE_NOTICE });
          publishNavigationConfig(published);
          return { ok: true, data: published };
        },

        resetNavigationConfig: (input, actorPersonaId) => {
          const state = get();
          const blocked = guardNavigationAction(state, actorPersonaId, "reset_navigation_config");
          if (blocked) return blocked;
          const parsedReason = reasonSchema.safeParse(input);
          if (!parsedReason.success) {
            return failure("invalid", "Navigation.editor.reasonPlaceholder", fieldErrors(parsedReason.error));
          }
          const published: NavigationConfig = {};
          set({
            published,
            draft: {},
            activity: appendEvent(
              state,
              "reset",
              actorPersonaId,
              parsedReason.data.reason,
              parsedReason.data.reasonCode,
            ),
          });
          if (storageFailed) set({ notice: STORAGE_NOTICE });
          publishNavigationConfig(published);
          return { ok: true, data: published };
        },

        syncPublishedFromStorage: (value) => {
          let candidate: unknown = value;
          if (typeof value === "string") {
            try {
              candidate = JSON.parse(value);
            } catch {
              candidate = null;
            }
          }
          const parsed = storedStateSchema.safeParse(candidate);
          if (!parsed.success) {
            set({ notice: INVALID_NOTICE });
            publishNavigationConfig({});
            return;
          }
          const sanitized = sanitizeNavigationConfig(parsed.data.published, navigationRegistry);
          set({
            published: sanitized.config,
            notice: sanitized.invalid ? INVALID_NOTICE : null,
          });
          publishNavigationConfig(sanitized.config);
        },

        clear: () => {
          const base = initialNavigationState();
          set(base);
          publishNavigationConfig(base.published);
        },
      }),
      {
        name: NAVIGATION_STORAGE_KEY,
        version: NAVIGATION_STORAGE_VERSION,
        skipHydration: true,
        storage: createJSONStorage(() => adapter),
        partialize: (state): NavigationPersistedState => ({
          version: state.version,
          published: state.published,
          activity: state.activity,
        }),
        merge: (persisted, current) => {
          const normalized = normalizeState(persisted);
          const migratedNotice = (persisted as { notice?: NavigationNotice } | null)?.notice ?? null;
          return {
            ...current,
            ...normalized,
            notice: storageFailed ? STORAGE_NOTICE : normalized.notice ?? migratedNotice,
          };
        },
        migrate: () => ({ ...initialNavigationState(), notice: INVALID_NOTICE }),
      },
    ),
  );
}
