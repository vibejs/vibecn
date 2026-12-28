---
'@usevibejs/vibecn': patch
---

Keep a tooltip open while the pointer is on its content (`closeDelay` is now 100 ms), and close tooltips and hover cards on Escape wherever the focus is, as WCAG 1.4.13 asks. `TooltipTrigger` also calls the pointer and focus listeners that an app puts on it.
