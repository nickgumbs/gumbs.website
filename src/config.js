/* global __API_BASE_URL__ */
// API base URL, baked in at build time by webpack's DefinePlugin:
//   - production build (staging + prod deploys): '/api' — relative, same-origin,
//     fronted by each distribution's CloudFront /api/* behavior.
//   - development build (local webpack dev server): the staging API, since there
//     is no API running on localhost.
// This replaces the old runtime fetch of /conf/config.json, so nothing needs to
// be synced to S3 separately — the value ships inside the bundle.
export const API_BASE_URL = __API_BASE_URL__;
