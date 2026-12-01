import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import type { StateStorage } from "zustand/middleware";

import {
  getNavigationConfig,
  navigationConfigFromStorageValue,
  publishNavigationConfig,
} from "../../lib/navigation/bridge.ts";
import { createNavigationStore } from "../../lib/navigation/store.ts";
import { NAVIGATION_STORAGE_KEY, NAVIGATION_STORAGE_VERSION } from "../../lib/navigation/store-types.ts";
import type { NavigationConfig } from "../../lib/navigation/types.ts";

const adminPersona = "persona-platform-admin";
const catalogPersona = "persona-platform-catalog";

type MemoryStorage = StateStorage & { raw: () => string | null };

function memoryStorage(seed?: string): MemoryStorage {
  const map = new Map<string, string>();
  if (seed) map.set(NAVIGATION_STORAGE_KEY, seed);
  return {
    getItem: (name) => map.get(name) ?? null,
    setItem: (name, value) => {
      map.set(name, value);
    },
    removeItem: (name) => {
      map.delete(name);
    },
    raw: () => map.get(NAVIGATION_STORAGE_KEY) ?? null,
  };
}

function payload(published: NavigationConfig): string {
  return JSON.stringify({
    state: {
      version: NAVIGATION_STORAGE_VERSION,
      published,
      activity: [],
    },
    version: NAVIGATION_STORAGE_VERSION,
  });
}

async function readyStore(storage: StateStorage = memoryStorage()) {
  const store = createNavigationStore({ storage });
  await store.persist.rehydrate();
  publishNavigationConfig(store.getState().published);
  store.getState().resetForPersona(adminPersona);
  return store;
}

describe("navigation config store", () => {
  beforeEach(() => {
    publishNavigationConfig({});
  });

  test("publishes a validated full snapshot with one reasoned activity event", async () => {
    const store = await readyStore();
    const draft: NavigationConfig = {
      "storefront-shop": {
        label: { kind: "literal", en: "Browse all", bn: "সব দেখুন" },
        order: 4,
        group: "categories",
        icon: "shield",
      },
    };

    const result = store.getState().publishNavigationDraft({
      draft,
      reason: "Review copy for launch",
      reasonCode: "bulk_publish",
    }, adminPersona);

    assert.equal(result.ok, true);
    assert.deepEqual(store.getState().published, draft);
    assert.deepEqual(store.getState().draft, draft);
    assert.deepEqual(store.getState().activity, [
      {
        id: "nav-event-local-1",
        actorPersonaId: adminPersona,
        action: "publish",
        routeId: null,
        reason: "Review copy for launch",
        reasonCode: "bulk_publish",
        at: "Prototype · fixed time",
      },
    ]);
    assert.deepEqual(getNavigationConfig(), draft);
  });

  test("editor persona reset seeds the in-memory draft from published config", async () => {
    const seed = payload({ "storefront-shop": { order: 1 } });
    const store = await readyStore(memoryStorage(seed));
    assert.deepEqual(store.getState().draft, { "storefront-shop": { order: 1 } });
  });

  test("rejects a forbidden persona, unknown routes and locked public fields", async () => {
    const store = await readyStore();

    const forbidden = store.getState().publishNavigationDraft({
      draft: {},
      reason: "Not allowed",
      reasonCode: "bulk_publish",
    }, catalogPersona);
    assert.deepEqual(forbidden.ok, false);
    if (!forbidden.ok) assert.equal(forbidden.error.code, "forbidden");

    const unknown = store.getState().publishNavigationDraft({
      draft: { "route-that-does-not-exist": { enabled: false } },
      reason: "Add a new destination",
      reasonCode: "bulk_publish",
    }, adminPersona);
    assert.equal(unknown.ok, false);

    const locked = store.getState().publishNavigationDraft({
      draft: { "footer-shop": { enabled: false } },
      reason: "Hide a public link",
      reasonCode: "visibility_update",
    }, adminPersona);
    assert.equal(locked.ok, false);
    if (!locked.ok) assert.equal(locked.error.code, "invalid");
    assert.deepEqual(store.getState().published, {});
  });

  test("requires a reason and uses the draft override editor gate", async () => {
    const store = await readyStore();
    const missingReason = store.getState().publishNavigationDraft({
      draft: {},
      reason: "   ",
      reasonCode: "bulk_publish",
    }, adminPersona);
    assert.equal(missingReason.ok, false);

    const forbiddenDraft = store.getState().setDraftOverride({
      routeId: "storefront-shop",
      override: { order: 2 },
    }, catalogPersona);
    assert.equal(forbiddenDraft.ok, false);

    const edited = store.getState().setDraftOverride({
      routeId: "storefront-shop",
      override: { order: 2 },
    }, adminPersona);
    assert.equal(edited.ok, true);
    assert.equal(store.getState().draft["storefront-shop"]?.order, 2);

    const removed = store.getState().setDraftOverride({
      routeId: "storefront-shop",
      override: null,
    }, adminPersona);
    assert.equal(removed.ok, true);
    assert.deepEqual(store.getState().draft, {});
  });

  test("reset clears published config and draft with a global event", async () => {
    const store = await readyStore();
    const draft: NavigationConfig = {
      "storefront-shop": { label: { kind: "literal", en: "Shop", bn: "দোকান" } },
    };
    assert.equal(store.getState().publishNavigationDraft({
      draft,
      reason: "Bilingual label",
      reasonCode: "label_update",
    }, adminPersona).ok, true);

    const result = store.getState().resetNavigationConfig({
      reason: "Restore launch baseline",
      reasonCode: "reset_defaults",
    }, adminPersona);

    assert.equal(result.ok, true);
    assert.deepEqual(store.getState().published, {});
    assert.deepEqual(store.getState().draft, {});
    assert.equal(store.getState().activity.at(-1)?.action, "reset");
    assert.equal(store.getState().activity.at(-1)?.routeId, null);
    assert.deepEqual(getNavigationConfig(), {});
  });

  test("structural mismatch discards the whole payload; entry failures fall back per entry", async () => {
    const badVersion = memoryStorage(JSON.stringify({ state: { version: 99, published: {} }, version: 99 }));
    const discarded = await readyStore(badVersion);
    assert.deepEqual(discarded.getState().published, {});
    assert.equal(discarded.getState().notice?.kind, "invalid");

    const mixed = memoryStorage(payload({
      "storefront-shop": { label: { kind: "literal", en: "Shop", bn: "দোকান" } },
      "footer-shop": { enabled: false },
      "storefront-cart": { group: "selling" },
      "missing-route": { enabled: false },
    }));
    const kept = await readyStore(mixed);
    assert.deepEqual(Object.keys(kept.getState().published), ["storefront-shop"]);
    assert.equal(kept.getState().notice?.kind, "invalid");
    assert.deepEqual(getNavigationConfig(), {
      "storefront-shop": { label: { kind: "literal", en: "Shop", bn: "দোকান" } },
    });
  });

  test("storage failure keeps the previous persisted state and reports a notice", async () => {
    const storage = memoryStorage(payload({
      "storefront-shop": { order: 1 },
    }));
    const store = await readyStore(storage);
    const before = storage.raw();
    let failWrites = false;
    const originalSetItem = storage.setItem;
    storage.setItem = (name, value) => {
      if (failWrites) throw new Error("storage unavailable");
      originalSetItem(name, value);
    };
    failWrites = true;

    const result = store.getState().publishNavigationDraft({
      draft: { "storefront-shop": { order: 9 } },
      reason: "Reorder",
      reasonCode: "order_update",
    }, adminPersona);

    assert.equal(result.ok, true);
    assert.equal(storage.raw(), before);
    assert.equal(store.getState().notice?.kind, "storage");
    assert.equal(store.getState().published["storefront-shop"]?.order, 9);
  });

  test("cross-tab parsing drops invalid entries without touching valid ones", () => {
    const parsed = navigationConfigFromStorageValue(payload({
      "storefront-shop": { order: 3 },
      "footer-shop": { enabled: false },
    }));
    assert.equal(parsed.invalid, true);
    assert.deepEqual(parsed.config, { "storefront-shop": { order: 3 } });

    const broken = navigationConfigFromStorageValue("not-json");
    assert.equal(broken.invalid, true);
    assert.deepEqual(broken.config, {});
  });
});
