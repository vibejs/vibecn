---
'@usevibejs/vibecn': minor
---

Ship the changelog, and mark the package as one that contains `.vibe` files (`"vibejs": { "sfc": true }`). From version 0.2 on, the core compiles and type-checks a component that is imported from `@usevibejs/vibecn/registry/` only with this mark. Components that `vibecn add` copies do not need it.
