# Delivery board

## P0
- [x] NEX-001 Responsive shell, temporary sigil, two themes.
- [x] NEX-002 EN/TR/DE and persistent settings.
- [x] NEX-003 Public API pagination, snapshot fallback, safe rendering.
- [x] NEX-004 Search, language filter, sort, source/release links.
- [x] NEX-005 Node tests, launcher.
- [x] NEX-006 CI/deploy definitions (remote execution pending).
- [ ] NEX-007 Owner creates/selects repo, enables Pages, verifies remote sync/deploy. Owner authorized creation/push/publication on 2026-12-06. TheDEvorger/thedevorger.github.io created, protected Actions settings and workflow Pages enabled; initial remote run/live verification in progress.
- [x] NEX-008 Owner approves copy and provisional sigil. Owner authorized publication of the prepared version on 2026-12-06. Existing copy/provisional art is preserved for this release; no canonical alphabet source or new personal qualifications assumed.

## P1
- [x] NEX-101 Project details with accessible metadata and sanitized README rendering; hostile HTML fixtures must not execute. Implemented bounded DOM-only Markdown, public ownership checks, retry, cancellation and keyboard dialog. Node/browser evidence in docs/QA.md.
- [x] NEX-102 Release/download catalogue, trusted asset URLs, empty state and tags; no automatic downloads. On-demand project catalogue, prerelease/filename search, pagination/asset limits and partial/error states; real Core releases verified.
- [x] NEX-103 Technology atlas with documented source and methodology. Primary-language repository counts, unknown labels, partial coverage and working catalogue filters; no proficiency/code-volume claims.
- [ ] NEX-104 Owner-approved multilingual CV and print/PDF. **Owner input:** verified CV text, approved contact details and EN/TR/DE wording are not supplied. No biography or qualifications invented.
- [x] NEX-105 Test pagination, remote errors, CI browser smoke checks for mobile, desktop, themes and keyboard. 62 Node tests and 20 browser scenarios pass locally on Node 22.23.5. CI definitions include the runner; actual remote execution remains NEX-007.
- [x] NEX-106 WCAG 2.2 AA contrast and keyboard audit. Scoped audit and corrections complete; measured evidence and untested areas are explicit in docs/QA.md. Full WCAG conformance is not claimed.
- [x] NEX-107 SEO, canonical URL, sitemap and share metadata. Idempotent build generator uses configured Pages output, supports root/project paths and includes 1200×630 social card. Deployment, crawling and remote preview verification remain NEX-007.

## P2
- [ ] NEX-201 Chronicles: safe Markdown, locale fallback and indexes. Reusable bounded renderer exists (NEX-101); owner-approved article content, publication scope and locale fallbacks remain to be defined.
- [ ] NEX-202 Playground: approved sandboxed browser demos. Owner-approved demos/sources and sandbox capabilities are not supplied.
- [x] NEX-203 Curated roadmap, no invented dates. Five multilingual product milestones curated from the supplied plan; available/content-needed/planned/assets-needed states, no delivery dates or inert action buttons. A consistency test verifies milestone status against TASKS.md; browser matrix verifies localized roadmap content.
- [x] NEX-204 Contribution metrics with limitations disclosed. On-demand public event categories/dates for verified current owner repositories, limited to 300 events/30 days; explicit delay/coverage/methodology and no commit/productivity/full-history claims. Twelve unit tests, locale/theme browser matrix and live API check passed.
- [ ] NEX-205 React/TypeScript migration ADR, lockfile and parity tests. Deferred by the dependency-free native-ESM v0.1 contract; no unapproved framework migration.
- [ ] NEX-206 Integrate canonical 240 glyph assets after owner supplies source/rules. Source/rules not supplied; provisional geometry remains explicitly provisional.

## Verification record · 2026-12-05

All supplied project/role/skill files were inspected. GitHub integration, security/architecture and QA specialists were actually launched. Applied repository skills: feature-delivery, github-sync, content-localization, design-review. Current result: 62/62 Node tests; 20/20 Chrome scenarios; verified public snapshot (13 repositories); no push/deploy. See docs/QA.md and docs/DECISIONS.md for evidence and tradeoffs.

Next owner decisions: repository and publication authorization (NEX-007), review current copy/provisional art (NEX-008), provide approved multilingual CV (NEX-104). Then execute and verify the real Pages pipeline before opening further content-dependent P2 slices.
