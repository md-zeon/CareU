/** Hydration contract for the persisted prototype persona session. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

function source(relativePath: string): string {
  return readFileSync(new URL(relativePath, import.meta.url), "utf8");
}

describe("prototype session hydration boundary", () => {
  test("the server snapshot stays the deterministic default persona", () => {
    const session = source("../lib/prototype/session.tsx");

    assert.match(session, /useSyncExternalStore/);
    assert.match(
      session,
      /function getServerSessionSnapshot\(\): PrototypeSession \{\s*return defaultPrototypeSession;\s*\}/,
    );
    assert.match(
      session,
      /useSyncExternalStore\(\s*subscribeToSession,\s*getClientSessionSnapshot,\s*getServerSessionSnapshot,\s*\)/,
    );
  });

  test("the provider does not read localStorage during the initial effect render", () => {
    const session = source("../lib/prototype/session.tsx");

    assert.equal(session.includes("useEffect"), false);
    assert.equal(session.includes("useState"), false);
    assert.match(session, /function getClientSessionSnapshot\(\)/);
    assert.match(session, /window\.addEventListener\("storage"/);
    assert.match(session, /window\.dispatchEvent\(new Event\(PROTOTYPE_SESSION_EVENT\)\)/);
  });

  test("the mounted flag is available as a boundary-local server snapshot", () => {
    const session = source("../lib/prototype/session.tsx");

    assert.match(session, /export function usePrototypeMounted\(\): boolean \{/);
    assert.match(session, /function getServerMountedSnapshot\(\) \{\s*return false;\s*\}/);
    assert.match(
      session,
      /useSyncExternalStore\(subscribeToNothing, getClientMountedSnapshot, getServerMountedSnapshot\)/,
    );
  });

  test("the prototype gate renders the deterministic gate until its own boundary is mounted", () => {
    const gate = source("../components/prototype/PrototypeGate.tsx");

    assert.match(gate, /usePrototypeMounted\(\)/);
    assert.match(gate, /const allowed = !mounted\s+\? !requiresSignIn\s+:/);
  });
});
