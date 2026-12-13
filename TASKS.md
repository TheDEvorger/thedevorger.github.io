# Delivery board

## Owner requests · 2026-12-13

- [x] NX2-170 P1 Featured projects rank by latest public code push, not stars; `pushed_at` allowlisted in snapshot and content gate (ADR-018). Committed e3003ac; its Pages deploy failed in the pre-publication browser step, then 3bdd2a8 deployed successfully (run 49146350328) and production serves both changes.
- [x] NX2-180 P1 Owner-supplied moon/horizon art as hero orrery, blurred atmosphere, glass surfaces and Connection panorama; metadata-free WebP and every-asset metadata gate (ADR-019). 134/134 Node, content audit, 79/79 Chrome; worst-case image contrast in QA.md. Mobile hero art stays hidden. Background later re-graded (1px blur, no veil) after owner review.
- [x] NX2-190 P1 Browser gate on hosted runners. The public annotation added in 615d36a named the remaining cause: `Invalid InterceptionId` when the harness answered a request the page had already abandoned (Deploy 49155652238; CI passed). Every fulfil now goes through one helper that tolerates only that case. Earlier findings: Reproduced locally with `NEXUS_CPU_THROTTLE` (CDP CPU throttling): rotating square boxes widened scrollable overflow; continuous blended/masked/full-viewport animations stalled CDP calls past 10 s; three waits could pass on the previous document during navigation. Fixed by clipping the orrery, keeping only the thin orbits animated and binding waits to the new URL. 79/79 at 1×, 4× and 6× throttling.

## Nexus 2.0 · 2026-12-06 (local development; no publication permission)

Additional refinement slice (same local working tree; previous changes preserved):

- [x] NX2-130 P1 Public-source technical briefs for Core/Vector/WorldBuilder in EN/TR/DE; immutable README commit sources, current-catalogue validation and sourced atlas technologies. No personal contribution narrative. Depends: NX2-020/030.
- [x] NX2-140 P1 Shareable catalogue/project URLs, origin/archive filters, clear action, clipboard fallback and Back/Forward lifecycle; forty-card initial rendering and isolated search/theme updates. Depends: NX2-010/020/070.
- [x] NX2-150 P0 Read-only content/artifact gate before publication: duplicate JSON keys, approved schemas, provenance, local assets, links, private paths and obvious active media; CI/Pages gates preserve permissions. Depends: NX2-040/050/080 infrastructure.
- [x] NX2-160 P1 Final refinement: 132/132 Node and 79/79 Chrome, zero JS errors; 108 captures, scoped 360/1280px FCP/LCP/CLS and zero external startup requests. Mobile initial CLS 0.0034 after menu fix; docs/QA.md records conditions/limits. Baseline was 105/75. No Lighthouse score inferred.

- [x] NX2-001 P0 Baseline/source audit. Node 22.23.5: 62/62 Node, 20/20 Chrome before changes; docs/NEXUS_2_PLAN.md. Dependencies: none.
- [x] NX2-010 P0 Compact hero, six destinations, keyboard mobile menu and direct project evidence. Depends: NX2-001.
- [x] NX2-020 P0 Explicit automatic metadata ranking, current public identities, shared cards and verified README/details; no invented case studies. Depends: NX2-010. Owner-curated narratives/assets remain optional input.
- [x] NX2-030 P1 Accessible evidence relationships, three disciplines, public language/project links and independent objective distribution. Depends: NX2-020.
- [ ] NX2-040 P1 **Partial / owner input:** approved multilingual timeline/CV/PDF contracts, renderer and print infrastructure implemented/tested; career/CV records missing. Existing About/links preserved. Depends: NX2-020.
- [ ] NX2-050 P1 **Partial / owner input:** article/experiment schema, indexed locale fallback, safe Markdown and isolated on-demand demos implemented/tested; approved article/demo content missing. Depends: NX2-040 infrastructure.
- [x] NX2-060 P1 Central on-demand multi-repository Forge, search, metadata/digest, serial bounded requests, refresh/cancel and rate-limit recovery. Depends: NX2-001.
- [x] NX2-070 P0 Static catalogue, stale/partial/source status, bounded requests, refresh/cancel and Retry-After; previous snapshot preserved. Depends: NX2-001.
- [ ] NX2-080 P2 **Partial / assets blocked:** existing design principles presented; validated canonical registry/gallery ready. Original 240 glyph files/rules absent (NEX-206). Depends: NX2-050 infrastructure.
- [x] NX2-090 P1 Seven capability milestones linked to task board; content/assets missing states, no invented dates. Depends: NX2-020/NX2-060.
- [x] NX2-100 P0 SEO/404/security/accessibility/budget gate complete: 105/105 Node, 75/75 Chrome, 320–1440px × EN/TR/DE × two themes; 107 captures, contrast minima in docs/QA.md. Real toolbar zoom, screen readers and Lighthouse remain unmeasured. Depends: implemented slices.
- [x] NX2-110 P2 Visible local command palette, Ctrl/Cmd+K, search, arrows/Enter/Tab/Escape and focus restoration. Depends: NX2-010/NX2-020/NX2-060.
- [ ] NX2-120 P2 **Deferred:** no service worker/manifest; stale-sensitive API data already has a static snapshot. Cache lifecycle/update validation requires a separate justified slice. See ADR-015.

Unchecked content tasks remain unchecked: infrastructure is not publication of owner content. Final scoped evidence is recorded in docs/QA.md. No current P0 technical blocker; only approved content/assets and the explicitly deferred PWA remain. Git branch main; no commit/push/deploy. Three specialist agents were actually launched (GitHub/Forge, approved content/localization, QA/security); coordinator integrated UX/frontend/docs.

## P0
- [x] NEX-001 Responsive shell, temporary sigil, two themes.
- [x] NEX-002 EN/TR/DE and persistent settings.
- [x] NEX-003 Public API pagination, snapshot fallback, safe rendering.
- [x] NEX-004 Search, language filter, sort, source/release links.
- [x] NEX-005 Node tests, launcher.
- [x] NEX-006 CI/deploy definitions and successful remote execution (2026-12-06).
- [x] NEX-007 Owner creates/selects repo, enables Pages, verifies remote sync/deploy. Authorized 2026-12-06; TheDEvorger/thedevorger.github.io created, origin/main pushed, CI run 47611684912 and Pages run 47611684860 succeeded. HTTPS https://thedevorger.github.io/ and 16 real-browser production checks passed; artifact SHA-256 and 22-file site boundary verified. Main blocks force-push/deletion; Pages environment accepts main only.
- [x] NEX-008 Owner approves copy and provisional sigil. Owner authorized publication of the prepared version on 2026-12-06. Existing copy/provisional art is preserved for this release; no canonical alphabet source or new personal qualifications assumed.

## P1
- [x] NEX-101 Project details with accessible metadata and sanitized README rendering; hostile HTML fixtures must not execute. Implemented bounded DOM-only Markdown, public ownership checks, retry, cancellation and keyboard dialog. Node/browser evidence in docs/QA.md.
- [x] NEX-102 Release/download catalogue, trusted asset URLs, empty state and tags; no automatic downloads. On-demand project catalogue, prerelease/filename search, pagination/asset limits and partial/error states; real Core releases verified.
- [x] NEX-103 Technology atlas with documented source and methodology. Primary-language repository counts, unknown labels, partial coverage and working catalogue filters; no proficiency/code-volume claims.
- [ ] NEX-104 Owner-approved multilingual CV and print/PDF. **Owner input:** verified CV text, approved contact details and EN/TR/DE wording are not supplied. No biography or qualifications invented.
- [x] NEX-105 Test pagination, remote errors, CI browser smoke checks for mobile, desktop, themes and keyboard. 62 Node tests and 20 browser scenarios pass locally on Node 22.23.5. The same 62 Node/20 browser gates passed in remote GitHub Actions; production has 16 additional live checks (NEX-007).
- [x] NEX-106 WCAG 2.2 AA contrast and keyboard audit. Scoped audit and corrections complete; measured evidence and untested areas are explicit in docs/QA.md. Full WCAG conformance is not claimed.
- [x] NEX-107 SEO, canonical URL, sitemap and share metadata. Idempotent build generator uses configured Pages output, supports root/project paths and includes 1200×630 social card. Actual HTTPS canonical/sitemap/robots/social PNG verified in NEX-007; external search indexing and social-platform caches are not claimed.

## P2
- [ ] NEX-201 Chronicles: safe Markdown, locale fallback and indexes. Reusable bounded renderer exists (NEX-101); owner-approved article content, publication scope and locale fallbacks remain to be defined.
- [ ] NEX-202 Playground: approved sandboxed browser demos. Owner-approved demos/sources and sandbox capabilities are not supplied.
- [x] NEX-203 Curated roadmap, no invented dates. Five multilingual product milestones curated from the supplied plan; available/content-needed/planned/assets-needed states, no delivery dates or inert action buttons. A consistency test verifies milestone status against TASKS.md; browser matrix verifies localized roadmap content.
- [x] NEX-204 Contribution metrics with limitations disclosed. On-demand public event categories/dates for verified current owner repositories, limited to 300 events/30 days; explicit delay/coverage/methodology and no commit/productivity/full-history claims. Twelve unit tests, locale/theme browser matrix and live API check passed.
- [ ] NEX-205 React/TypeScript migration ADR, lockfile and parity tests. Deferred by the dependency-free native-ESM v0.1 contract; no unapproved framework migration.
- [ ] NEX-206 Integrate canonical 240 glyph assets after owner supplies source/rules. Source/rules not supplied; provisional geometry remains explicitly provisional.

## Verification record · 2026-12-05

All supplied project/role/skill files were inspected. GitHub integration, security/architecture and QA specialists were actually launched. Applied repository skills: feature-delivery, github-sync, content-localization, design-review. Current result: 62/62 Node tests; 20/20 Chrome scenarios; verified public snapshot (13 repositories); no push/deploy. See docs/QA.md and docs/DECISIONS.md for evidence and tradeoffs.

Next inputs: approved multilingual CV/contact scope (NEX-104), verified article content (NEX-201), approved sandbox demo sources (NEX-202), canonical glyph files/rules (NEX-206). Native-ESM v0.1 remains unchanged; framework migration stays deferred under NEX-205.

## Verified publication · 2026-12-06

Owner explicitly authorized creation/push/publication with security priority. First released commit: 6c5a4c7085523410dd04c224b56a3f3297751602. [CI](https://github.com/TheDEvorger/thedevorger.github.io/actions/runs/47611684912) and [Pages](https://github.com/TheDEvorger/thedevorger.github.io/actions/runs/47611684860) both succeeded. [Actual site](https://thedevorger.github.io/) passed 16/16 real-browser checks across three languages/two themes/mobile and desktop, with zero console errors and 14 public repositories. Security/API/HTTPS/artifact evidence is in docs/QA.md. The earlier 2026-12-05 record is the pre-publication baseline, not the final status.
