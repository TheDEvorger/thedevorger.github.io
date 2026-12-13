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

# ADR-012: Nexus 2.0 evidence without invented curation

Preserve native ESM/Node 22, themes/locales and anchors. Reuse one card renderer. No owner selection was supplied, so label deterministic metadata candidates rather than fabricate case studies, success or contribution roles. Public JOA Light Obsidian exists; EduPulse is a fork, not proof of independent authorship. Language nodes/description-keyword relationships disclose their method; PLC/SCADA/framework nodes need project evidence. Preserve approved About/contact copy and link it to projects.

# ADR-013: Serial Forge and shared API cooldown

Reuse public project/release verification. Central discovery runs only after selection, serially, with aggregate budgets and a 60-second deadline. Preserve publisher SHA-256 only when valid; extensions do not prove compatibility/safety. Keep partial/cancel/error states and share native-transport Retry-After across panels so reopen cannot bypass it. No automatic retry or browser token. Official [best practices](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api) and [release assets](https://docs.github.com/en/rest/releases/assets) reviewed 2026-12-06.

# ADR-014: Static enhancement and fail-closed approved content

Build escaped validated snapshot HTML instead of SSR. Preserve SEO and configure the noindex 404 base for project/deep URLs. Separate personal/editorial schema requires translated copy, approved sources and immutable parsed bundles. Empty input publishes nothing. Articles reuse safe Markdown and explicit fallback. Real demos need approved separate HTTPS origins, user-initiated iframes and script sandbox without same-origin permission. Original personal evidence and drafts stay private/outside `site/`.

# ADR-015: Defer PWA; use local commands

Snapshot/fallback/static HTML already supply the useful read-only baseline. A service worker adds freshness/version lifecycle, offline/update tests and installation asset requirements. No need justifies it in this slice: defer NX2-120 without manifest/service worker. Implement local commands with editing-shortcut protection, one-Escape close and modal focus. No external search or history storage.

Nexus 2.0 is local only. Previous release authority does not authorize commit/push/deploy for this version; branch/security settings and pinned Actions remain preserved.

# ADR-016: Source-backed briefs and bounded discovery

Public repository facts may be summarized with immutable commit sources without inventing owner biography, achievements or contribution roles. Keep these briefs separate from personal editorial contracts. A bounded local document validates every repository against the current catalogue, all locale fields, observation dates and technology provenance; absent/incompatible records stay hidden. Source review artifacts stay outside `site/`. Framework/runtime technology nodes activate from those explicit sources, while primary-language distribution remains independent.

Catalogue filters use allowlisted bounded URL parameters and forty-card pages. Shared links drop all unrelated incoming query parameters/fragments. Project links require a current public identity before fetching; close/Back/Forward work through history without leaving a direct link's page. Clipboard writes need explicit selection and retain manual-copy fallback. Search only updates the archive; theme changes only update CSS state, preserving other loaded views/focus. Reviewed [History replacement](https://developer.mozilla.org/en-US/docs/Web/API/History/replaceState), [popstate](https://developer.mozilla.org/en-US/docs/Web/API/Window/popstate_event) and [clipboard write](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText).

# ADR-017: Audit public content before artifact upload

Add a dependency-free, read-only `content:check` gate. Reject ambiguous duplicate JSON keys, unknown public data schemas, private/draft paths, symlinks/hardlinks, missing/unreferenced personal assets and credential patterns. Validate actual bytes for supported media and obvious active SVG/PDF features, without claiming malware detection or full media-parser safety. Optional external approved candidates are validated without copying/publishing or printing values/paths. Explicit reviewed demo origins remain required; source data cannot approve its own origin. Run the audit in CI and against generated Pages content before upload. Local performance observers collect scoped timings rather than imply an unavailable Lighthouse score.

# ADR-018: Rank featured projects by latest code push

Featured candidates keep the description-first rule, then order by the latest public code push (`pushed_at`) and name. Stars were removed from ordering: single-digit counts made an older project outrank recently developed work. `updated_at` is only a fallback for older snapshots, because metadata changes move it while code pushes may not. `pushed_at` joins the allowlisted public snapshot fields; no other repository data is retained.

# ADR-019: Owner-supplied atmosphere art and metadata-free raster assets

On 2026-12-13 the owner supplied two images (a blue moon and a planetary horizon) and asked for a richer, more ornamental site. They are used as decoration only: a moon inside the existing astrolabe in the hero, a lightly blurred, night-graded fixed atmosphere behind every page and a horizon panorama behind a glass card in Connection. Images are decoded and re-encoded through headless Chrome into WebP, which drops every source chunk; one original carried a 21 KB C2PA `caBX` content-credential record. The owner found a heavily blurred, veiled first version too faint, so the atmosphere is blurred only 1px and its luminance remapped (hue and detail kept) until the brightest decoded pixel is L 0.0456, under the 0.049 budget that keeps control borders at 3:1; obsidian then needs no veil. Parchment keeps a light veil. The hero art stays hidden below 580px so decoration never displaces the mobile introduction; the panorama is lazy and the atmosphere is 14 KB.

The content gate now refuses text, EXIF, XMP and C2PA metadata in every PNG/WebP asset (previously glyphs only) and refuses APP1/APP11/COM segments in JPEG headers.

# ADR-020: Cheap continuous motion and navigation-safe browser waits

Hosted runners are slower than development machines and render without a GPU. The browser gate failed intermittently in both workflows. Reproduced with CPU throttling, the causes were: (1) rotating square boxes inside the circular orrery widen scrollable overflow by up to 21%, so the overflow assertion depended on the rotation angle at measurement time; (2) animating full-viewport, backdrop-blurred, blended and masked layers forced software repaints every frame and pushed CDP calls past their 10 s limit; (3) three waits could be satisfied by the previous document mid-navigation. The orrery now clips its children, only the two thin orbits animate, and waits check the new URL and use optional access. `NEXUS_CPU_THROTTLE` is kept as a diagnostic.

After 6e5cb73 both hosted workflows still failed while every local variant passed, so the remaining cause is Linux-specific. Two follow-ups: grid tracks use `minmax(0,1fr)`/`min-width:0` and headings/quotes may break long words, because Linux runners substitute wider fonts for Georgia/Segoe UI (a Verdana proxy overflowed About by 20px at 320px in German); and on GitHub Actions the browser gate prints its failure as an `::error` annotation, which the public check-run API exposes without log access.

The annotation from 615d36a showed the remaining hosted failure: `{"code":-32602,"message":"Invalid InterceptionId."}` collected as a harness protocol error. On slow runners a navigation or abort can cancel an intercepted request before the harness answers it. Two held-request sites already tolerated exactly this; the general request handler did not. All fulfils now share one helper that ignores only `Invalid InterceptionId`; any other protocol error still fails the gate.

# ADR-021: Omit disciplines without public evidence

On 2026-12-13 the owner asked to remove the Industrial engineering atlas card that only said no public repository evidence was mapped. The atlas now renders only branches with evidence; an empty branch is omitted instead of disclosed. The Engineering disciplines section is unchanged.
