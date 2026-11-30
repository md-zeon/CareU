/** Same-origin bootstrap that applies persisted theme tokens before hydration. */
export function PrototypeThemeInitScript() {
  /* Parser-blocking is required here: non-blocking loading applied the theme
     after first paint. This is a tiny same-origin static asset, not page data. */
  // eslint-disable-next-line @next/next/no-sync-scripts
  return <script src="/prototype-theme-init.js" />;
}
