# V3.3 Canvas lifecycle and navigation race
Baseline 0448389400d1cd121c09939bf1a26e306f61aabb. Preserve earlier evidence, 52 historical files, 21 tests, 8 build files, 190 JS, 777 AST edges, 5 static + 2 historical browser metadata, FAQ 3/3, scroll 12/12 and 127 samples, V3.2 10 contexts and 6 roundtrips. No repeat static or successful navigation audits.
## Experiment
Twelve fresh desktop contexts: four dwell timings (0, 100, 1000, 2500 ms) with and without wrappers, plus two dwell timings with resize from 1440x900 to 1280x720 in both conditions. Normal trusted navigation only. Observe canvas dimensions, readback argument types/values, exceptions, DOM mutations, rAF counters and cross-route callbacks; rethrow unchanged. No direct synthetic failing readbacks on production. DOM detach is not React cleanup proof. No original source persisted. Stop on access restrictions. No deployment or candidate integration.
## Acceptance
Pending CI and artifact review. Historical getImageData operation attribution accepted; runtime cause remains HOLD.
