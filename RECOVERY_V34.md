# V3.4 independent controlled Canvas fix laboratory
Baseline ceae5152f9c443452b455400610f6f8fc7ba17a3. No access to patensify.com, no original code, no deployment or integration into protected src.
## Candidate contract
Readback guard is narrowly scoped to signed-32-bit integer width/height with explicit zero. Returns a discriminated skipped result; valid off-DOM readbacks, negative extents and unrelated native exceptions pass through. Fractional/coercion cases intentionally remain native; not a universal exception suppressor. Scheduler uses per-owner opaque generation tokens, pending handle identity, invalidation and idempotent dispose; late delivery and cross-owner tokens rejected. Actual React layout-effect resize/unmount tested only in independent synthetic component.
## Evidence gates
Twelve isolated unit tests, paired native Canvas readbacks and deterministic scheduler races, actual React cleanup, native requestAnimationFrame cancellation, external browser requests prohibited, protected 8-file build hash manifest and historical evidence SHA-256. Original upstream cleanup/callback ownership HOLD, candidate integration NONE. Results pending CI.
