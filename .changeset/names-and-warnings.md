---
'@usevibejs/vibecn': patch
---

Name windows by the title that they contain:

- `Dialog`, `AlertDialog`, `Sheet` and `Drawer` no longer point to a title or description that does not exist, and follow a title with its own `id`.
- `PopoverTitle` and `PopoverDescription` name and describe their popover, which had no name.
- Tabs whose names have no Latin letters no longer share one id.

Report mistakes that only showed as missing content, in development: a window that opens without a name, `toast()` without a `<Toaster />`, a value of `Tabs` or `Select` that no tab or item has, and a `DataTable` column whose `accessorKey` no row has.
