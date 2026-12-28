---
'@usevibejs/vibecn': minor
---

Every component renders on a server and hydrates. A page with a `Toaster` or a message list failed to render before.

- **Breaking:** The list of toasts belongs to the mounted `Toaster`, so that the visitors of a server do not share it. `lib/toast.ts` no longer exports `toasts`, and the toasts of a `Toaster` go when it is unmounted.
- `Calendar` waits for the browser to show the current month, because the clock of the server can be in another one.
