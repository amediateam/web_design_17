# V3.2 — Responsive navigation and exception isolation
Baseline b141a46e972014a7384f0aa499e915bf506fced1. Historical 52/52 V2 files matched by Git tree. Preserve 21 tests, 8 candidate build files, 190 JS, 777 AST records, 5 static and 2 browser metadata files, 3 FAQ toggles, 12 scroll targets and 127 samples. Do not rerun successful audits.
## Experiment
Fresh contexts for each of three pricing links on each narrow viewport. Record visibility, layout and center hit-testing, actionability trial, click, URL, back, and back URL independently. Exercise explicitly labeled menu separately regardless of visible pricing links. Two independent desktop trials with Canvas exception observation (rethrow original exception unchanged). Analyze only matched chunk bytes already received by browser at historical stack coordinates; no source exported. Restricted public same-origin GET/HEAD, stop on 401/403/429 for document/script/style. No force clicks, credentials, deployment or candidate UI changes.
## Acceptance
Pending CI and artifact inspection. Navigation, menu and underlying exception attribution remain HOLD until evidence.
