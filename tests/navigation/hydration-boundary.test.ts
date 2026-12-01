import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

function source(relativePath: string) {
  return readFileSync(new URL(relativePath, import.meta.url), "utf8");
}

describe("shell navigation hydration boundary", () => {
  test("AC-3 first client render returns the same deterministic baseline as the server fallback", () => {
    const hook = source("../../lib/navigation/use-shell-navigation.ts");
    const shell = source("../../components/navigation/ShellNavigation.tsx");

    assert.match(hook, /function subscribeToNothing\(\)/);
    assert.match(hook, /function getMountedClientSnapshot\(\) \{\s*return true;\s*\}/);
    assert.match(hook, /function getMountedServerSnapshot\(\) \{\s*return false;\s*\}/);
    assert.match(
      hook,
      /useSyncExternalStore\(\s*subscribeToNothing,\s*getMountedClientSnapshot,\s*getMountedServerSnapshot,\s*\)/,
    );
    assert.match(hook, /const liveNavigation = useMemo\(/);
    assert.match(hook, /return mounted \? liveNavigation : baseline;/);
    assert.match(shell, /baseline=\{baseline\}/);
  });
});
