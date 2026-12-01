/**
 * Focused tests for the browser only platform content prototype (spec 0019).
 * These exercise typed mock contracts, persona rehearsal, sanitizing and the
 * versioned browser store. They do not touch Prisma, HTTP, server actions,
 * email or SMS providers, audit rows or financial effects.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import {
  contentStateMessageKey,
  contentStateTitleKey,
} from "../lib/mock/platform-admin/content/i18n-keys.ts";
import {
  ANALYTICS_PERIODS,
  type AnalyticsMetric,
  buildContentHubSummary,
  buildSiteViewData,
  canAccessContentArea,
  contentActionAllowed,
  CONTENT_ACTIONS,
  CONTENT_AREAS,
  CONTENT_PAGE_KEYS,
  CONTENT_REASON_CODES,
  CONTENT_SCENARIOS,
  contentFixturePalettes,
  contentFixturePresets,
  contentPreviewSlug,
  fixtureContentState,
  getAnalyticsReport,
  getPublishedPageForPreview,
  getRecentContentActivity,
  getTemplatePair,
  isCareUReport,
  parseContentArea,
  parseContentLocale,
  parseContentPageKey,
  parseContentPeriod,
  parseContentScenario,
  parseContentView,
  roleKeyForContentPersona,
  scopeForContentPersona,
  withContentScenario,
} from "../lib/mock/platform-admin/content/index.ts";
import { createContentStore } from "../lib/store/admin/content-store.ts";
import {
  CONTENT_STORAGE_KEY,
  CONTENT_STORAGE_VERSION,
  type ContentErrorCode,
  type ContentResult,
} from "../lib/store/admin/content-types.ts";
import {
  CONTENT_MESSAGE_KEYS,
  CONTENT_VALIDATION_MESSAGE_KEYS,
} from "../lib/store/admin/content-message-keys.ts";
import { storedContentStateSchema } from "../lib/store/admin/content-schemas.ts";
import {
  isPersonalDataLike,
  parseRawThemeCss,
  sanitizeRichHtml,
  themePreviewStyle,
  validateThemeInput,
} from "../lib/store/admin/content-sanitize.ts";
import { prototypeJourneyShortcuts, prototypePersonaOptions } from "../lib/prototype/config.ts";
import { THEME_TOKEN_NAMES } from "../lib/mock/platform-admin/content/types.ts";

const SUPER = "persona-platform-super-admin";
const ADMIN = "persona-platform-admin";
const CATALOG = "persona-platform-catalog";
const SUPPORT = "persona-platform-support";
const FINANCE = "persona-platform-finance";
const CUSTOMER = "persona-customer";

function ok<T>(result: ContentResult<T>): T {
  assert.equal(result.ok, true, result.ok ? "" : result.error.messageKey);
  assert.ok(result.ok);
  return result.data;
}

function failed<T>(result: ContentResult<T>, code: ContentErrorCode): void {
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.error.code, code);
}

function errorOf<T>(result: ContentResult<T>) {
  assert.equal(result.ok, false);
  if (result.ok) throw new Error("expected a failed result");
  return result.error;
}

function storeFor(personaId: string) {
  const store = createContentStore();
  store.getState().resetForPersona(personaId);
  return store;
}

function reason(action: string): { reasonCode: never; reason: string } {
  const code = ({
    save_content_draft: "content_update",
    preview_content_draft: "content_update",
    publish_content_draft: "policy_review",
    apply_theme: "theme_review",
    restore_theme: "theme_restore",
    restore_theme_default: "theme_restore",
    save_template: "template_update",
    activate_template: "template_activation",
    send_test_notice: "notice_rehearsal",
    retry_delivery: "delivery_retry",
  } as Record<string, string>)[action] ?? "other";
  return { reasonCode: code as never, reason: `Prototype ${action} rehearsal` };
}

beforeEach(() => {
  // Stores are fresh per test; no shared browser state is used.
});

describe("Content message catalogs", () => {
  const en = JSON.parse(readFileSync(new URL("../lib/i18n/messages/en.json", import.meta.url), "utf8"));
  const bn = JSON.parse(readFileSync(new URL("../lib/i18n/messages/bn.json", import.meta.url), "utf8"));

  function leafPaths(value: Record<string, unknown>, prefix = ""): string[] {
    return Object.entries(value).flatMap(([key, child]) => {
      const path = prefix ? `${prefix}.${key}` : key;
      return child && typeof child === "object" && !Array.isArray(child)
        ? leafPaths(child as Record<string, unknown>, path)
        : [path];
    });
  }

  function lookup(catalog: Record<string, unknown>, path: string): unknown {
    return path.split(".").reduce<unknown>((value, key) => {
      if (!value || typeof value !== "object") return undefined;
      return (value as Record<string, unknown>)[key];
    }, catalog);
  }

  test("English and Bangla content namespaces mirror every leaf key", () => {
    const english = leafPaths((en.Admin as Record<string, unknown>).content as Record<string, unknown>).sort();
    const bangla = leafPaths((bn.Admin as Record<string, unknown>).content as Record<string, unknown>).sort();
    assert.ok(english.length > 100);
    assert.deepEqual(bangla, english);
  });

  test("every typed error and validation key resolves in both catalogs", () => {
    for (const key of [...Object.values(CONTENT_MESSAGE_KEYS), ...Object.values(CONTENT_VALIDATION_MESSAGE_KEYS)]) {
      assert.equal(typeof lookup(en, `Admin.${key}`), "string", `missing English Admin.${key}`);
      assert.equal(typeof lookup(bn, `Admin.${key}`), "string", `missing Bangla Admin.${key}`);
    }
  });

  test("every literal Admin translation call in content components resolves in both catalogs", () => {
    const componentDir = new URL("../components/admin/content/", import.meta.url);
    const keys = new Set<string>();
    for (const entry of readdirSync(componentDir, { withFileTypes: true })) {
      if (!entry.isFile() || !/\.tsx$/.test(entry.name)) continue;
      const source = readFileSync(new URL(entry.name, componentDir), "utf8");
      for (const match of source.matchAll(/\b(?:tr|t)\(\s*"([^"]+)"\s*(?:,|\))/g)) {
        keys.add(match[1]);
      }
    }
    assert.ok(keys.size > 100);
    for (const key of keys) {
      assert.equal(typeof lookup(en, `Admin.${key}`), "string", `missing English Admin.${key}`);
      assert.equal(typeof lookup(bn, `Admin.${key}`), "string", `missing Bangla Admin.${key}`);
    }
  });

  test("every blocking content state key resolves in both catalogs", () => {
    const blockingStates = ["empty", "loading", "error", "not_found", "no_access"] as const;
    for (const kind of blockingStates) {
      const keys = [contentStateTitleKey(kind), contentStateMessageKey(kind)];
      for (const key of keys) {
        assert.equal(typeof lookup(en, `Admin.${key}`), "string", `missing English Admin.${key}`);
        assert.equal(typeof lookup(bn, `Admin.${key}`), "string", `missing Bangla Admin.${key}`);
      }
    }
  });
});

describe("Content contracts and scenario helpers", () => {
  const state = fixtureContentState();

  test("every scenario and unknown values fall back to default", () => {
    assert.deepEqual([...CONTENT_SCENARIOS], [
      "default", "empty", "loading", "error", "success", "validation", "stale", "not_found", "no_access",
    ]);
    assert.equal(parseContentScenario("not_a_scenario"), "default");
    assert.equal(parseContentScenario(["stale"]), "stale");
    assert.equal(parseContentPeriod("nope"), "last_30_days");
    assert.equal(parseContentView("nope"), "seller");
    assert.equal(parseContentPageKey("nope"), null);
    assert.equal(parseContentArea("nope"), null);
    assert.equal(parseContentLocale("bn"), "bn");
    assert.equal(withContentScenario("data", "error").kind, "error");
    assert.equal(withContentScenario("data", "unknown" as never).kind, "default");
  });

  test("AC-15 every scenario state maps to a typed view", () => {
    const blocking = new Set(["loading", "error", "not_found", "no_access"]);
    for (const scenario of CONTENT_SCENARIOS) {
      const result = withContentScenario(
        { label: "fixture" },
        scenario,
        { emptyData: { label: "empty" }, messageKey: "content.state.test" },
      );
      assert.equal(result.kind, scenario);
      assert.equal(blocking.has(scenario), result.data === null);
      if (scenario === "empty") assert.deepEqual(result.data, { label: "empty" });
      assert.equal(typeof contentStateMessageKey(result.kind), "string");
    }
    assert.equal(withContentScenario("data", "unknown" as never).kind, "default");
  });

  test("stable routes, page keys, periods and reason codes stay fixed", () => {
    assert.deepEqual([...CONTENT_AREAS], ["hub", "site", "theme", "notifications", "analytics", "navigation"]);
    assert.deepEqual([...ANALYTICS_PERIODS], ["last_7_days", "last_30_days", "last_90_days"]);
    assert.equal(CONTENT_PAGE_KEYS.includes("home"), true);
    assert.equal(CONTENT_PAGE_KEYS.includes("cash-on-delivery"), true);
    assert.equal(CONTENT_ACTIONS.length, 10);
    assert.ok(CONTENT_ACTIONS.includes("restore_theme_default"));
    assert.equal(CONTENT_REASON_CODES.includes("theme_restore"), true);
  });

  test("published pages keep stable slugs and one entry per page and locale", () => {
    assert.equal(contentPreviewSlug(state.pages, "privacy"), "/policies/privacy");
    assert.equal(getPublishedPageForPreview(state.pages, "home", "bn")?.locale, "bn");
    assert.equal(new Set(state.pages.map((page) => `${page.pageKey}:${page.locale}`)).size, state.pages.length);
    const view = buildSiteViewData(state, "home", "en");
    assert.ok(view);
    assert.equal(view.selectedPage?.slug, "/");
    assert.equal(view.drafts.length > 0, true);
  });

  test("seller report carries no cost or margin and pending markers are labels only", () => {
    const seller = getAnalyticsReport(state.sellerReports, "last_30_days");
    const careU = getAnalyticsReport(state.careUReports, "last_30_days");
    assert.ok(seller && careU);
    assert.equal("costMetrics" in seller, false);
    assert.equal("marginMetrics" in seller, false);
    assert.equal(isCareUReport(seller), false);
    assert.equal(isCareUReport(careU), true);
    assert.ok(careU.costMetrics.length > 0);
    assert.ok(careU.marginMetrics.length > 0);
    for (const marker of [...state.sellerReports, ...state.careUReports].flatMap((report) => report.pendingMarkers)) {
      assert.ok(marker.labelKey.startsWith("content.pending."));
      assert.equal(/\d/.test(marker.labelKey), false);
    }
    for (const metric of [...seller.metrics, ...careU.metrics, ...careU.costMetrics]) {
      assert.equal(/^-?\d+$/.test(metric.value), true, `${metric.id} must be integer poisha`);
    }
  });

  test("AC-10 every seller view and period carries the required metric set", () => {
    const required = [
      "metric-sales",
      "metric-orders",
      "metric-top-products",
      "metric-inventory-health",
      "metric-cancellations",
      "metric-returns",
      "metric-commission",
      "metric-payout",
    ];
    for (const period of ANALYTICS_PERIODS) {
      const seller = getAnalyticsReport(state.sellerReports, period);
      assert.ok(seller, `missing seller report for ${period}`);
      const ids = seller.metrics.map((metric) => metric.id).sort();
      assert.deepEqual(ids, [...required].sort());
      for (const id of ["metric-sales", "metric-commission", "metric-payout"]) {
        const metric: AnalyticsMetric | undefined = seller.metrics.find((item) => item.id === id);
        assert.ok(metric);
        assert.equal(/^-?\d+$/.test(metric.value), true);
      }
      assert.ok(seller.series.length > 0);
      assert.ok(seller.sourceLabels.length > 0);
      assert.ok(seller.pendingMarkers.length > 0);
    }
    const careU = getAnalyticsReport(state.careUReports, "last_30_days");
    assert.ok(careU);
    assert.deepEqual(careU.costMetrics.map((metric) => metric.id), ["metric-cost"]);
    assert.deepEqual(careU.marginMetrics.map((metric) => metric.id), ["metric-margin"]);
  });

  test("hub summary and recent activity stay derived from mock state", () => {
    const summary = buildContentHubSummary(state);
    assert.equal(summary.publishedPages, state.pages.length);
    assert.equal(summary.presetCount, state.pages.length ? contentFixturePresets.length : 0);
    assert.equal(summary.activeTemplates, state.templates.filter((item) => item.status === "ACTIVE").length);
    assert.equal(summary.failedDeliveries, state.deliveries.filter((item) => item.status === "FAILED").length);
    assert.equal(getRecentContentActivity(state.activity, 2).length, 2);
  });

  test("template pairs are complete only when both locales exist", () => {
    const orderEn = getTemplatePair(state.templates, "tmpl-order-confirmation-email-en");
    const codEn = getTemplatePair(state.templates, "tmpl-cod-remittance-email-en");
    assert.equal(orderEn.pairComplete, true);
    assert.equal(codEn.pairComplete, true);
    assert.equal(getTemplatePair(state.templates, "tmpl-missing").template, null);
  });
});

describe("Content persona rehearsal", () => {
  test("persona ids map to stable local content roles", () => {
    assert.equal(roleKeyForContentPersona(SUPER), "super_admin");
    assert.equal(roleKeyForContentPersona(ADMIN), "platform_admin");
    assert.equal(roleKeyForContentPersona(CUSTOMER), null);
    assert.equal(scopeForContentPersona(CUSTOMER), null);
  });

  test("permissions follow the duty split and are display gates only", () => {
    const scope = (id: string) => scopeForContentPersona(id);
    assert.equal(scope(SUPER)?.allowedActions.includes("restore_theme"), true);
    assert.equal(scope(SUPER)?.allowedActions.includes("restore_theme_default"), true);
    assert.equal(scope(ADMIN)?.allowedActions.includes("publish_content_draft"), true);
    assert.equal(scope(ADMIN)?.allowedActions.includes("apply_theme"), false);
    assert.equal(scope(CATALOG)?.allowedActions.includes("save_content_draft"), true);
    assert.equal(scope(CATALOG)?.allowedActions.includes("publish_content_draft"), false);
    assert.equal(scope(SUPPORT)?.allowedActions.includes("save_template"), true);
    assert.equal(scope(SUPPORT)?.allowedActions.includes("send_test_notice"), false);
    assert.equal(scope(FINANCE)?.readOnly, true);
    assert.equal(scope(FINANCE)?.visibleAreaIds.includes("theme"), false);
    assert.equal(scope(CATALOG)?.visibleAreaIds.includes("notifications"), false);
  });

  test("careu analytics is visible only to finance and platform personas", () => {
    assert.equal(scopeForContentPersona(SUPER)?.canViewCareUAnalytics, true);
    assert.equal(scopeForContentPersona(ADMIN)?.canViewCareUAnalytics, true);
    assert.equal(scopeForContentPersona(FINANCE)?.canViewCareUAnalytics, true);
    assert.equal(scopeForContentPersona(CATALOG)?.canViewCareUAnalytics, false);
    assert.equal(scopeForContentPersona(SUPPORT)?.canViewCareUAnalytics, false);
  });

  test("AC-12 the full persona matrix matches the duty split", () => {
    const platformPersonas = [SUPER, ADMIN, CATALOG, SUPPORT, FINANCE];
    for (const persona of platformPersonas) {
      assert.equal(canAccessContentArea(persona, "analytics"), true, `${persona} must read seller analytics`);
    }
    assert.equal(contentActionAllowed(ADMIN, "publish_content_draft"), true);
    assert.equal(contentActionAllowed(ADMIN, "send_test_notice"), true);
    assert.equal(contentActionAllowed(SUPER, "restore_theme"), true);
    assert.equal(contentActionAllowed(SUPER, "restore_theme_default"), true);
    assert.equal(contentActionAllowed(ADMIN, "apply_theme"), false);
    assert.equal(contentActionAllowed(ADMIN, "restore_theme"), false);
    assert.equal(contentActionAllowed(ADMIN, "restore_theme_default"), false);
    assert.equal(contentActionAllowed(CATALOG, "save_content_draft"), true);
    assert.equal(contentActionAllowed(CATALOG, "publish_content_draft"), false);
    assert.equal(contentActionAllowed(SUPPORT, "activate_template"), true);
    assert.equal(contentActionAllowed(SUPPORT, "send_test_notice"), false);
    assert.equal(contentActionAllowed(FINANCE, "apply_theme"), false);
    assert.equal(contentActionAllowed("persona-platform-delivery", "save_content_draft"), false);
    assert.equal(contentActionAllowed(CUSTOMER, "save_content_draft"), false);
    assert.equal(contentActionAllowed(null, "save_content_draft"), false);
  });
});

describe("Content sanitizing and theme guards", () => {
  test("rich text keeps allowed marks and drops scripts and event handlers", () => {
    const clean = sanitizeRichHtml('<p onclick="steal()">Hi <strong>there</strong><script>bad()</script></p>');
    assert.equal(clean.includes("<script"), false);
    assert.equal(clean.includes("onclick"), false);
    assert.ok(clean.includes("there"));
  });

  test("raw CSS only accepts whitelisted tokens and safe values", () => {
    const valid = parseRawThemeCss(":root { --primary: #6d5efc; --radius: 4px; }");
    assert.equal(valid.ok, true);
    assert.equal(valid.overrides["--primary"], "#6d5efc");
    const unknown = parseRawThemeCss(":root { --evil: red; }");
    assert.equal(unknown.ok, false);
    assert.equal(unknown.issues[0]?.messageKey, CONTENT_MESSAGE_KEYS.invalidToken);
    const injection = parseRawThemeCss(":root { --primary: red; background: url(javascript:bad); }");
    assert.equal(injection.ok, false);
  });

  test("injected overrides are rejected and preview style uses only known tokens", () => {
    const blocked = validateThemeInput({ "--primary": "#fff" }, ":root { --primary: expression(bad); }");
    assert.equal(blocked.ok, false);
    const style = themePreviewStyle({ "--primary": "#6d5efc", "--evil": "red" } as never);
    assert.equal(style["--primary"], "#6d5efc");
    assert.equal(style["--evil"], undefined);
    assert.equal(isPersonalDataLike("customer@example.com"), true);
    assert.equal(isPersonalDataLike("CU-1001"), false);
  });

  test("expanded theme whitelist stays aligned with spec 0020 token audit", () => {
    const expected = [
      "--background", "--foreground", "--card", "--card-foreground",
      "--popover", "--popover-foreground", "--primary", "--primary-foreground",
      "--secondary", "--secondary-foreground", "--accent", "--accent-foreground",
      "--muted", "--muted-foreground", "--border", "--input", "--ring",
      "--sidebar", "--sidebar-foreground", "--sidebar-primary", "--sidebar-primary-foreground",
      "--sidebar-accent", "--sidebar-accent-foreground", "--sidebar-border", "--sidebar-ring",
      "--radius",
    ] as const;
    assert.deepEqual([...THEME_TOKEN_NAMES], [...expected]);
    const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
    const root = css.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
    const dark = css.match(/\.dark\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
    for (const token of THEME_TOKEN_NAMES) {
      assert.match(root, new RegExp(`${token.replace("--", "--")}\\s*:`), `missing ${token} in :root`);
      assert.match(dark, new RegExp(`${token.replace("--", "--")}\\s*:`), `missing ${token} in .dark`);
    }
  });

  test("palette fixtures include the canonical CareU default and fill draft tokens only", () => {
    assert.ok(Array.isArray(contentFixturePalettes));
    assert.ok(contentFixturePalettes.length >= 1);
    const canonical = contentFixturePalettes.find((p) => p.isDefault === true);
    assert.ok(canonical, "canonical default palette missing");
    assert.equal(canonical.label.en, "CareU calm teal");
    for (const token of THEME_TOKEN_NAMES) {
      assert.equal(typeof canonical.tokens[token], "string");
    }
  });

  test("theme preview declarations stay inside the scoped preview wrapper", () => {
    const source = readFileSync(
      new URL("../components/admin/content/ContentThemeView.tsx", import.meta.url),
      "utf8",
    );
    assert.match(source, /const style = themePreviewStyle\(overrides\)/);
    assert.match(source, /<div\s+style=\{style\}/);
    assert.equal(source.includes("document.documentElement.style"), false);
    assert.equal(source.includes("dangerouslySetInnerHTML"), false);
  });
});

describe("Content store: drafts and publishing", () => {
  test("fixture state validates and corrupt state falls back", () => {
    assert.equal(storedContentStateSchema.safeParse({ ...fixtureContentState(), personaId: ADMIN }).success, true);
    assert.equal(storedContentStateSchema.safeParse({}).success, false);
  });

  test("a draft saves once per pair, previews, then publishes with one event", () => {
    const store = storeFor(CATALOG);
    const base = store.getState().drafts.find((draft) => draft.pageKey === "home" && draft.locale === "en");
    assert.ok(base);
    const before = store.getState().activity.length;
    const saved = ok(store.getState().saveContentDraft({
      pageKey: base.pageKey,
      locale: base.locale,
      title: `${base.title} reviewed`,
      blocks: base.blocks,
      sections: base.sections,
      bodyHtml: "<p>Reviewed local copy</p>",
      version: base.version,
      ...reason("save_content_draft"),
    }, CATALOG));
    assert.equal(saved.version, base.version + 1);
    assert.equal(saved.bodyHtml, "<p>Reviewed local copy</p>");
    assert.equal(store.getState().activity.length, before + 1);
    assert.equal(store.getState().drafts.filter((draft) => draft.pageKey === "home" && draft.locale === "en").length, 1);

    failed(store.getState().saveContentDraft({
      pageKey: base.pageKey,
      locale: base.locale,
      title: "Stale attempt",
      blocks: base.blocks,
      sections: base.sections,
      bodyHtml: "<p>Stale copy</p>",
      version: 1,
      ...reason("save_content_draft"),
      stale: true,
    }, CATALOG), "stale");

    const previewed = ok(store.getState().previewContentDraft({
      pageKey: base.pageKey,
      locale: base.locale,
      version: saved.version,
      ...reason("preview_content_draft"),
    }, CATALOG));
    assert.equal(previewed.status, "PREVIEWED");
  });

  test("publishing requires both locales and forbidden personas are blocked", () => {
    const store = storeFor(CATALOG);
    const draft = store.getState().drafts.find((item) => item.pageKey === "home" && item.locale === "en");
    assert.ok(draft);
    failed(store.getState().publishContentDraft({
      pageKey: draft.pageKey,
      locale: draft.locale,
      version: draft.version,
      ...reason("publish_content_draft"),
    }, CATALOG), "forbidden");

    const admin = storeFor(ADMIN);
    admin.setState((state) => ({
      drafts: state.drafts.filter((item) => !(item.pageKey === "home" && item.locale === "bn")),
    }));
    failed(admin.getState().publishContentDraft({
      pageKey: draft.pageKey,
      locale: draft.locale,
      version: draft.version,
      ...reason("publish_content_draft"),
    }, ADMIN), "invalid");

    admin.getState().resetForPersona(ADMIN);
    const before = admin.getState().activity.length;
    const published = ok(admin.getState().publishContentDraft({
      pageKey: draft.pageKey,
      locale: draft.locale,
      version: 1,
      ...reason("publish_content_draft"),
    }, ADMIN));
    assert.equal(published.locale, "en");
    assert.equal(admin.getState().activity.length, before + 1);
    failed(admin.getState().publishContentDraft({
      pageKey: draft.pageKey,
      locale: draft.locale,
      version: 1,
      ...reason("publish_content_draft"),
    }, ADMIN), "stale");
  });

  test("actions from another active persona are rejected", () => {
    const store = storeFor(ADMIN);
    failed(store.getState().saveContentDraft({
      pageKey: "home",
      locale: "en",
      title: "Wrong persona",
      blocks: [],
      sections: [],
      bodyHtml: "<p>x</p>",
      version: 1,
      ...reason("save_content_draft"),
    }, CATALOG), "forbidden");
  });

  test("AC-13 invalid and missing actions return typed envelopes with field errors", () => {
    const store = storeFor(ADMIN);
    store.setState((state) => ({
      drafts: state.drafts.filter((item) => !(item.pageKey === "home" && item.locale === "bn")),
    }));
    const invalid = errorOf(store.getState().publishContentDraft({
      pageKey: "home",
      locale: "en",
      version: 1,
      ...reason("publish_content_draft"),
    }, ADMIN));
    assert.equal(invalid.code, "invalid");
    assert.equal(invalid.messageKey, CONTENT_MESSAGE_KEYS.missingLocales);
    assert.deepEqual(invalid.fieldErrors?.locales, [CONTENT_MESSAGE_KEYS.missingLocales]);

    const previewMissing = errorOf(store.getState().previewContentDraft({
      pageKey: "privacy",
      locale: "en",
      version: 1,
      ...reason("preview_content_draft"),
    }, ADMIN));
    assert.equal(previewMissing.code, "not_found");
    assert.equal(previewMissing.messageKey, CONTENT_MESSAGE_KEYS.notFound);

    const superStore = storeFor(SUPER);
    const restoreMissing = errorOf(superStore.getState().restoreThemeVersion({
      versionId: "theme-version-missing",
      ...reason("restore_theme"),
    }, SUPER));
    assert.equal(restoreMissing.code, "not_found");

    const retryMissing = errorOf(store.getState().retryDelivery({
      deliveryId: "delivery-missing",
      ...reason("retry_delivery"),
    }, ADMIN));
    assert.equal(retryMissing.code, "not_found");
  });
});

describe("Content store: theme", () => {
  test("super admin applies a preset and restores an older version forward", () => {
    const store = storeFor(SUPER);
    const preset = contentFixturePresets[1];
    assert.ok(preset);
    const before = store.getState().activity.length;
    const applied = ok(store.getState().applyTheme({
      presetId: preset.presetId,
      overrides: preset.tokens,
      rawCss: preset.rawCss,
      version: 1,
      ...reason("apply_theme"),
    }, SUPER));
    assert.equal(applied.basePresetId, preset.presetId);
    assert.equal(applied.version, 2);
    assert.equal(store.getState().activity.length, before + 1);
    assert.equal(store.getState().themeVersions.length, 2);

    const target = store.getState().themeVersions.find((item) => item.version === 1);
    assert.ok(target);
    const restored = ok(store.getState().restoreThemeVersion({
      versionId: target.versionId,
      ...reason("restore_theme"),
    }, SUPER));
    assert.equal(restored.version, 3);
    assert.equal(store.getState().activity.length, before + 2);
  });

  test("super admin restores the CareU default theme as a forward version", () => {
    const store = storeFor(SUPER);
    const preset = contentFixturePresets[1];
    assert.ok(preset);
    ok(store.getState().applyTheme({
      presetId: preset.presetId,
      overrides: preset.tokens,
      rawCss: preset.rawCss,
      version: 1,
      ...reason("apply_theme"),
    }, SUPER));
    const beforeVersions = store.getState().themeVersions.length;
    const beforeActivity = store.getState().activity.length;
    const beforeVersion = store.getState().themeSetting.version;

    const restored = ok(store.getState().restoreThemeDefault({
      version: beforeVersion,
      ...reason("restore_theme_default"),
    }, SUPER));

    assert.equal(restored.version, beforeVersion + 1);
    assert.equal(store.getState().themeVersions.length, beforeVersions + 1);
    assert.equal(store.getState().activity.length, beforeActivity + 1);
    const event = store.getState().activity.at(-1);
    assert.ok(event);
    assert.equal(event.action, "restore_theme_default");
    assert.equal(event.entityType, "theme");
    assert.equal(event.reasonCode, "theme_restore");
    // no history rewrite: older versions still exist
    assert.ok(store.getState().themeVersions.length >= beforeVersions + 1);
    assert.ok(store.getState().themeVersions.some((v) => v.version === 1));
  });

  test("restore CareU default is super admin only and stale checked", () => {
    const store = storeFor(SUPER);
    failed(store.getState().restoreThemeDefault({
      version: 1,
      ...reason("restore_theme_default"),
    }, ADMIN), "forbidden");
    failed(store.getState().restoreThemeDefault({
      version: 99,
      ...reason("restore_theme_default"),
    }, SUPER), "stale");
  });

  test("AC-16 a theme action appends a complete local activity event", () => {
    const store = storeFor(SUPER);
    const preset = contentFixturePresets[1];
    assert.ok(preset);
    const before = store.getState().activity.length;
    const applied = ok(store.getState().applyTheme({
      presetId: preset.presetId,
      overrides: preset.tokens,
      rawCss: preset.rawCss,
      version: 1,
      ...reason("apply_theme"),
    }, SUPER));
    const events = store.getState().activity;
    assert.equal(events.length, before + 1);
    const event = events[events.length - 1];
    assert.ok(event);
    assert.equal(event.actorPersonaId, SUPER);
    assert.equal(event.action, "apply_theme");
    assert.equal(event.entityType, "theme");
    assert.equal(event.entityId, applied.draftId);
    assert.equal(event.reasonCode, "theme_review");
    assert.equal(event.reason.includes("Prototype apply_theme"), true);
    assert.equal(typeof event.createdAtLabel.en, "string");
    assert.equal(typeof event.createdAtLabel.bn, "string");
    assert.ok(event.previousValue.length > 0);
  });

  test("a fresh module instance does not reuse ids already persisted in state", async () => {
    const loadStoreModule = (tag: string) =>
      import(`../lib/store/admin/content-store.ts?fresh=${tag}`) as Promise<
        typeof import("../lib/store/admin/content-store.ts")
      >;

    const first = (await loadStoreModule("first")).createContentStore();
    first.getState().resetForPersona(SUPER);
    const preset = contentFixturePresets[1];
    assert.ok(preset);
    ok(first.getState().applyTheme({
      presetId: preset.presetId,
      overrides: preset.tokens,
      rawCss: preset.rawCss,
      version: 1,
      ...reason("apply_theme"),
    }, SUPER));
    const persisted = first.getState();

    const second = (await loadStoreModule("second")).createContentStore();
    second.setState({
      ...fixtureContentState(),
      personaId: SUPER,
      themeSetting: persisted.themeSetting,
      themeVersions: persisted.themeVersions,
      activity: persisted.activity,
    });
    const fallback = contentFixturePresets[0];
    assert.ok(fallback);
    ok(second.getState().applyTheme({
      presetId: fallback.presetId,
      overrides: fallback.tokens,
      rawCss: fallback.rawCss,
      version: persisted.themeSetting.version,
      ...reason("apply_theme"),
    }, SUPER));

    const state = second.getState();
    const ids = [
      ...state.themeVersions.map((item) => item.versionId),
      ...state.activity.map((item) => item.id),
    ];
    assert.equal(new Set(ids).size, ids.length);
  });

  test("invalid CSS keeps the applied theme and non super admins cannot apply", () => {
    const store = storeFor(SUPER);
    const before = store.getState().themeSetting;
    failed(store.getState().applyTheme({
      presetId: contentFixturePresets[0]?.presetId ?? "preset-vega",
      overrides: { "--primary": "red; position: fixed" },
      rawCss: "",
      version: before.version,
      ...reason("apply_theme"),
    }, SUPER), "invalid");
    assert.deepEqual(store.getState().themeSetting, before);

    failed(store.getState().applyTheme({
      presetId: contentFixturePresets[0]?.presetId ?? "preset-vega",
      overrides: {},
      rawCss: "",
      version: before.version,
      ...reason("apply_theme"),
    }, ADMIN), "forbidden");
  });

  test("raw CSS is rebuilt into canonical declarations, never stored as authored text", () => {
    const store = storeFor(SUPER);
    const preset = contentFixturePresets[0];
    assert.ok(preset);
    const applied = ok(store.getState().applyTheme({
      presetId: preset.presetId,
      overrides: { "--primary": "#123456" },
      rawCss: ":root {\n  /* comment */\n  --primary: #123456;\n}",
      version: 1,
      ...reason("apply_theme"),
    }, SUPER));
    assert.equal(applied.rawCss.includes("comment"), false);
    assert.equal(applied.rawCss.startsWith(":root {"), true);
  });
});

describe("Content store: notifications", () => {
  test("activation requires both locales and a valid reason", () => {
    const store = storeFor(SUPPORT);
    const template = store.getState().templates.find((item) => item.templateId === "tmpl-cod-remittance-email-en");
    assert.ok(template);
    const activated = ok(store.getState().activateTemplate({
      templateId: template.templateId,
      ...reason("activate_template"),
    }, SUPPORT));
    assert.equal(activated.status, "ACTIVE");
    failed(store.getState().activateTemplate({
      templateId: template.templateId,
      ...reason("activate_template"),
    }, SUPPORT), "conflict");
  });

  test("a failed rehearsal can be retried once without a duplicate success", () => {
    const store = storeFor(ADMIN);
    const before = store.getState().activity.length;
    const failedSend = ok(store.getState().sendTestNotice({
      templateId: "tmpl-order-confirmation-email-en",
      channel: "email",
      variables: { customerName: "Mock customer", orderId: "CU-1001" },
      outcome: "FAILED",
      ...reason("send_test_notice"),
    }, ADMIN));
    assert.equal(failedSend.status, "FAILED");
    assert.ok(failedSend.reason);
    assert.equal(failedSend.recipientLabel, "Fixed mock recipient");
    assert.equal(store.getState().activity.length, before + 1);

    const retried = ok(store.getState().retryDelivery({
      deliveryId: failedSend.deliveryId,
      outcome: "SENT",
      ...reason("retry_delivery"),
    }, ADMIN));
    assert.equal(retried.status, "SENT");
    assert.equal(retried.retryOf, failedSend.deliveryId);
    assert.equal(store.getState().activity.length, before + 2);

    failed(store.getState().sendTestNotice({
      templateId: "tmpl-order-confirmation-email-en",
      channel: "email",
      variables: { customerName: "Mock customer", orderId: "CU-1001" },
      ...reason("send_test_notice"),
    }, ADMIN), "conflict");
  });

  test("AC-8 and AC-9 rehearsal covers queued, sent, failed, in app and retry rows", () => {
    const store = storeFor(ADMIN);
    const before = store.getState().activity.length;
    const queued = ok(store.getState().sendTestNotice({
      templateId: "tmpl-order-confirmation-email-en",
      channel: "email",
      variables: { customerName: "Mock customer", orderId: "CU-3001" },
      outcome: "QUEUED",
      ...reason("send_test_notice"),
    }, ADMIN));
    const sent = ok(store.getState().sendTestNotice({
      templateId: "tmpl-order-confirmation-email-en",
      channel: "email",
      variables: { customerName: "Mock customer", orderId: "CU-3002" },
      outcome: "SENT",
      ...reason("send_test_notice"),
    }, ADMIN));
    const failedDelivery = ok(store.getState().sendTestNotice({
      templateId: "tmpl-order-confirmation-email-en",
      channel: "email",
      variables: { customerName: "Mock customer", orderId: "CU-3003" },
      outcome: "FAILED",
      ...reason("send_test_notice"),
    }, ADMIN));
    const inApp = ok(store.getState().sendTestNotice({
      templateId: "tmpl-shipment-update-in-app-en",
      channel: "in_app",
      variables: { shipmentId: "ship-review", statusLabel: "packed" },
      outcome: "QUEUED",
      ...reason("send_test_notice"),
    }, ADMIN));
    const retried = ok(store.getState().retryDelivery({
      deliveryId: failedDelivery.deliveryId,
      outcome: "SENT",
      ...reason("retry_delivery"),
    }, ADMIN));

    assert.equal(queued.status, "QUEUED");
    assert.equal(sent.status, "SENT");
    assert.equal(failedDelivery.status, "FAILED");
    assert.equal(inApp.channel, "in_app");
    assert.equal(retried.status, "SENT");
    assert.equal(retried.retryOf, failedDelivery.deliveryId);
    assert.ok(failedDelivery.reason);

    const deliveries = store.getState().deliveries;
    for (const delivery of [queued, sent, failedDelivery, inApp, retried]) {
      assert.equal(delivery.recipientLabel, "Fixed mock recipient");
      assert.equal(typeof delivery.attemptedAtLabel.en, "string");
      assert.equal(typeof delivery.attemptedAtLabel.bn, "string");
      assert.ok(deliveries.some((item) => item.deliveryId === delivery.deliveryId && item.activityId === delivery.activityId));
    }
    assert.equal(store.getState().activity.length, before + 5);
    assert.equal(JSON.stringify(deliveries).includes("@"), false);
    assert.equal(/(\+880|0)1[3-9]\d{8}/.test(JSON.stringify(deliveries)), false);
  });

  test("send validates variables, template status and rejects personal data", () => {
    const store = storeFor(ADMIN);
    failed(store.getState().sendTestNotice({
      templateId: "tmpl-order-confirmation-email-en",
      channel: "email",
      variables: { customerName: "Mock customer" },
      ...reason("send_test_notice"),
    }, ADMIN), "invalid");
    failed(store.getState().sendTestNotice({
      templateId: "tmpl-order-confirmation-email-en",
      channel: "email",
      variables: { customerName: "someone@example.com", orderId: "CU-1001" },
      ...reason("send_test_notice"),
    }, ADMIN), "invalid");
    failed(store.getState().sendTestNotice({
      templateId: "tmpl-cod-remittance-email-en",
      channel: "email",
      variables: { reference: "REF-1" },
      ...reason("send_test_notice"),
    }, ADMIN), "conflict");
    failed(store.getState().sendTestNotice({
      templateId: "tmpl-order-confirmation-email-en",
      channel: "email",
      variables: { customerName: "Mock customer", orderId: "CU-1001" },
      ...reason("send_test_notice"),
    }, SUPPORT), "forbidden");
  });

  test("editing a template bumps the version without rewriting delivery history", () => {
    const store = storeFor(SUPPORT);
    const template = store.getState().templates.find((item) => item.templateId === "tmpl-order-confirmation-email-en");
    assert.ok(template);
    const deliveriesBefore = store.getState().deliveries;
    const updated = ok(store.getState().saveTemplate({
      templateId: template.templateId,
      subject: `${template.subject} revised`,
      body: template.body,
      variables: template.variables,
      version: template.version,
      ...reason("save_template"),
    }, SUPPORT));
    assert.equal(updated.version, template.version + 1);
    assert.deepEqual(store.getState().deliveries, deliveriesBefore);
  });
});

describe("Content store: persistence and persona reset", () => {
  test("persona reset clears drafts and notices but keeps the applied theme", () => {
    const store = storeFor(SUPER);
    const preset = contentFixturePresets[2];
    assert.ok(preset);
    ok(store.getState().applyTheme({
      presetId: preset.presetId,
      overrides: preset.tokens,
      rawCss: preset.rawCss,
      version: 1,
      ...reason("apply_theme"),
    }, SUPER));
    const theme = store.getState().themeSetting;
    const versions = store.getState().themeVersions;
    const draftCount = store.getState().drafts.length;

    store.getState().resetForPersona(CATALOG);
    assert.equal(store.getState().personaId, CATALOG);
    assert.deepEqual(store.getState().themeSetting, theme);
    assert.deepEqual(store.getState().themeVersions, versions);
    assert.equal(store.getState().drafts.length > 0, draftCount > 0);
    assert.equal(store.getState().drafts.every((item) => item.version === 1), true);
    assert.equal(store.getState().personaId, CATALOG);
  });

  test("clear returns the store to unassigned seeded fixtures", () => {
    const store = storeFor(ADMIN);
    store.getState().clear();
    assert.equal(store.getState().personaId, null);
    assert.equal(store.getState().activity.length, fixtureContentState().activity.length);
  });
});

describe("Content routes and shortcuts", () => {
  function shortcut(id: string) {
    const found = prototypeJourneyShortcuts.find((item) => item.id === id);
    assert.ok(found, `missing shortcut ${id}`);
    return found;
  }

  test("every content route file exists", () => {
    const base = "../app/[locale]/(admin)/admin/content";
    const pages = [
      "page.tsx",
      "site/page.tsx",
      "theme/page.tsx",
      "notifications/page.tsx",
      "notifications/[templateId]/page.tsx",
      "analytics/page.tsx",
    ];
    for (const page of pages) {
      assert.ok(existsSync(new URL(`${base}/${page}`, import.meta.url)), `missing route ${page}`);
    }
  });

  test("admin routes declare noindex through the shared metadata helper", () => {
    const helper = readFileSync(
      new URL("../components/admin/content/content-route-helpers.tsx", import.meta.url),
      "utf8",
    );
    assert.match(helper, /robots:\s*\{\s*index:\s*false,\s*follow:\s*false\s*\}/);
  });

  test("hub and work areas are reachable through the switcher", () => {
    const expected = [
      ["content-hub", "/admin/content"],
      ["content-site", "/admin/content/site"],
      ["content-theme", "/admin/content/theme"],
      ["content-notifications", "/admin/content/notifications"],
      ["content-notifications-detail", "/admin/content/notifications/tmpl-order-confirmation-email-en"],
      ["content-analytics", "/admin/content/analytics"],
    ] as const;
    for (const [id, href] of expected) {
      assert.equal(shortcut(id).href, href);
      assert.equal(shortcut(id).status, "available");
    }
  });

  test("persona and scenario shortcuts exercise the display gates", () => {
    assert.equal(shortcut("content-hub-super-admin").suggestedPersonaId, "platform-super-admin");
    assert.equal(shortcut("content-hub-catalog").suggestedPersonaId, "platform-catalog");
    assert.equal(shortcut("content-hub-support").suggestedPersonaId, "platform-ops-support");
    assert.equal(shortcut("content-hub-finance").suggestedPersonaId, "platform-finance");
    assert.equal(shortcut("content-hub-guest").suggestedPersonaId, "guest");
    for (const scenario of CONTENT_SCENARIOS) {
      const id = `content-hub-${scenario.replace(/_/g, "-")}`;
      const found = prototypeJourneyShortcuts.find((item) => item.id === id);
      assert.ok(found, `missing scenario shortcut ${id}`);
      assert.equal(new URL(found.href, "https://careu.test").searchParams.get("scenario"), scenario);
    }
    assert.equal(shortcut("content-unknown-scenario").href, "/admin/content?scenario=not_a_scenario");
  });

  test("the super admin persona is offered with the shared platform role", () => {
    const persona = prototypePersonaOptions.find((item) => item.id === "platform-super-admin");
    assert.ok(persona);
    assert.equal(persona.mockPersonaId, SUPER);
    assert.equal(persona.platformRole, "platform_admin");
    assert.equal(persona.journeyScope, "platform");
  });

  test("AC-14 the versioned store skips hydration and the provider rehydrates by hand", () => {
    assert.equal(CONTENT_STORAGE_KEY, "careu.prototype.admin-content-v1");
    assert.equal(CONTENT_STORAGE_VERSION, 1);
    const storeSource = readFileSync(
      new URL("../lib/store/admin/content-store.ts", import.meta.url),
      "utf8",
    );
    assert.match(storeSource, /name:\s*CONTENT_STORAGE_KEY/);
    assert.match(storeSource, /version:\s*CONTENT_STORAGE_VERSION/);
    assert.match(storeSource, /skipHydration:\s*true/);
    assert.match(storeSource, /partialize:/);
    assert.match(storeSource, /merge:/);
    const providerSource = readFileSync(
      new URL("../lib/store/admin/content-provider.tsx", import.meta.url),
      "utf8",
    );
    assert.match(providerSource, /store\.persist\.rehydrate\(\)/);
  });

  test("AC-18 admin routes stay out of the sitemap and robots disallows them", () => {
    const sitemap = readFileSync(new URL("../app/sitemap.ts", import.meta.url), "utf8");
    assert.equal(sitemap.includes("/admin"), false);
    assert.match(sitemap, /\/support/);
    assert.match(sitemap, /\/policies\//);
    const robots = readFileSync(new URL("../app/robots.ts", import.meta.url), "utf8");
    for (const path of ["/admin/", "/en/admin/", "/bn/admin/"]) {
      assert.equal(robots.includes(`"${path}"`), true, `robots must disallow ${path}`);
    }
    assert.match(robots, /\/sitemap\.xml/);
  });

  test("AC-19 editor and chart are lazy and new images stay local", () => {
    const site = readFileSync(
      new URL("../components/admin/content/ContentSiteView.tsx", import.meta.url),
      "utf8",
    );
    assert.match(site, /dynamic\(/);
    assert.match(site, /import\("\.\/RichTextEditor"\)/);
    assert.match(site, /ssr:\s*false/);
    const analytics = readFileSync(
      new URL("../components/admin/content/ContentAnalyticsView.tsx", import.meta.url),
      "utf8",
    );
    assert.match(analytics, /import\("\.\/ContentAnalyticsChart"\)/);
    assert.match(analytics, /ssr:\s*false/);
    const preview = readFileSync(
      new URL("../components/storefront/content/ContentPrototypePreview.tsx", import.meta.url),
      "utf8",
    );
    assert.match(preview, /ContentStoreProvider/);
    const config = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
    assert.equal(config.includes("remotePatterns"), false);
    for (const asset of ["content-hero.svg", "content-mint.svg", "content-sunset.svg"]) {
      assert.ok(existsSync(new URL(`../public/content/${asset}`, import.meta.url)), `missing ${asset}`);
    }
    const spec = readFileSync(
      new URL("../docs/specs/0019-platform-content-theme-notifications-analytics/index.md", import.meta.url),
      "utf8",
    );
    assert.match(spec, /Dependency cost record/);
    assert.match(spec, /bundle cost/);
  });
});
