# PATENSIFY V1 — preliminary public evidence
Status: PARTIAL / HOLD. Date: 2026-12-16.
Reference: https://patensify.com/en/
Repository is public. Do not publish original proprietary source, source-map sourcesContent, secrets, or third-party media. No deployment.

## Actual observations
- Direct local curl to the reference failed: curl (6) Could not resolve host: patensify.com. No raw HTML or JS bytes received.
- Web-rendered text of /en/ was available. It exposes nine chapters, language links EN/PT/ES, theme control, FAQ, pricing, blog, legal and comparison links.
- Public route evidence: /en/, /pt/, /es/, /en/pricing/, /en/blog/, /en/privacy/, /en/terms/, /en/data-deletion/, /en/instagram-vs-patensify/, /en/blog/who-engages-with-your-stories/.
- Older indexed home content differs materially from current rendered text. Older pricing also differs; do not mix baselines.
- /robots.txt and /sitemap.xml were not accessible via the web reader. Actual HTTP status unknown.
- Vite, React, React Router and lazy original modules: unverified. They are chosen candidate stack only.
- No bundle, map, original filename, module ID, API route or environment variable has been recovered.
- Prototype uses independently authored text, synthetic data, original CSS, no original assets and no real authentication. It is not pixel parity. Legal/editorial/locale pages use marked reference placeholders.

## Proposed mapping (not a recovered module map)
| Observed surface | Candidate files |
| --- | --- |
| Home and nine chapter headings | src/pages/Landing.tsx, src/data/scenes.ts |
| Navigation, languages, theme | src/components/Layout.tsx, src/components/SceneNav.tsx, src/hooks/useTheme.ts, src/hooks/useActiveScene.ts |
| Demonstrative reveal and other chapter previews | src/components/ScenePreview.tsx |
| Conversation example | src/components/ConversationDemo.tsx |
| Audience comparison | src/components/AudienceChart.tsx |
| FAQ surface | src/components/Faq.tsx |
| Pricing and blog | src/pages/Pricing.tsx, src/pages/Blog.tsx |
| Legal, comparison, known article | src/pages/Reference.tsx |
| Routing | src/app/App.tsx, src/config/routes.ts |
| Synthetic data and helpers | src/utils/demo.ts |
| Service boundary | src/services/README.md |

## Acceptance
SourceMap discovery: HOLD pending direct public HTTP inspection.
Original module graph: HOLD. Build and browser parity: NOT_RUN at authoring.
Local build instructions: Node 22, npm install, npm test, npm run build, npm run dev.
No lockfile generated yet: npm registry unavailable in authoring environment; CI should generate an install lockfile as evidence, not claim reproducibility before it is tracked.

## V1.1 — Closing historical CI / artifact audit
Historical workflow 49776678641 (baseline 602c5d40ebd27d1a3b7c7e79fb6217e70fa8e1a9): both jobs completed success; 7/7 fixture tests, 0 failures; TypeScript and Vite 6.4.1 candidate build PASS. Supersedes V1 pending statuses above, but not the parity limitations.
Both artifact ZIPs independently downloaded, tested for CRC, and matched GitHub digests:
- 16987489589 production-audit-metadata: 6eda00785d892311b5ecf7b8c61efae91ef94b9dadbe98f36928c636be7c6817.
- 16986699392 candidate-build-evidence: 6b5368909280e17add039bc4012abebe6fc45ed2c959d5d8997ceb99ca279be5.
- Audit JSON SHA-256 f3bb64de4b1ab9231e433b00950accdcd8f7135a9aa98f59d8c3f2fb40ef6a28.
- Lockfile SHA-256 1f1e9f7ac58af7db187c2c351aedaca1e42036ba73244fd3fdfb5605ea8c9c95; 63235 bytes, 124 package records including root; 123 resolved URLs use registry.npmjs.org. Root dependencies match package.json.
Audit JSON: 94 distinct paths, 53 HTTP 200 (10 HTML, 2 metadata, 39 JS, 2 CSS), 41 HTTP 404 (all standard sibling maps), no HTTP 403/429, queue exhausted. No header/comment or valid inline source maps discovered. This is bounded absence, not global absence.
39 JS = 13 entries (10 page entries and 3 distinct client-routing entry paths) + 26 chunks; total JS 1268241 bytes; CSS 231132 bytes. /robots.txt and /sitemap.xml now HTTP 200.
271 unique edge records: 114 HTML assets, 116 regex-based import hints, 41 sibling-map probes. All edge targets have a recorded HTTP result. Not a verified AST graph. 53 reported content hashes, 52 unique. Duplicate hash 953e12341c29681bfd9dd456a69beba3368d2cc512726119024c6e0583025ef1 at chunk-DwnYu8HN.js and chunk-BqROzT7W.js (231205 bytes each). Original resource hashes are reported measurements, not independently recomputed from original bytes (not retained).
Entry naming /assets/entries/entry-client-routing.*.js and /assets/entries/src_pages_*.js is consistent with Vike/Vite; framework identity, versions, original routing configuration and module-level reconstruction remain HOLD pending signatures. Different routing entries and styles may indicate multiple build contexts; do not merge them as a single confirmed build.
No candidate UI defect established by build-only evidence; no UI changes. Browser acceptance, original APIs, auth, module source, pixel parity HOLD/NOT_RUN. A one-time acceptance workflow will transfer verified historical artifacts by exact run ID and hashes, test npm ci, compare candidate build, and inspect only previously successful URLs for framework fingerprints. No new map guessing, no public deployment.

## V1.1 exact evidence promotion
Historical audit JSON and lockfile validated against independently checked SHA-256. npm ci and TypeScript/Vite build PASS; 8/8 candidate dist files byte-identical to historical archive. Framework report: INFERRED_HOLD; matched 2/3 previously observed resources; Vike false, Vite marker true, React marker false. Exact versions and original module graph remain HOLD. Workflow 49777402468.
