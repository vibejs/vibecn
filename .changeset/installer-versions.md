---
'@usevibejs/vibecn': minor
---

`vibecn add` no longer stops when a dependency of a component has different content, and `--overwrite` replaces only the components that you name. A dependency that differs is kept and reported, together with the command that replaces it.

`vibecn.json` records the version and the digest of each installed file. With them the CLI can say whether you changed a file or whether it is the code of another version.

`vibecn add` stops when the application has a version of `@usevibejs/ui` that the components are not written for.

In the programmatic API, `overwrite` moved from the plan to its files, as `conflict`.
