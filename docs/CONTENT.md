# Approved content contracts

Nexus 2.0 keeps editorial information separate from GitHub statistics. No CV,
career history, article, demo or canonical glyph source was supplied for this
delivery. No example records or private drafts were added to `site/`. The empty
content bundle produces hidden sections and makes no article, demo or PDF request.

`site/src/content.mjs` validates a versioned document through
`parseApprovedContent(raw, validatedRepositories, options)`. Passing `null`
returns an empty bundle. A supplied document requires `schemaVersion: 1`; its
optional collections are `journey`, `cv`, `laboratory`, `glyphs` and `principles`.
Unknown document and record fields, drafts and malformed values fail closed.
Only parser-produced, deeply immutable bundles can enter the content renderer.
`renderApprovedContent(mounts, bundle, {locale, translate})` accepts optional
mounts for those five collections and hides every empty mount.

## Publication process

1. Keep proposed content, CVs and assets outside `site/` and outside Git when
   private. Marking a draft as hidden in JavaScript does not keep its source
   private: everything inside `site/` is a public deployment artifact.
2. Obtain the owner's approval for the complete EN/TR/DE personal copy, dates,
   contact scope, assets, source links and publication scope. Review article
   rights, demo hosting and canonical glyph provenance separately. A public
   repository is evidence for a project, not approval of a biography.
3. Prepare only approved records. Every record requires a stable lowercase
   hyphenated `id`, `publicationStatus: "approved"`, a `repositoryFullName`
   matching the validated current public catalogue and a `sourceUrl` within
   that exact GitHub repository, without query parameters. The publication field records an actual owner
   decision; the parser cannot establish consent by itself.
4. Run validation with the current normalized catalogue before copying approved
   data or assets into the public tree. An absent/private/foreign repository,
   missing translation or invalid link must be resolved, rather than silently
   publishing the record. Then integrate the approved bundle into the existing
   app mounts and run Node and real-browser checks, including the new content.
5. Inspect the final `site/` artifact. Obtain separate push/deploy authorization
   before publishing Nexus 2.0. This delivery does not grant publication rights.

No live content editor, upload endpoint, personal document crawler or additional
storage is introduced. Content values are ordinary text; HTML is never parsed.

For personal records, `sourceUrl` identifies the owner's approved **public
statement or version** in a current public repository. It is not a requirement
to upload the original CV, diploma, private employment record or other evidence.
Keep those originals private. If no suitable public statement is approved, leave
the record out rather than exposing the underlying document to satisfy the
schema. A source link provides provenance; the owner still approves the facts.

## Fields by content type

All short personal/editorial labels use dictionaries with exactly `en`, `tr`
and `de`. Each required value must contain nonempty text. Unknown values remain
absent; the renderer does not invent employers, education or contact details.

| Collection | Additional required fields | Optional fields and behavior |
|---|---|---|
| `journey[]` | `type` (`career` or `education`), `start` (`YYYY-MM-DD`), `titles`, `descriptions` | `end` is a real date or null. End cannot precede start. Newest start comes first. Maximum 80 entries. |
| `cv` | `titles`, `summaries`, nonempty `sections[]` | Each section has `id`, `headings`, `texts`. Optional `pdfs` maps supplied locales to `assets/cv/<name>.pdf`. No fake PDF or translation fallback. Maximum 20 sections. |
| `laboratory[]` | `slug`, `titles`, `summaries`, `type`, `status`, `sourceLocale` | `updatedAt` is a real date or null; no invented publication date. Maximum 80 entries. |
| `glyphs[]` | `names`, `transliteration`, `version`, `asset` | Only dedicated `assets/glyphs/<name>.png` or `.webp`; source/approval fields remain required. Maximum 240 entries; count does not imply complete canon. |
| `principles[]` | `titles`, `descriptions` | At most 12 approved principles. Existing published motto remains valid; no additional lore is inferred. |

`laboratory` status is one of `concept`, `prototype`, `active`, `released` or
`archived`. An article adds `content`, a map of real Markdown translations. It
must include `sourceLocale`. The index uses the requested translation when
present and otherwise labels the source language explicitly. Each body reuses
the existing bounded DOM-only Markdown parser; hostile HTML remains text,
images do not load, and unsafe links remain inert. Native disclosures provide
keyboard access to full articles without adding routes or backend requests.
Article DOM is created only when opened, limiting initial work for long indexes.

A demo adds `demoUrl` instead of inline content. Its credential-free HTTPS
origin must appear in the separately reviewed `demoOrigins` configuration and
must differ from `siteOrigin` (default `https://thedevorger.github.io`). A native
disclosure creates the iframe only after selection, with `sandbox="allow-scripts"`,
no same-origin/forms/popups/navigation/download permissions and a no-referrer
policy. Closing removes the frame. This isolates browser execution; it does not
certify demo contents. Hosting, consent, dependencies and actual behavior still
require review before adding a real demo.

Review the entire approved demo URL, including any functional query parameters
and fragments, for secrets and private identifiers. Demo URLs are public source
and are sent to the demo host when selected; they must never contain tokens,
credentials or private sharing links. Source-evidence URLs reject query strings
entirely. The runtime additionally checks the actual document origin before
rendering a demo, protecting alternate previews and custom-domain hosting.

The CV renderer exposes `data-print-cv` for print styles and an explicit system
print action. The browser can save an approved CV as PDF; only supplied actual
PDF assets receive links. No empty CV or timeline appears while owner input is
missing. Local PDF/raster path validation does not prove a file exists or is
approved: inspect supplied bytes and check links before adding data.

The complete serialized document is limited to 2 MiB, article bodies retain the
Markdown byte/line/node budgets, IDs/slugs must be unique in each collection,
and sources cannot escape repository ownership through deceptive hosts,
credentials, protocol-relative URLs, encoded paths or traversal. No editorial
record can overwrite GitHub counts or API repository metadata.

## Verification and remaining inputs

`tests/content.test.mjs` covers approval and schema gates, current-catalogue
identity, hostile URLs, real dates/order, locale fallback, print actions,
dedicated glyph assets, immutability, hidden empty mounts, inert hostile
Markdown, user-initiated sandbox creation and translation-key parity. Fixtures
are test-only and describe no actual career, article, demo or glyph.

Real CV text/contact scope, career/education records, publication-approved
articles and translations, approved demo sources/origins, and the canonical
240 glyph assets/rules remain owner inputs. Test fixtures establish component
behavior; they do not authorize or establish production content.

## Read-only prepublication audit

Run `npm run content:check` before reviewing an artifact. CI runs it, and the Pages build repeats it after snapshot/metadata generation. It reads only the public tree and prints counts or error codes. It does not copy, modify or publish documents.

The audit supports `--site-root <review-copy>` and `--content <approved-json-outside-site>` for an isolated review. Optional `--site-origin <https-origin>` and repeated `--demo-origin <reviewed-https-origin>` configure actual approved demo hosts; hosts are never inferred from a record claiming its own approval. The current app still receives no personal content until an approved bundle is deliberately integrated.

Checks include duplicate decoded JSON keys, current public snapshot fields/identity, approval/locale/source contracts, exact permitted data files, private/draft/hidden paths, symlinks/hardlinks, case collisions, byte/count limits and credential patterns. CV/glyph assets must exist, be referenced uniquely and use the expected media signature/structure. Orphan personal assets cannot be hidden merely by omitting their UI entry. SVG external/active features and obvious PDF actions are rejected. These are scoped checks, not a complete document sanitizer or antivirus guarantee; approved original files still need owner review.

`data/project-evidence.json` has a separate public-facts contract. Core, Vector and WorldBuilder summaries reference the observed public README at an immutable commit and supply real EN/TR/DE summaries and sourced technologies. This file contains technical project facts, not owner biography, personal contribution roles or an approval to publish CV/contact details. Raw evidence/review downloads remain ignored outside the public tree.
