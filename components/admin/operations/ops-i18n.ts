/** Translation boundary for the browser-only operations prototype. */
export type OpsTranslate = (
  key: string,
  values?: Record<string, string | number | Date>,
) => string;

/** Renders the shared "{count} rows" label for an operations queue. */
export function opsCountLabel(tr: OpsTranslate, count: number): string {
  return tr("operations.list.countLabel", { count });
}
