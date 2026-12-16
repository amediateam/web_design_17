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
