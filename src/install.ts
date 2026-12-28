import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { findPackageJSON } from 'node:module';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveItems } from './registry.ts';

export interface Config {
  version: 1;
  paths: { components: string; lib: string; styles: string };
  /** Installed files, each with its version and digest: `0.4.0+sha256.2c26b46b…`. */
  installed?: Record<string, string>;
}

interface Entry {
  path: string;
  content: string;
  /** What to do with a file that has different content. */
  conflict: 'stop' | 'keep' | 'overwrite' | 'update';
  /** The registry item to name to replace the file. */
  item?: string;
}

export interface PlannedFile extends Entry {
  action: 'create' | 'overwrite' | 'skip' | 'keep' | 'update';
  /** How the existing file differs. */
  reason?: string;
}

export interface InstallPlan {
  root: string;
  files: PlannedFile[];
  dependencies: string[];
}

const { version, peerDependencies } = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as { version: string; peerDependencies: Record<string, string> };
export { version };

const digest = (content: string): string =>
  `sha256.${createHash('sha256').update(content).digest('hex')}`;
const serialize = (config: Config): string => `${JSON.stringify(config, null, 2)}\n`;

const assets = fileURLToPath(new URL('../registry/', import.meta.url));
const asset = (path: string): string => readFileSync(join(assets, path), 'utf8');

/** Resolve inside the real application root, rejecting links including dangling links. */
export function destination(root: string, path: string): string {
  if (
    isAbsolute(path) ||
    /[\\:\0]/.test(path) ||
    path.split('/').some((part) => !part || part === '.' || part === '..')
  ) {
    throw new Error(`Invalid destination "${path}". Use a relative path inside the application.`);
  }
  let current = root;
  const parts = path.split('/');
  for (const [index, part] of parts.entries()) {
    current = join(current, part);
    const stat = lstatSync(current, { throwIfNoEntry: false });
    if (stat?.isSymbolicLink()) throw new Error(`Refusing symlink destination "${path}".`);
    if (stat && index < parts.length - 1 && !stat.isDirectory()) {
      throw new Error(
        `Invalid destination "${path}". A parent must be a directory and a target must be a regular file.`,
      );
    }
  }
  return current;
}

function validateConfig(value: unknown): Config {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('version' in value) ||
    value.version !== 1 ||
    !('paths' in value)
  ) {
    throw new Error(
      'Invalid vibecn.json. Expected version 1 and paths.components, paths.lib and paths.styles.',
    );
  }
  const paths = value.paths;
  if (
    typeof paths !== 'object' ||
    paths === null ||
    !('components' in paths) ||
    typeof paths.components !== 'string' ||
    !('lib' in paths) ||
    typeof paths.lib !== 'string' ||
    !('styles' in paths) ||
    typeof paths.styles !== 'string'
  ) {
    throw new Error(
      'Invalid vibecn.json. Expected version 1 and paths.components, paths.lib and paths.styles.',
    );
  }
  if (!paths.styles.endsWith('.css')) throw new Error('The theme destination must end in .css.');
  const installed = 'installed' in value ? value.installed : {};
  if (
    typeof installed !== 'object' ||
    installed === null ||
    !Object.values(installed).every((record) => typeof record === 'string')
  ) {
    throw new Error('Invalid vibecn.json. Remove "installed" and add the components again.');
  }
  return {
    ...value,
    version: 1,
    paths: { components: paths.components, lib: paths.lib, styles: paths.styles },
  };
}

export function readConfig(root: string): Config {
  const file = destination(root, 'vibecn.json');
  if (!lstatSync(file, { throwIfNoEntry: false }))
    throw new Error('No vibecn.json found. Run "vibecn init" in your application first.');
  const config = validateConfig(JSON.parse(readFileSync(file, 'utf8')));
  for (const path of Object.values(config.paths)) destination(root, path);
  return config;
}

function difference(content: string, record: string | undefined): string {
  if (!record) return 'with different content';
  const [origin, hash] = record.split('+');
  return `with ${hash === digest(content) ? 'the unchanged' : 'changes to the'} code of vibecn ${origin}`;
}

function plan(
  root: string,
  entries: Entry[],
  dependencies: string[],
  installed: Record<string, string> = {},
): InstallPlan {
  const unique = new Set<string>();
  const files = entries.map(({ path, content, conflict, item }): PlannedFile => {
    if (unique.has(path))
      throw new Error(
        `Multiple registry files target "${path}". Choose distinct component, utility and stylesheet paths.`,
      );
    unique.add(path);
    const file = destination(root, path);
    const stat = lstatSync(file, { throwIfNoEntry: false });
    if (stat && !stat.isFile()) throw new Error(`Destination "${path}" must be a regular file.`);
    const entry = { path, content, conflict, item };
    if (!stat) return { ...entry, action: 'create' };
    const current = readFileSync(file, 'utf8');
    if (current === content) return { ...entry, action: 'skip' };
    const reason = difference(current, installed[path]);
    if (conflict === 'stop')
      throw new Error(
        `File "${path}" already exists ${reason}. Review it before using --overwrite.`,
      );
    return { ...entry, action: conflict, reason };
  });
  for (const file of files) {
    if (files.some((other) => other.path.startsWith(`${file.path}/`)))
      throw new Error(`Destination "${file.path}" is also used as a parent directory.`);
  }
  return { root, files, dependencies };
}

export function planInit(cwd: string, overwrite = false): InstallPlan {
  const root = realpathSync(cwd);
  const manifest = JSON.parse(readFileSync(destination(root, 'package.json'), 'utf8'));
  if (!manifest.dependencies?.['@usevibejs/ui'] && !manifest.devDependencies?.['@usevibejs/ui']) {
    throw new Error(
      'This application must declare @usevibejs/ui in package.json before initializing vibecn.',
    );
  }
  const prefix = lstatSync(destination(root, 'ui'), { throwIfNoEntry: false })?.isDirectory()
    ? 'ui/src'
    : 'src';
  let installed: Config['installed'];
  try {
    installed = readConfig(root).installed;
  } catch {
    // No valid configuration, so there is no record to keep.
  }
  const config: Config = {
    version: 1,
    paths: {
      components: `${prefix}/components/ui`,
      lib: `${prefix}/lib`,
      styles: `${prefix}/vibecn.css`,
    },
    installed,
  };
  const conflict = overwrite ? 'overwrite' : 'stop';
  return plan(
    root,
    [
      { path: 'vibecn.json', content: serialize(config), conflict },
      { path: config.paths.styles, content: asset('styles/theme.css'), conflict },
      { path: 'vibecn.LICENSE', content: asset('vibecn.LICENSE'), conflict },
    ],
    [],
  );
}

/** Stop when the application has a version of the core that the components are not written for. */
export function checkCore(cwd: string): void {
  let core: string;
  try {
    const file = findPackageJSON('@usevibejs/ui', join(realpathSync(cwd), 'package.json'));
    core = JSON.parse(readFileSync(file!, 'utf8')).version;
  } catch {
    // Not installed yet, so there is no version to compare.
    return;
  }
  const range = peerDependencies['@usevibejs/ui'];
  // A minor release of 0.x can break: ^0.2.0 accepts 0.2.x only.
  if (!core.startsWith(range.slice(1, range.lastIndexOf('.') + 1)))
    throw new Error(
      `The components of vibecn ${version} are for @usevibejs/ui ${range}, but the application has ${core}. Update the older of the two.`,
    );
}

export function planAdd(cwd: string, names: readonly string[], overwrite = false): InstallPlan {
  const root = realpathSync(cwd);
  const config = readConfig(root);
  const items = resolveItems(names);
  const entries = items.flatMap((item) =>
    item.files.map((file): Entry => {
      const isComponent = file.startsWith('ui/');
      const path = join(
        isComponent ? config.paths.components : config.paths.lib,
        file.slice(file.indexOf('/') + 1),
      )
        .split(sep)
        .join('/');
      const library =
        relative(dirname(resolve(root, path)), resolve(root, config.paths.lib))
          .split(sep)
          .join('/') || '.';
      const prefix = library.startsWith('.') ? library : `./${library}`;
      return {
        path,
        content: asset(file)
          .replaceAll('__VIBECN_UTILS__', `${prefix}/utils.ts`)
          .replaceAll('__VIBECN_LIB__', prefix),
        conflict: !names.includes(item.name) ? 'keep' : overwrite ? 'overwrite' : 'stop',
        item: item.name,
      };
    }),
  );
  entries.push({
    path: 'vibecn.LICENSE',
    content: asset('vibecn.LICENSE'),
    conflict: overwrite ? 'overwrite' : 'keep',
    item: names[0],
  });
  const dependencies = [...new Set(items.flatMap((item) => item.dependencies))];
  const installed = { ...config.installed };
  for (const file of plan(root, entries, dependencies, installed).files)
    if (file.action !== 'keep') installed[file.path] = `${version}+${digest(file.content)}`;
  entries.push({
    path: 'vibecn.json',
    content: serialize({ ...config, installed }),
    conflict: 'update',
  });
  return plan(root, entries, dependencies, config.installed);
}

export function applyPlan(input: InstallPlan): void {
  // Recheck the complete plan, including conflicts that appeared after a dry run.
  const checked = plan(input.root, input.files, input.dependencies);
  for (const file of checked.files) {
    if (file.action === 'skip' || file.action === 'keep') continue;
    const path = destination(checked.root, file.path);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, file.content, { flag: file.action === 'create' ? 'wx' : 'w' });
  }
}
