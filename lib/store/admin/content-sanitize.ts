/** Rich text and theme CSS guards for the browser only content prototype. */

import DOMPurify from "isomorphic-dompurify";
import {
  THEME_TOKEN_NAMES,
  type ThemeTokenName,
  type ThemeTokenOverrides,
} from "../../mock/platform-admin/content/index.ts";

const allowedTags = ["p", "br", "strong", "em", "u", "s", "h2", "h3", "blockquote", "ul", "ol", "li", "code", "a"];
const allowedAttributes = ["href", "title", "target", "rel"];

/** Sanitize once on save. The preview sanitizes again before rendering. */
export function sanitizeRichHtml(html: string): string {
  const cleaned = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: allowedTags,
    ALLOWED_ATTR: allowedAttributes,
    ALLOW_DATA_ATTR: false,
  });
  return typeof cleaned === "string" ? cleaned : "";
}

const unsafePattern = /[<>;{}]|(?:url\s*\()|(?:expression\s*\()|javascript:/i;
const cssValuePattern = /^[\w\s#.,%+\-/()'"[\]]+$/;

export function isValidThemeTokenName(name: string): name is ThemeTokenName {
  return (THEME_TOKEN_NAMES as readonly string[]).includes(name);
}

export function isValidThemeTokenValue(name: string, value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || unsafePattern.test(trimmed)) return false;
  if (typeof CSS !== "undefined" && typeof CSS.supports === "function") {
    try {
      if (CSS.supports(name, trimmed)) return true;
    } catch {
      return false;
    }
  }
  return cssValuePattern.test(trimmed);
}

export type ThemeValidationIssue = {
  field: "overrides" | "rawCss";
  token?: string;
  messageKey: string;
};

export type ThemeValidation = {
  ok: boolean;
  overrides: ThemeTokenOverrides;
  issues: ThemeValidationIssue[];
};

/**
 * Raw CSS is never stored or injected as authored text. It is parsed into the
 * token whitelist, validated, then rebuilt as a canonical declaration map.
 */
export function parseRawThemeCss(rawCss: string): ThemeValidation {
  const issues: ThemeValidationIssue[] = [];
  const overrides: ThemeTokenOverrides = {};
  const clean = rawCss.replace(/\/\*[\s\S]*?\*\//g, "").trim();
  if (!clean) return { ok: true, overrides, issues };
  if (/[@<>]/.test(clean)) {
    return {
      ok: false,
      overrides,
      issues: [{ field: "rawCss", messageKey: "content.errors.invalidCss" }],
    };
  }
  const match = clean.match(/^:root\s*\{([\s\S]*)\}$/);
  if (!match || match[1]?.includes("{") || match[1]?.includes("}")) {
    return {
      ok: false,
      overrides,
      issues: [{ field: "rawCss", messageKey: "content.errors.invalidCss" }],
    };
  }

  for (const declaration of (match[1] ?? "").split(";")) {
    const value = declaration.trim();
    if (!value) continue;
    const separator = value.indexOf(":");
    if (separator < 0) {
      issues.push({ field: "rawCss", messageKey: "content.errors.invalidCss" });
      continue;
    }
    const name = value.slice(0, separator).trim();
    const tokenValue = value.slice(separator + 1).trim();
    if (!isValidThemeTokenName(name)) {
      issues.push({ field: "rawCss", token: name, messageKey: "content.errors.invalidToken" });
      continue;
    }
    if (!isValidThemeTokenValue(name, tokenValue)) {
      issues.push({ field: "rawCss", token: name, messageKey: "content.errors.invalidCss" });
      continue;
    }
    overrides[name] = tokenValue;
  }

  return { ok: issues.length === 0, overrides, issues };
}

export function validateThemeInput(
  overrides: ThemeTokenOverrides,
  rawCss: string,
): ThemeValidation {
  const issues: ThemeValidationIssue[] = [];
  const safeOverrides: ThemeTokenOverrides = {};
  for (const [name, value] of Object.entries(overrides)) {
    if (!isValidThemeTokenName(name)) {
      issues.push({ field: "overrides", token: name, messageKey: "content.errors.invalidToken" });
      continue;
    }
    if (!value || !isValidThemeTokenValue(name, value)) {
      issues.push({ field: "overrides", token: name, messageKey: "content.errors.invalidCss" });
      continue;
    }
    safeOverrides[name] = value;
  }
  const parsed = parseRawThemeCss(rawCss);
  issues.push(...parsed.issues);
  return {
    ok: issues.length === 0,
    overrides: { ...safeOverrides, ...parsed.overrides },
    issues,
  };
}

/** React safe custom property map for the scoped preview wrapper only. */
export function themePreviewStyle(overrides: ThemeTokenOverrides): Record<string, string> {
  const style: Record<string, string> = {};
  for (const [name, value] of Object.entries(overrides)) {
    if (isValidThemeTokenName(name) && value && !unsafePattern.test(value)) {
      style[name] = value;
    }
  }
  return style;
}

export function isPersonalDataLike(value: string): boolean {
  return /@|(?:\d[\s-]?){7,}/.test(value);
}
