// visitors.js
// Records a visit server-side. Intentionally has no visible counter — the
// count is logged via the /visit endpoint but never rendered on the page.

function logVisit() {
  const base = window.APP_CONFIG?.api?.base_url;
  if (!base) return;
  // Fire-and-forget; failures are non-critical and silently ignored.
  fetch(base + '/visit').catch(() => {});
}

export { logVisit };
