import type { ContentScenario } from "./types.ts";

const STATE_KEY_SEGMENTS: Record<ContentScenario, string> = {
  default: "default",
  empty: "empty",
  loading: "loading",
  error: "error",
  success: "success",
  validation: "validation",
  stale: "stale",
  not_found: "notFound",
  no_access: "noAccess",
};

/** Translation keys for the blocking scenario states in both catalogs. */
export function contentStateTitleKey(kind: ContentScenario): string {
  return `content.state.${STATE_KEY_SEGMENTS[kind]}Title`;
}

/** Translation keys for the blocking scenario messages in both catalogs. */
export function contentStateMessageKey(kind: ContentScenario): string {
  return `content.state.${STATE_KEY_SEGMENTS[kind]}Message`;
}
