# @usevibejs/vibecn

## 0.4.0

### Minor Changes

- 8fe719e: `DataTable` and `Dropzone` take `labels`, so an app can replace their English texts. The sort button of a column whose header is not a text is named by the id of the column.
- 64f6115: Search on a server with `Combobox`: `v-model:search` is the text in the input, and `:filter="false"` shows every item that the app loads for it. The label of the selected item stays in the input when the items change.

  Select, Combobox and Command follow the text of their items, so they show and search the new text after a change of the language.

- 6d2e173: Add Form, which connects VibeForm fields to `Field`: `FormField` renders the label, the description and the errors of a field and links them to its control, `FormErrorSummary` lists all messages of a form, and `useFormControl()` returns the same ids and attributes for custom layouts.
- 6e04bea: `vibecn add` no longer stops when a dependency of a component has different content, and `--overwrite` replaces only the components that you name. A dependency that differs is kept and reported, together with the command that replaces it.

  `vibecn.json` records the version and the digest of each installed file. With them the CLI can say whether you changed a file or whether it is the code of another version.

  `vibecn add` stops when the application has a version of `@usevibejs/ui` that the components are not written for.

  In the programmatic API, `overwrite` moved from the plan to its files, as `conflict`.

- 67bb75d: `LoginForm` needs its `submit` callback: without one it accepted a valid email and password and did nothing. Its messages are props now (`emailError`, `passwordError`, `submitError`), so an app can translate them. `add login-form` no longer asks for `@usevibejs/auth`, which the component does not import.
- 30f1794: Ship the changelog, and mark the package as one that contains `.vibe` files (`"vibejs": { "sfc": true }`). From version 0.2 on, the core compiles and type-checks a component that is imported from `@usevibejs/vibecn/registry/` only with this mark. Components that `vibecn add` copies do not need it.
- df02ff5: Add data-table, login-form, dropzone and language-switcher registry blocks so apps can install a table shell, a sign-in form, a file drop area and a locale switcher.

### Patch Changes

- 05ed19c: Call the listeners that an app puts on `ComboboxInput` (`input`, `keydown`), `MessageScrollerButton` (`click`) and `ToggleGroupItem` (`update:pressed`). The listeners of the component used to replace them without a message.
- b0fbfc0: Close the list of a combobox when the keyboard moves the focus out of it. It used to stay open over the page.
- a395581: Do not log an error when a combobox or a command menu is removed in the moment in which it closes, for example by the page that a selected item opens.
- 2e6b8df: Name windows by the title that they contain:

  - `Dialog`, `AlertDialog`, `Sheet` and `Drawer` no longer point to a title or description that does not exist, and follow a title with its own `id`.
  - `PopoverTitle` and `PopoverDescription` name and describe their popover, which had no name.
  - Tabs whose names have no Latin letters no longer share one id.

  Report mistakes that only showed as missing content, in development: a window that opens without a name, `toast()` without a `<Toaster />`, a value of `Tabs` or `Select` that no tab or item has, and a `DataTable` column whose `accessorKey` no row has.

- 14d2b40: Follow a changed `value` of a `NavigationMenuItem`. It kept the first one.
- fdd3b08: Point the npm homepage link to the documentation at https://vibecn.dev/docs.
- 596369d: Popovers, hover cards, tooltips, menus, selects and comboboxes no longer use `window` in their setup, so that a page with one of them can render on a server once vibe.js can (0.2).
- 03a203c: Share the space of a `ResizablePanelGroup` equally among the panels without a `defaultSize`. The first of them used to take all of it, and the others were not visible.
- 91cadc7: Make the documentation header responsive: an icon-only search on phones, a labelled menu
  button until the full navigation fits, highlighted current links and the main pages at the
  top of the mobile menu.
- 88c3144: Move the focus into the list of a `Select` that opens with Enter, Space or a click. It stayed on the trigger, so the arrow keys did nothing.
- 9125e39: Keep a tooltip open while the pointer is on its content (`closeDelay` is now 100 ms), and close tooltips and hover cards on Escape wherever the focus is, as WCAG 1.4.13 asks. `TooltipTrigger` also calls the pointer and focus listeners that an app puts on it.
- c748557: Add a "Made for vibe.js" section to the documentation homepage that links to vibejs.org and its tutorial.

## 0.3.0

### Minor Changes

- 897c377: Add the chat components: Attachment, Bubble, Marker, Message and Message Scroller. The theme gains the `shimmer`, `scroll-fade-x` and `scroll-fade-b` utilities they use.
- 6bb9992: Add Direction. Components read the text direction from the nearest `dir` attribute: in right-to-left text the horizontal arrow keys swap in Tabs, Toggle Group, Menubar, Calendar, Carousel and Resizable, submenus open with ArrowLeft, and floating content mirrors its side and alignment. `lib/collection.ts` exports `isRtl` and `logicalKey`.

### Patch Changes

- 7129be2: Place Select, Combobox and other floating content correctly on its first opening. A
  popovertarget click opened the state before the browser showed the popover, so the first
  measure saw no size and an end-aligned list overflowed its trigger.
- 8a24654: Redesign the documentation homepage with a new vibecn logo, an interactive workspace,
  24 filterable live examples and four preview accent palettes. Optimize the transparent
  black-and-white brand assets as WebP and add a matching favicon. Prevent embedded
  command menus from scrolling the page when their first item is initialized.
- d24eff6: Rebuild the documentation homepage around shadcn/ui's neutral theme with a tabbed showcase
  of composed screens (cards, dashboard, chat and sign in). Add a components index page and a
  dedicated examples page, and point the header links to them.
- 2d788cf: Refine the vibecn logo with an achromatic polished-chrome finish, beveled edges and
  optimized transparent WebP artwork for navigation, the homepage and the favicon.
  Preserve the metallic reflections across light and dark themes.
- 2fa9b1b: Use shadcn/ui's exact theme list and values, with light and dark variants, in the homepage
  showcase theme preview.

## 0.2.0

### Minor Changes

- d9d9052: Add Input OTP, Resizable, Scroll Area, Sonner, Tabs and Toggle Group, with a shared `lib/collection.ts` helper for keyboard navigation and a `toast()` store in `lib/toast.ts`. Toggle exposes its variant and size as data attributes.
- 37b1266: Add Calendar, Carousel, native SVG Chart and responsive Sidebar components, chart and sidebar
  theme tokens, and Date Picker and Data Table documentation patterns.
- 8f76a7c: Align the components with the current shadcn/ui styles. Button gains the `xs`, `icon-xs`, `icon-sm` and `icon-lg` sizes and a `form` prop, Badge gains the `ghost` and `link` variants, and CardHeader places CardAction in the top-right corner without extra classes. The theme adds popover tokens and sets the default border and outline colors.
- e439cd2: Add 20 components: Alert, Aspect Ratio, Avatar, Breadcrumb, Button Group, Checkbox, Empty, Field, Input Group, Item, Kbd, Native Select, Pagination, Progress, Radio Group, Slider, Spinner, Switch, Table and Toggle. Form controls build on native inputs, so keyboard behavior and form submission come from the browser.
- eb71894: Add Combobox, Command, Context Menu, Dropdown Menu, Menubar, Navigation Menu and Select. Menus share `lib/menu.ts` for focus, keyboard and submenu behavior; command menus and comboboxes keep focus in their input and track the active option with `aria-activedescendant`. Floating content can be anchored to a point.
- f799675: Add Accordion, Alert Dialog, Collapsible, Dialog, Drawer, Hover Card, Popover, Sheet and Tooltip. They build on native modal dialogs, the popover attribute and details elements, with a shared `lib/overlay.ts` helper for state and positioning. Button gains `popovertarget` and `popovertargetaction`, components let attributes override their `data-slot`, and the theme stops the page from scrolling behind a modal dialog.

## 0.1.0

### Minor Changes

- Initial release.
