---
'@usevibejs/vibecn': patch
---

Popovers, hover cards, tooltips, menus, selects and comboboxes no longer use `window` in their setup, so that a page with one of them can render on a server once vibe.js can (0.2).
