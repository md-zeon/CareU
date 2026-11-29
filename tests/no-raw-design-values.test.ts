/**
 * Fixture tests for spec 0020. They drive the local rule through ESLint's
 * Linter API so the token standard has a permanent regression test, not just
 * a lint run on today's tree.
 */
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { Linter } from "eslint";
import { findRawDesignValues, legacyBaseline, rule } from "../eslint/no-raw-design-values.mjs";

const config: Linter.Config[] = [
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { careu: { rules: { "no-raw-design-values": rule } } },
    rules: { "careu/no-raw-design-values": "error" },
  },
];

function lint(source: string, filename: string) {
  return new Linter().verify(source, config, { filename });
}

const MIGRATED_FILE = "components/storefront/home/HomeHero.tsx";
const BASELINE_FILE = "components/admin/AdminCharts.tsx";
const THEME_PREVIEW_FILE = "components/admin/content/ContentThemeView.tsx";

describe("no-raw-design-values rule fixtures", () => {
  const failures = [
    ["text-[11px]", "text-micro"],
    ["tracking-[0.14em]", "tracking-label"],
    ["border-emerald-500/30", "semantic color token"],
    ["p-[13px]", "Tailwind v4 scale utility"],
    ["rounded-[3px]", "rounded-lg"],
    ["shadow-[0_4px_12px_rgba(0,0,0,0.2)]", "shadow-overlay"],
  ] as const;

  for (const [value, hint] of failures) {
    test(`${value} fails with an actionable token hint`, () => {
      const messages = lint(`const className = "${value}";`, MIGRATED_FILE);
      assert.ok(
        messages.some((message) => message.message.includes(hint)),
        `expected a hint containing "${hint}", received ${JSON.stringify(messages)}`,
      );
    });
  }

  test("min-w structural exception passes", () => {
    assert.deepEqual(lint('const className = "min-w-[56rem]";', MIGRATED_FILE), []);
  });

  test("a frozen baseline file passes while it is listed", () => {
    assert.equal(legacyBaseline.has(BASELINE_FILE), true);
    assert.deepEqual(lint('const className = "text-[11px]";', BASELINE_FILE), []);
  });

  test("the same raw value fails in a non baseline file", () => {
    const messages = lint('const className = "text-[11px]";', MIGRATED_FILE);
    assert.ok(messages.length > 0);
    assert.ok(messages.every((message) => message.ruleId === "careu/no-raw-design-values"));
  });

  test("theme preview fallback passes only in the scoped preview file", () => {
    const source = 'const className = "bg-[var(--card,#fff)]";';
    assert.deepEqual(lint(source, THEME_PREVIEW_FILE), []);
    const messages = lint(source, "components/admin/content/ContentSiteView.tsx");
    assert.ok(messages.some((message) => message.message.includes("semantic color token")));
  });

  test("shared base and customer home to confirmation are clear of the baseline", () => {
    for (const file of [
      "components/storefront/home/HomeHero.tsx",
      "components/storefront/cart/CartView.tsx",
      "components/storefront/checkout/CheckoutView.tsx",
      "components/storefront/product/ProductDetailView.tsx",
      THEME_PREVIEW_FILE,
    ]) {
      assert.equal(legacyBaseline.has(file), false, `${file} must not be in the legacy baseline`);
    }
  });

  test("covers AC-5 palette classes are reported in strings and template literals", () => {
    const literal = lint('const className = "bg-slate-900";', MIGRATED_FILE);
    assert.equal(literal.length, 1);
    assert.equal(literal[0]?.ruleId, "careu/no-raw-design-values");
    assert.ok(literal[0]?.message.includes("semantic color token"));

    const opacity = lint('const className = "bg-white/60";', MIGRATED_FILE);
    assert.equal(opacity.length, 1);
    assert.ok(opacity[0]?.message.includes("semantic color token"));

    const template = lint("const className = `border-emerald-500/30`;", MIGRATED_FILE);
    assert.equal(template.length, 1);
    assert.ok(template[0]?.message.includes("semantic color token"));
  });

  test("covers AC-5 documented structural exceptions pass and an ordinary spacing literal fails", () => {
    for (const value of [
      "min-w-[56rem]",
      "w-[min(100%,32rem)]",
      "h-[min(20rem,50vh)]",
      "min-h-[100vh]",
      "top-[calc(50%-1rem)]",
    ]) {
      assert.deepEqual(lint(`const className = "${value}";`, MIGRATED_FILE), [], value);
    }

    const messages = lint('const className = "mt-[13px]";', MIGRATED_FILE);
    assert.ok(messages.some((message) => message.message.includes("Tailwind v4 scale utility")));
  });

  test("covers AC-5 the theme preview exception accepts only var based fallbacks", () => {
    assert.deepEqual(lint('const className = "bg-[var(--card,#fff)]";', THEME_PREVIEW_FILE), []);
    const messages = lint('const className = "bg-[#fff]";', THEME_PREVIEW_FILE);
    assert.ok(messages.some((message) => message.message.includes("semantic color token")));
  });

  test("covers AC-5 baseline matching works for absolute and Windows style filenames", () => {
    const source = 'const className = "text-[11px]";';
    const absolute = `${process.cwd()}/components/admin/AdminCharts.tsx`;
    const windows = `${process.cwd()}\\components\\admin\\AdminCharts.tsx`;

    assert.deepEqual(findRawDesignValues(source, absolute), []);
    assert.deepEqual(findRawDesignValues(source, windows), []);

    const feature = `${process.cwd()}/components/storefront/home/HomeHero.tsx`;
    assert.equal(findRawDesignValues(source, feature).length, 1);
  });

  test("covers AC-5 raw values are detected anywhere in a space separated class list", () => {
    const source =
      'const className = "text-[11px] p-[13px] rounded-[3px] shadow-[0_0_0_1px_#000] bg-emerald-500";';
    const families = [...new Set(findRawDesignValues(source, MIGRATED_FILE).map((issue) => issue.family))].sort();
    assert.deepEqual(families, ["color", "radius", "shadow", "spacing", "type"]);
  });

  test("covers AC-5 the frozen baseline keeps only account, seller and admin surfaces", () => {
    const source = readFileSync(new URL("../eslint/no-raw-design-values.mjs", import.meta.url), "utf8");

    assert.equal(legacyBaseline.size, 14);
    assert.equal((source.match(/\/\/ Surface:/g) ?? []).length, 7);
    assert.equal((source.match(/expiry:/g) ?? []).length, 7);

    for (const file of legacyBaseline) {
      assert.match(file, /^components\/(admin|seller|storefront\/account)\//, file);
      assert.equal(/components\/storefront\/(home|cart|checkout|product)\//.test(file), false, file);
    }
  });

  test("covers AC-5 the lint rule is registered for feature files only", () => {
    const config = readFileSync(new URL("../eslint.config.mjs", import.meta.url), "utf8");
    for (const snippet of [
      '"app/[[]locale[]]/**/*.{ts,tsx}"',
      '"components/storefront/**/*.{ts,tsx}"',
      '"components/seller/**/*.{ts,tsx}"',
      '"components/admin/**/*.{ts,tsx}"',
      'ignores: ["components/storefront/primitives/**", "components/ui/**"]',
      '"careu/no-raw-design-values": "error"',
    ]) {
      assert.ok(config.includes(snippet), `missing config snippet ${snippet}`);
    }
  });

  test("covers AC-5 additional raw value forms are caught", () => {
    const failures: Array<[string, string]> = [
      ["leading-[20px]", "Tailwind v4 scale utility"],
      ["drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)]", "shadow-overlay"],
      ["border-t-emerald-500/30", "semantic color token"],
      ["border-l-[2px]", "Tailwind v4 scale utility"],
      ["ring-offset-[2px]", "Tailwind v4 scale utility"],
      ["ring-offset-blue-500", "semantic color token"],
      ["accent-[#fff]", "semantic color token"],
      ["caret-[#fff]", "semantic color token"],
      ["scroll-mt-[10px]", "Tailwind v4 scale utility"],
      ["scroll-pb-[10px]", "Tailwind v4 scale utility"],
      ["translate-x-[10px]", "Tailwind v4 scale utility"],
      ["border-[2px]", "Tailwind v4 scale utility"],
      ["outline-[2px]", "Tailwind v4 scale utility"],
    ];

    for (const [value, hint] of failures) {
      const messages = lint(`const className = "${value}";`, MIGRATED_FILE);
      assert.ok(
        messages.some((message) => message.message.includes(hint)),
        `expected ${value} to fail with hint "${hint}", received ${JSON.stringify(messages)}`,
      );
    }
  });
});
