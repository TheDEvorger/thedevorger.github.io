# ADR-001: Dependency-free MVP
React/TypeScript proposed initially. npm registry unavailable in creation environment. Native HTML/CSS/ESM chosen to deliver a working, testable product instead of unverified dependencies. No TS compile-time checks yet. Migration requires ADR, lockfile and parity tests.
# ADR-002: CI snapshot/live fallback
Refresh on push, manual dispatch and twice daily; fresh snapshot avoids per-visitor requests. Failed sync stops deploy; retain prior successful publication.
# ADR-003: Provisional art
Original geometric astrolabe and sigil; no canonical glyph source supplied. Owner may approve or replace.

# ADR-004: Bounded DOM-only project documentation
Keep native ESM and zero package dependencies for v0.1. Render a deliberately limited Markdown dialect through text nodes and fixed DOM tags. HTML stays visible as text; images never load automatically. GitHub-origin links are allowed, while relative links stay within the verified repository. Byte, line and node budgets prevent oversized documents from freezing the page. Missing, invalid and oversized README content has an explicit error/empty state and a GitHub source link. This does not claim CommonMark or GitHub-Flavored Markdown parity.

# ADR-005: Public release links on demand
Verify public ownership for each project request, pin GitHub REST version 2026-03-10 and omit browser credentials. Release lists load only when expanded. Validate release/asset URLs against the exact owner, repository and tag; reject drafts and unsafe files. Bound pagination/asset counts and disclose every truncation. Binaries are opened only after a user selects a link; the app never fetches or executes them.

# ADR-006: Technology distribution without proficiency claims
Use the repository API's primary-language labels already present in the snapshot. Count every loaded repository once, including forks/archives and unknown labels; use that catalogue as the denominator and show partial coverage. Do not infer skill levels or present primary-language counts as code bytes. Linking atlas rows to the existing language filter keeps the view actionable without extra API calls.

# ADR-007: Repeatable browser evidence
Use installed Chrome/Edge and Node's built-in WebSocket/CDP support rather than adding npm dependencies. Check 360px/1280px, EN/TR/DE, both themes, keyboard, hostile content, failures and sampled contrast. Test-only fixtures are intercepted and never written to the published snapshot. Local runtime differences must be recorded; remote CI/Pages success is not inferred from local checks.

# ADR-008: Metadata from configured Pages output
Canonical URL and sitemap derive from `configure-pages` output at build time, supporting account-root or project paths without assuming the owner has created either repository. Only the approved account's HTTPS Pages host is accepted; custom domains need a deliberate update. Metadata is idempotent and fails on conflicts rather than overwriting owner-authored tags. Use one canonical page; localStorage locales are not separate crawlable routes. Social art is a raster of existing provisional vector geometry, not a canonical glyph asset. Remote previews and indexing remain unverified until an authorized deployment.

# ADR-009: Public activity instead of inferred contribution totals
Use the unauthenticated public Events endpoint, bounded to three pages/300 rows and the documented 30-day window. Count one unique event once; a push event is not a commit count. Require the current validated owner-repository catalogue as an allowlist and omit payload text, private/foreign events and stale/invalid timestamps. Always describe coverage as limited; GitHub reporting may lag by up to six hours. Render only on user request, with no extra persistent tracking or fabricated activity grid. Zero counts are shown only after a successful empty response; API failure has its own state. This meets NEX-204 without a client token, GraphQL dependency or unsupported claims about private/full contribution history.

# ADR-010: Curated milestones without delivery promises
The original development board already authorizes a roadmap. Curate five product milestones from that evidence; do not invent an extra approval gate for reversible local implementation. Expose current availability and needed content/assets in EN/TR/DE, without dates, fake buttons or internal publication checklists. A task-board consistency test prevents completed work from silently remaining planned (or unfinished work from appearing available). Existing owner review of copy/art still applies before publication.

# ADR-011: Authorized publication with repository-scoped safeguards
Owner authorized creating TheDEvorger/thedevorger.github.io, pushing the prepared version and publishing it on 2026-12-06. Use the existing GitHub Credential Manager session only in process memory; verify account/owner/repository IDs before changes and never store token values in project files or remote URLs. Git commit identity is repository-local GitHub noreply. Only reviewed project paths are staged; local reports/tools/auth scratch files stay ignored. Workflow dependencies use verified immutable official commit references, disabled credential persistence, fixed runner image and least-privilege jobs. Repository policy requires full SHA pinning, allows GitHub-owned Actions only, restricts foreign contributor workflows to owner approval, uses read-only default tokens and limits Pages deployment to main. Secret scanning/push protection and enforced HTTPS are enabled. These controls reduce risk; publication is complete only after actual remote jobs, deployed content and HTTPS are verified. No CV/contact details or glyph canon are invented by authorization to publish.

ADR-011 release verification: initial CI 47611684912 and Pages 47611684860 succeeded for commit 6c5a4c7085523410dd04c224b56a3f3297751602 on 2026-12-06. Artifact digest/source boundaries, enforced HTTPS and 16 actual-browser production checks passed. Main force-push/deletion protection includes admins; routine fast-forward maintenance remains possible. Current publication permission covers this prepared version, not invented CV/contact data, canonical glyph rules or unrelated account-wide changes.
