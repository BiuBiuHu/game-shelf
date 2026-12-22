# P0 hosting research (2026-12-22)
Use Cloudflare Workers Static Assets for the initial controlled pilot rather than a custom CMS or a new paid service. The existing directory publishes with GitHub Pages; do not change that workflow or its production DNS.

- [Workers static assets billing and limits](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/): static-asset requests do not invoke billable Worker code; use no script or bindings in the pilot. Account plan and other service consumption are independent.
- [workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) and [Cloudflare Access](https://developers.cloudflare.com/workers/configuration/cloudflare-access/): authenticate every enabled route; disable preview aliases; no official/public-domain routes for staging. A provider URL is not a secret.
- [Cloudflare Pages direct upload](https://developers.cloudflare.com/pages/get-started/direct-upload/): alternative, but current dashboard Workers static asset upload supports ZIP and versions; prefer the latter.
- Python standard library zipfile and hashlib: use a small restricted operator intake package instead of unpacking arbitrary archives or executing build steps. This is a trusted-operator prototype, not a general malware scanner or automated copyright check.
- R2 + D1 + Workers control plane is a later scale-up; do not enable or bill new services in P0.
