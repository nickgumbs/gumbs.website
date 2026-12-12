// visitors.js
// Records a visit server-side. Intentionally has no visible counter — the
// count is logged via the /visit endpoint but never rendered on the page.

import { API_BASE_URL } from '../config';

function logVisit() {
  // Fire-and-forget; failures are non-critical and silently ignored.
  fetch(API_BASE_URL + '/visit').catch(() => {});
}

export { logVisit };
