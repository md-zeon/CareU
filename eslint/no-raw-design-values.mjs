/**
 * Local rule for spec 0020. Feature files must read design values from the
 * canonical tokens in app/globals.css and from the shared primitives barrel.
 * Generated components, the token file and the primitives themselves are out
 * of scope. Existing violations are held in a frozen baseline that shrinks as
 * each surface migrates; structural layout cases are listed in the spec's
 * rationale.md exception table.
 */

const PALETTE_NAMES =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white";

// Whitespace, a pseudo selector or a quote can all begin a class name. The
// quote case matters for whole-file scans of `className="..."`.
const CLASS_BOUNDARY = "(?:^|[\\s:\"'\\u0060])";

const palettePattern = new RegExp(
  `${CLASS_BOUNDARY}((?:bg|text|border(?:-[trblxyse])?|ring(?:-offset)?|from|via|to|fill|stroke|divide|placeholder|decoration|outline|accent|caret)-(?:${PALETTE_NAMES})-\\d{1,3}(?:/\\d{1,3})?)`,
  "g",
);

const opacityPalettePattern = new RegExp(
  `${CLASS_BOUNDARY}((?:bg|text|border(?:-[trblxyse])?|ring(?:-offset)?|accent|caret)-(?:black|white)/\\d{1,3})`,
  "g",
);

const arbitraryPattern = new RegExp(`${CLASS_BOUNDARY}([a-z][a-z0-9-]*)-(\\[[^\\]]+\\])`, "g");

const SPACING_UTILITIES = new Set([
  "p", "px", "py", "pt", "pb", "pl", "pr",
  "m", "mx", "my", "mt", "mb", "ml", "mr",
  "gap", "gap-x", "gap-y", "space-x", "space-y",
  "w", "h", "size", "min-w", "max-w", "min-h", "max-h",
  "top", "right", "bottom", "left", "inset", "inset-x", "inset-y",
  "basis", "leading",
  "scroll-m", "scroll-mx", "scroll-my", "scroll-mt", "scroll-mb", "scroll-ml", "scroll-mr",
  "scroll-p", "scroll-px", "scroll-py", "scroll-pt", "scroll-pb", "scroll-pl", "scroll-pr",
  "translate-x", "translate-y", "translate-z",
]);

const COLOR_UTILITIES = new Set([
  "bg", "border", "ring", "fill", "stroke", "from", "via", "to",
  "text", "decoration", "placeholder", "divide", "outline",
  "accent", "caret",
]);

const LENGTH_VALUE = /^\d+(?:\.\d+)?(?:px|rem|em)$/;

/**
 * Frozen list of files allowed to keep their current values during rollout.
 * Each entry records its owning surface and the scope row that will clear it.
 * Shared base and customer home to confirmation (rows 36 to 40) are clear;
 * the remaining entries belong to account, seller and admin surfaces.
 */
export const legacyBaseline = new Set([
  // Surface: platform admin overview · expiry: row 48
  "components/admin/AdminAreaView.tsx",
  "components/admin/AdminCharts.tsx",
  "components/admin/AdminOverviewView.tsx",
  "components/admin/AdminShell.tsx",
  // Surface: platform catalog operations · expiry: row 50
  "components/admin/catalog/catalog-ui.tsx",
  // Surface: platform content · expiry: row 53
  "components/admin/content/content-form.tsx",
  // Surface: platform order and delivery operations · expiry: row 51
  "components/admin/operations/operations-ui.tsx",
  // Surface: platform returns, support and settlements · expiry: row 52
  "components/admin/returns-support/returns-support-ui.tsx",
  "components/admin/returns-support/ReturnsSupportSupportDetailView.tsx",
  // Surface: seller entry and shop setup · expiry: rows 43 and 44
  "components/seller/SellerApplicationView.tsx",
  "components/seller/SellerEntryView.tsx",
  "components/seller/SellerSetupView.tsx",
  // Surface: customer account, orders and tracking · expiry: row 41
  "components/storefront/account/ReturnRequestPanel.tsx",
  "components/storefront/account/TrackingView.tsx",
]);

const THEME_PREVIEW_FILE = "components/admin/content/ContentThemeView.tsx";

/** Map ESLint's absolute filename back to the repo-relative baseline key. */
function normalizeFilename(filename) {
  const normalized = String(filename ?? "").replaceAll("\\", "/");
  const cwd = process.cwd().replaceAll("\\", "/");
  const key = normalized.startsWith(`${cwd}/`) ? normalized.slice(cwd.length + 1) : normalized;
  for (const entry of legacyBaseline) {
    if (key === entry || normalized.endsWith(`/${entry}`)) return entry;
  }
  return key;
}

function isStructuralException(utility, rawValue, filename) {
  const value = rawValue.slice(1, -1);

  // Theme preview fallbacks keep a safe value when an override is missing.
  if (filename === THEME_PREVIEW_FILE && value.startsWith("var(--")) return true;

  // A dense table cannot collapse below the width of its readable content.
  if (utility === "min-w") return true;

  // Popover, drawer and full screen state positioning depends on the anchor or
  // the viewport, not on the design scale.
  if (value.includes("calc(")) return true;
  if ((utility === "w" || utility === "h") && value.includes("min(")) return true;
  if (utility === "min-h" && value.endsWith("vh")) return true;

  return false;
}

function hintFor(family) {
  switch (family) {
    case "type":
      return "use a canonical type token such as text-micro or text-nano";
    case "tracking":
      return "use a canonical tracking token such as tracking-label or tracking-display";
    case "radius":
      return "use a canonical radius utility such as rounded-lg";
    case "shadow":
      return "use a canonical shadow utility such as shadow-overlay";
    case "color":
      return "use a semantic color token such as --accent, --muted, --primary, --success, --warning or --info, or a shared state primitive";
    default:
      return "use a Tailwind v4 scale utility or a shared layout primitive from @/components/storefront/primitives";
  }
}

/**
 * Return every raw design value in a source string. Exported so the fixture
 * test and the baseline generator use the same matcher as the rule itself.
 */
export function findRawDesignValues(source, filename = "") {
  const key = normalizeFilename(filename);
  if (legacyBaseline.has(key)) return [];
  const issues = [];

  for (const match of source.matchAll(arbitraryPattern)) {
    const utility = match[1];
    const rawValue = match[2];
    const value = rawValue.slice(1, -1);
    let family = null;

    const borderLike = /^border(?:-[trblxyse])?$/.test(utility);
    const outlineLike = utility === "outline" || utility === "ring" || utility === "ring-offset";

    if (utility === "tracking") family = "tracking";
    else if (utility === "text") family = LENGTH_VALUE.test(value) ? "type" : "color";
    else if (SPACING_UTILITIES.has(utility)) family = "spacing";
    else if (utility.startsWith("rounded")) family = "radius";
    else if (utility.startsWith("shadow") || utility.startsWith("drop-shadow")) family = "shadow";
    else if (borderLike || outlineLike) family = LENGTH_VALUE.test(value) ? "spacing" : "color";
    else if (COLOR_UTILITIES.has(utility)) family = "color";

    if (!family || isStructuralException(utility, rawValue, key)) continue;
    issues.push({
      value: `${utility}-${rawValue}`,
      family,
      message: `Raw design value "${utility}-${rawValue}" is not allowed in a feature file. ${hintFor(family)}.`,
    });
  }

  for (const pattern of [palettePattern, opacityPalettePattern]) {
    for (const match of source.matchAll(pattern)) {
      issues.push({
        value: match[1],
        family: "color",
        message: `Hand picked palette class "${match[1]}" is not allowed in a feature file. ${hintFor("color")}.`,
      });
    }
  }

  return issues;
}

/** @type {import("eslint").JSRuleDefinition} */
export const rule = {
  meta: {
    type: "problem",
    docs: {
      description: "Require canonical design tokens and shared primitives in feature files",
    },
    schema: [],
  },
  create(context) {
    const filename = normalizeFilename(context.filename ?? context.getFilename?.() ?? "");
    if (legacyBaseline.has(filename)) return {};

    const check = (node, text) => {
      for (const issue of findRawDesignValues(text, filename)) {
        context.report({ node, message: issue.message });
      }
    };

    return {
      Literal(node) {
        if (typeof node.value === "string") check(node, node.value);
      },
      TemplateLiteral(node) {
        for (const quasi of node.quasis) check(node, quasi.value.raw);
      },
    };
  },
};

export default rule;
