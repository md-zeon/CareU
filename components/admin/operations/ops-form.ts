/**
 * Resolves a controlled select value when the form starts with an empty
 * sentinel and the options contain no empty placeholder.
 */
export function opsSelectValue<T extends string>(
  value: T | "",
  options: readonly T[],
): T | "" {
  return value || options[0] || "";
}
