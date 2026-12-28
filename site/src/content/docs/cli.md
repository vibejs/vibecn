---
title: CLI
description: Use the vibecn CLI to add components to your application.
order: 3
---

The CLI ships in the `@usevibejs/vibecn` package. Run it with your package manager's runner, or install it as a development dependency.

```bash
pnpm dlx @usevibejs/vibecn@latest <command>
```

## init

Creates `vibecn.json`, the theme stylesheet and `vibecn.LICENSE`.

```bash
vibecn init
```

`init` requires `@usevibejs/ui` in your `package.json`. Existing files are never replaced unless you pass `--overwrite`.

## add

Copies components, the shared class utility and the license notices into your project.

```bash
vibecn add button card
vibecn add --all
```

Dependencies between components are resolved automatically. A file that already exists with identical content is skipped. Your changes are never lost:

- A component that you name and that has different content stops the installation. Review it, then pass `--overwrite` to replace it.
- A dependency that has different content is kept, also with `--overwrite`. The command names the file, says whether you changed it or whether it is the code of another vibecn version, and prints the command that replaces it.

`add` stops when the application has a version of `@usevibejs/ui` that the components are not written for.

## list

Shows the available components.

```bash
vibecn list
```

## Options

| Option              | Description                                                        |
| ------------------- | ------------------------------------------------------------------ |
| `--cwd <directory>` | The application root. Defaults to the current directory.           |
| `--dry-run`         | Checks for conflicts and prints the plan without writing anything. |
| `--overwrite`       | Replaces files whose content differs. See [add](#add).             |
| `--json`            | Prints one JSON result, for scripts and tools.                     |
| `--help`            | Shows the usage.                                                   |
| `--version`         | Shows the version.                                                 |

## Safety

- Every destination is checked before anything is written. Paths outside the application and symbolic links are rejected.
- The whole plan is validated first, then checked again right before writing.
- The CLI never edits `package.json`, never runs a package manager and never changes existing stylesheets. It prints the dependencies you need instead.
- Components come from the registry bundled in the package. The CLI never downloads code.

## vibecn.json

```json
{
  "version": 1,
  "paths": {
    "components": "src/components/ui",
    "lib": "src/lib",
    "styles": "src/vibecn.css"
  },
  "installed": {
    "src/lib/utils.ts": "0.4.0+sha256.d6cf1d2c…",
    "src/components/ui/Button.vibe": "0.4.0+sha256.1b0c5a9e…"
  }
}
```

`add` writes `installed`: the vibecn version and the digest of each file. Commit it with the components, because it is how the CLI tells your changes from the code of another version.

Edit the paths to place files elsewhere. They must stay inside your application. If you move the stylesheet, move the generated file too.
