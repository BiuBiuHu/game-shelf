# Game Shelf hosting staging P0

Approved 2026-12-22: build isolated staging, no gameshelf.top or any official domain/subdomain. Current catalog continues unchanged. No new paid resources; no creator outreach until service ready and consent obtained. No public upload, user accounts or matchmaking in P0.

## Flow
Operator receives an authorized HTML/ZIP → validates allowed static files and limits → local private draft hashed with SHA-256 → operator records explicit review → deterministic ZIP with platform-owned security headers → upload to separate staging-only Cloudflare static Workers → gate all routes by Cloudflare Access including preview aliases (preview aliases off) → authorized browser smoke and unauthenticated HTTP check → record exact deployment receipt → use platform version rollback. Never put private upload data, tokens, deployment URLs or account IDs in the public directory repository. Each tested game should have its own separate Worker origin; no script bindings, no production cookies/database/telemetry. Canary may be reused solely for the first fixture.

## Scope and limits
The CLI validates 50 MB expanded max, 500 archive entries, 20 MB/file, root index.html, path traversal, symlinks, duplicate/case collisions, executable server files, reserved hosting configuration, explicit author/rights and pre-release review. ZIP validation is not arbitrary HTML code analysis. A human must review content, external dependencies, rights and privacy before deployment. CSP disallows external connections/assets by default; supported exceptions require review. Separate origins and Access protect the pilot, noindex alone is not access control. A game can still attempt top-level navigation and social engineering, so do not accept public arbitrary uploads. No sensitive data or third-party games in pilot.

## Verification gates and status
- Local HTML and ZIP intake, validation, approval, package, receipt and rollback tracking: unit tests.
- Remote fixture upload: require actual deployed version; actual browser play plus new version/older version rollback validation; verify anonymous requests redirected to Access, preview disabled.
- Three original fixtures: Tap Stars (single HTML), Mini Maze (single HTML), Memory Grid (multi-file ZIP).
- No production promotion, trust policy changes, creator access or changes to Gameshelf main domain. Do not claim whole P0 complete while only one game is hosted or full access and rollback have not been verified. Public distribution will require separate authorization, review gate and performance/wider security testing.
