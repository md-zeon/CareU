/**
 * Pure validation primitives shared by the runtime theme bridge and the
 * generated pre-paint bootstrap. The generator serializes the validator below,
 * so the early script and hydrated bridge cannot drift apart.
 */

export const PROTOTYPE_THEME_INIT_ATTRIBUTE = "data-prototype-theme-initializing";

export const THEME_VALUE_UNSAFE_PATTERN = /[<>;{}]|(?:url\s*\()|(?:expression\s*\()|javascript:/i;
export const THEME_VALUE_FALLBACK_PATTERN = /^[\w\s#.,%+\-/()'"[\]]+$/;

type ThemeValueValidationOptions = {
  unsafe: RegExp;
  fallback: RegExp;
  cssSupports?: (property: string, value: string) => boolean;
};

export function isValidThemeTokenValueWithPatterns(
  name: string,
  value: string,
  options: ThemeValueValidationOptions,
): boolean {
  const trimmed = value.trim();
  if (!trimmed || options.unsafe.test(trimmed)) return false;
  if (typeof options.cssSupports === "function") {
    try {
      if (options.cssSupports(name, trimmed)) return true;
    } catch {
      return false;
    }
  }
  return options.fallback.test(trimmed);
}
