/**
 * Contract tests for spec 0020 shared primitives. The node runner strips
 * TypeScript but does not execute JSX, so these tests lock the public import
 * contract, the accessibility hooks and the token backed source shapes that
 * callers rely on. Render level behavior stays with /check verify.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { findRawDesignValues } from "../eslint/no-raw-design-values.mjs";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const primitivesDir = new URL("../components/storefront/primitives/", import.meta.url);

const REQUIRED_EXPORTS = [
  "PageContainer",
  "PageHeader",
  "Section",
  "CardShell",
  "CardHeader",
  "CardContent",
  "Stack",
  "ResponsiveGrid",
  "ListShell",
  "ListItem",
  "DetailShell",
  "FormField",
  "InlineHint",
  "LoadingState",
  "EmptyState",
  "ErrorState",
  "SuccessState",
] as const;

function read(relativePath: string): string {
  return readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");
}

function sorted(values: Iterable<string>): string[] {
  return [...values].sort();
}

function findTokenFiles(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "generated") found.push(...findTokenFiles(path));
      continue;
    }
    if (/token/i.test(entry.name) && /\.(ts|tsx|json)$/.test(entry.name)) {
      found.push(relative(repoRoot, path).replaceAll("\\", "/"));
    }
  }
  return found;
}

describe("shared primitive contracts", () => {
  test("covers AC-4 the barrel exports the full shared contract from real modules", () => {
    const barrel = read("components/storefront/primitives/index.ts");
    const exported = new Set<string>();

    for (const match of barrel.matchAll(/export \{([^}]+)\} from "\.\/(.+)";/g)) {
      const file = match[2];
      const moduleSource = read(`components/storefront/primitives/${file}.tsx`);
      for (const rawName of match[1].split(",")) {
        const name = rawName.trim();
        assert.match(moduleSource, new RegExp(`export function ${name}\\(`), `${name} missing from ${file}`);
        exported.add(name);
      }
    }

    assert.deepEqual(sorted(exported), sorted(REQUIRED_EXPORTS));
  });

  test("covers AC-4 the old state paths stay thin aliases to the barrel", () => {
    const aliases = [
      {
        path: "components/storefront/states/StateBlocks.tsx",
        names: ["LoadingState", "EmptyState", "ErrorState", "SuccessState"],
      },
      {
        path: "components/storefront/states/FormFeedback.tsx",
        names: ["FormField", "InlineHint"],
      },
    ];

    for (const alias of aliases) {
      const source = read(alias.path).trim();
      assert.equal(source.split(/\r?\n/).length, 1, `${alias.path} must stay a one line alias`);
      assert.match(source, /^export \{/);
      assert.match(source, /from "@\/components\/storefront\/primitives";$/);
      assert.equal(source.includes('"use client"'), false);
      for (const name of alias.names) {
        assert.ok(source.includes(name), `${name} missing from ${alias.path}`);
      }
    }
  });

  test("covers AC-7 primitives stay server rendered by default", () => {
    const entries = readdirSync(primitivesDir, { withFileTypes: true }).filter(
      (entry) => entry.isFile() && /\.(ts|tsx)$/.test(entry.name),
    );
    assert.ok(entries.length >= 7);

    for (const entry of entries) {
      const source = readFileSync(new URL(entry.name, primitivesDir), "utf8");
      assert.equal(source.includes('"use client"'), false, `${entry.name} added client JavaScript`);
    }
  });

  test("covers AC-1 no TypeScript or JSON token file became a second source", () => {
    const tokenFiles = ["app", "components", "lib"]
      .flatMap((dir) => findTokenFiles(join(repoRoot, dir)))
      .sort();
    assert.deepEqual(tokenFiles, []);
  });

  test("covers AC-4 primitives contain no raw design values", () => {
    const entries = readdirSync(primitivesDir, { withFileTypes: true }).filter(
      (entry) => entry.isFile() && /\.(ts|tsx)$/.test(entry.name),
    );

    for (const entry of entries) {
      const source = readFileSync(new URL(entry.name, primitivesDir), "utf8");
      assert.deepEqual(
        findRawDesignValues(source, `components/storefront/primitives/${entry.name}`),
        [],
        `${entry.name} introduced a raw design value`,
      );
    }
  });

  test("covers AC-4 form primitives associate labels and announce errors with token colors", () => {
    const source = read("components/storefront/primitives/FormFeedback.tsx");
    for (const snippet of [
      "label: string",
      "htmlFor: string",
      "<label htmlFor={htmlFor}",
      "aria-describedby",
      "id={`${htmlFor}-help`}",
      "id={`${htmlFor}-error`}",
      'role="alert"',
      "!error && success",
      "text-muted-foreground",
      "text-destructive",
      "text-success",
      'tone?: "muted" | "error" | "success"',
    ]) {
      assert.ok(source.includes(snippet), `FormFeedback lost ${snippet}`);
    }
    assert.equal(source.includes("data-describedby"), false, "FormFeedback should not use data-describedby");
  });

  test("covers AC-4 feedback primitives expose live regions and token backed state styles", () => {
    const source = read("components/storefront/primitives/Feedback.tsx");
    for (const snippet of [
      "title: string",
      "message?: string",
      "retryLabel?: string",
      'aria-busy="true"',
      'aria-live="polite"',
      'role="alert"',
      "bg-muted",
      "border-destructive/30",
      "bg-success-surface",
      "text-success",
      "text-muted-foreground",
    ]) {
      assert.ok(source.includes(snippet), `Feedback lost ${snippet}`);
    }
  });

  test("covers AC-4 shared surfaces use semantic card and spacing utilities", () => {
    const source = read("components/storefront/primitives/Surface.tsx");
    for (const snippet of ["rounded-2xl", "bg-card", "text-card-foreground", "shadow-sm", "divide-y", "gap-4"]) {
      assert.ok(source.includes(snippet), `Surface lost ${snippet}`);
    }
  });
});
