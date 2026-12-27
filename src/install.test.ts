import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { project, write } from '../test/project.ts';
import {
  applyPlan,
  destination,
  planAdd,
  planInit,
  readConfig,
  type Config,
  type InstallPlan,
} from './index.ts';

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const initialized = (): string => {
  const root = project();
  applyPlan(planInit(root));
  return root;
};
const config = (root: string, paths: Config['paths']): void =>
  write(root, 'vibecn.json', JSON.stringify({ version: 1, paths }));

describe('initialization', () => {
  it('plans without writing, then installs the theme and full license notices', () => {
    const root = project();
    const plan = planInit(root);
    expect(plan.files.every((file) => file.action === 'create')).toBe(true);
    expect(existsSync(join(root, 'vibecn.json'))).toBe(false);
    applyPlan(plan);
    expect(readConfig(root).paths.styles).toBe('src/vibecn.css');
    expect(readFileSync(join(root, 'src/vibecn.css'), 'utf8')).toContain('--color-primary');
    const notice = readFileSync(join(root, 'vibecn.LICENSE'), 'utf8');
    expect(notice).toContain('Copyright (c) 2023 shadcn');
    expect(notice).toContain('Copyright (c) 2026 vibecn contributors');
    expect(notice).toContain('Permission is hereby granted');
    expect(planInit(root).files.every((file) => file.action === 'skip')).toBe(true);
  });
  it('detects a full-stack ui directory and accepts development dependencies', () => {
    const root = project({ devDependencies: { '@usevibejs/ui': '0.1.0' } });
    mkdirSync(join(root, 'ui'));
    applyPlan(planInit(root));
    expect(readConfig(root).paths.components).toBe('ui/src/components/ui');
  });
  it('requires an actual vibe.js application', () => {
    expect(() => planInit(project({}))).toThrow('@usevibejs/ui');
    expect(() => planInit(project({ dependencies: {}, devDependencies: {} }))).toThrow(
      '@usevibejs/ui',
    );
  });
});

describe('configuration', () => {
  it('requires initialization before adding sources', () => {
    expect(() => planAdd(project(), ['button'])).toThrow('vibecn init');
  });
  it.each([
    null,
    1,
    {},
    { version: 2 },
    { version: 1 },
    { version: 1, paths: null },
    { version: 1, paths: false },
    { version: 1, paths: {} },
    { version: 1, paths: { components: 1 } },
    { version: 1, paths: { components: 'ui' } },
    { version: 1, paths: { components: 'ui', lib: 1 } },
    { version: 1, paths: { components: 'ui', lib: 'lib' } },
    { version: 1, paths: { components: 'ui', lib: 'lib', styles: 1 } },
    ...[null, 1, { 'ui/Button.vibe': 1 }].map((installed) => ({
      version: 1,
      paths: { components: 'ui', lib: 'lib', styles: 'theme.css' },
      installed,
    })),
  ])('rejects invalid configuration %j', (value) => {
    const root = project();
    write(root, 'vibecn.json', JSON.stringify(value));
    expect(() => readConfig(root)).toThrow('Invalid vibecn.json');
  });
  it('rejects invalid JSON and non-CSS theme destinations', () => {
    const root = project();
    write(root, 'vibecn.json', '{');
    expect(() => readConfig(root)).toThrow(SyntaxError);
    config(root, { components: 'ui', lib: 'lib', styles: 'theme.js' });
    expect(() => readConfig(root)).toThrow('end in .css');
  });
});

describe('source installation', () => {
  it('copies a complete card, resolves a shared utility once, and rewrites relative imports', () => {
    const root = initialized();
    config(root, { components: 'app/widgets', lib: 'app/helpers', styles: 'src/vibecn.css' });
    const plan = planAdd(root, ['card', 'button', 'card']);
    expect(plan.files).toHaveLength(11);
    expect(plan.dependencies).toEqual(['clsx', 'tailwind-merge']);
    applyPlan(plan);
    expect(readFileSync(join(root, 'app/widgets/Button.vibe'), 'utf8')).toContain(
      "from '../helpers/utils.ts'",
    );
    expect(readFileSync(join(root, 'app/widgets/CardTitle.vibe'), 'utf8')).toContain('<h3');
    expect(readFileSync(join(root, 'app/helpers/utils.ts'), 'utf8')).toContain('twMerge');
    expect(planAdd(root, ['button']).files.every((file) => file.action === 'skip')).toBe(true);
    expect(planAdd(root, []).dependencies).toEqual([]);
  });
  it('installs table, sign-in, upload and locale blocks with their npm dependencies', () => {
    const root = initialized();
    const plan = planAdd(root, ['data-table', 'login-form', 'dropzone', 'language-switcher']);
    expect(plan.dependencies).toEqual([
      'clsx',
      'tailwind-merge',
      '@usevibejs/table',
      '@usevibejs/form',
      '@usevibejs/auth',
      '@usevibejs/i18n',
    ]);
    applyPlan(plan);
    const read = (file: string): string =>
      readFileSync(join(root, 'src/components/ui', file), 'utf8');
    expect(read('DataTable.vibe')).toContain("from '@usevibejs/table'");
    expect(read('DataTable.vibe')).not.toContain('@tanstack/');
    expect(read('LoginForm.vibe')).toContain("from '@usevibejs/form'");
    expect(read('LoginForm.vibe')).not.toMatch(/from ['"]@usevibejs\/auth['"]/);
    expect(read('LoginForm.vibe')).not.toMatch(/from ['"]better-auth/);
    expect(read('Dropzone.vibe')).not.toMatch(/from ['"]@usevibejs\/server/);
    expect(read('LanguageSwitcher.vibe')).toContain("from './Combobox.vibe'");
    expect(existsSync(join(root, 'src/components/ui/Combobox.vibe'))).toBe(true);
    expect(readFileSync(join(root, 'vibecn.LICENSE'), 'utf8')).toContain(
      'Copyright (c) 2026 vibecn',
    );
  });
  it('supports a utility in the same directory as the components', () => {
    const root = initialized();
    config(root, { components: 'src/ui', lib: 'src/ui', styles: 'src/vibecn.css' });
    applyPlan(planAdd(root, ['badge']));
    expect(readFileSync(join(root, 'src/ui/Badge.vibe'), 'utf8')).toContain("from './utils.ts'");
  });
  it('resolves shared helpers in a library nested below the components', () => {
    const root = initialized();
    config(root, { components: 'src/ui', lib: 'src/ui/lib', styles: 'src/vibecn.css' });
    applyPlan(planAdd(root, ['dialog']));
    const source = readFileSync(join(root, 'src/ui/DialogContent.vibe'), 'utf8');
    expect(source).toContain("from './lib/overlay.ts'");
    expect(source).toContain("from './lib/utils.ts'");
    expect(existsSync(join(root, 'src/ui/lib/overlay.ts'))).toBe(true);
  });
  it('preflights every conflict before writing and overwrites only when explicit', () => {
    const root = initialized();
    write(root, 'src/components/ui/Button.vibe', 'user source');
    expect(() => planAdd(root, ['card', 'button'])).toThrow('already exists');
    expect(existsSync(join(root, 'src/lib'))).toBe(false);
    expect(existsSync(join(root, 'src/components/ui/Card.vibe'))).toBe(false);
    const plan = planAdd(root, ['button'], true);
    expect(plan.files.find((file) => file.path.endsWith('Button.vibe'))?.action).toBe('overwrite');
    applyPlan(plan);
    expect(readFileSync(join(root, 'src/components/ui/Button.vibe'), 'utf8')).toContain(
      'data-slot="button"',
    );
  });
  it('keeps a dependency with different content, also when a named component is overwritten', () => {
    const root = initialized();
    const button = join(root, 'src/components/ui/Button.vibe');
    applyPlan(planAdd(root, ['button']));
    write(root, 'src/components/ui/Button.vibe', 'user source');
    write(root, 'src/components/ui/LoginForm.vibe', 'user source');
    expect(() => planAdd(root, ['login-form'])).toThrow('LoginForm.vibe" already exists');
    const plan = planAdd(root, ['login-form'], true);
    const action = (name: string): string | undefined =>
      plan.files.find((file) => file.path.endsWith(name))?.action;
    expect(action('/LoginForm.vibe')).toBe('overwrite');
    expect(action('/Button.vibe')).toBe('keep');
    applyPlan(plan);
    expect(readFileSync(button, 'utf8')).toBe('user source');
    applyPlan(planAdd(root, ['login-form', 'button'], true));
    expect(readFileSync(button, 'utf8')).toContain('data-slot="button"');
  });
  it('replaces a changed license notice only when a component is overwritten', () => {
    const root = initialized();
    const notice = join(root, 'vibecn.LICENSE');
    write(root, 'vibecn.LICENSE', 'user notice');
    applyPlan(planAdd(root, ['badge']));
    expect(readFileSync(notice, 'utf8')).toBe('user notice');
    applyPlan(planAdd(root, ['badge'], true));
    expect(readFileSync(notice, 'utf8')).toContain('Copyright (c) 2023 shadcn');
  });
  it('detects new conflicts that appear after planning', () => {
    const root = initialized();
    const plan = planAdd(root, ['button']);
    write(root, 'src/components/ui/Button.vibe', 'created while reviewing');
    expect(() => applyPlan(plan)).toThrow('already exists');
    expect(existsSync(join(root, 'src/lib'))).toBe(false);
  });
  it('rejects directory targets, overlapping paths and duplicate destinations', () => {
    const root = initialized();
    mkdirSync(join(root, 'src/components/ui/Button.vibe'), { recursive: true });
    expect(() => planAdd(root, ['button'])).toThrow('regular file');
    const file = { path: 'new.txt', content: '', conflict: 'stop', action: 'create' } as const;
    const plan: InstallPlan = { root, dependencies: [], files: [file, file] };
    expect(() => applyPlan(plan)).toThrow('Multiple registry files');
    plan.files = [file, { ...file, path: 'new.txt/nested.txt' }];
    expect(() => applyPlan(plan)).toThrow('also used as a parent');
  });
});

describe('versions', () => {
  const utils = 'src/lib/utils.ts';
  const reason = (root: string): string | undefined =>
    planAdd(root, ['badge']).files.find((file) => file.path === utils)?.reason;
  const edit = (root: string, change: (value: Config) => void): void => {
    const value = readConfig(root);
    change(value);
    write(root, 'vibecn.json', JSON.stringify(value));
  };

  it('records the version and the digest of the code that it installs', () => {
    const root = initialized();
    edit(root, (value) => Object.assign(value, { $schema: './schema.json' }));
    applyPlan(planAdd(root, ['badge']));
    const value = readConfig(root);
    expect(value).toMatchObject({ $schema: './schema.json', paths: { lib: 'src/lib' } });
    expect(Object.keys(value.installed!)).toEqual([
      utils,
      'src/components/ui/Badge.vibe',
      'vibecn.LICENSE',
    ]);
    const digest = createHash('sha256')
      .update(readFileSync(join(root, utils)))
      .digest('hex');
    expect(value.installed![utils]).toBe(`${manifest.version}+sha256.${digest}`);
    expect(planAdd(root, ['badge']).files.every((file) => file.action === 'skip')).toBe(true);
  });
  it('keeps the record when the application is initialized again', () => {
    const root = initialized();
    applyPlan(planAdd(root, ['badge']));
    expect(planInit(root).files.every((file) => file.action === 'skip')).toBe(true);
    applyPlan(planInit(root, true));
    expect(readConfig(root).installed).toHaveProperty([utils]);
  });
  it('tells changes in the application from the code of another version', () => {
    const root = initialized();
    write(root, utils, 'a file from before the record');
    expect(reason(root)).toBe('with different content');
    applyPlan(planAdd(root, ['utils'], true));
    write(root, utils, 'user source');
    expect(reason(root)).toBe(`with changes to the code of vibecn ${manifest.version}`);
    const old = `0.0.1+sha256.${createHash('sha256').update('user source').digest('hex')}`;
    edit(root, (value) => (value.installed![utils] = old));
    expect(reason(root)).toBe('with the unchanged code of vibecn 0.0.1');
    expect(() => planAdd(root, ['utils'])).toThrow('with the unchanged code of vibecn 0.0.1');
    applyPlan(planAdd(root, ['badge']));
    expect(readConfig(root).installed![utils]).toBe(old);
  });
  it('rejects code for another version of the core', () => {
    const root = initialized();
    const core = (version: string): void =>
      write(root, 'node_modules/@usevibejs/ui/package.json', JSON.stringify({ version }));
    core('0.1.9');
    expect(planAdd(root, ['badge']).files).not.toHaveLength(0);
    core('0.99.0');
    expect(() => planAdd(root, ['badge'])).toThrow('the application has 0.99.0');
  });
});

describe('destination boundaries', () => {
  it.each([
    '../escape',
    '/tmp/escape',
    'a/../b',
    './a',
    '',
    'a//b',
    'a/',
    'a\\b',
    'C:/escape',
    'a\0b',
  ])('rejects %j', (path) => {
    expect(() => destination(project(), path)).toThrow('Invalid destination');
  });
  it('rejects files used as parent directories', () => {
    const root = project();
    write(root, 'parent', 'a file');
    expect(() => destination(root, 'parent/child')).toThrow('Invalid destination');
  });
  it('rejects symlinked parents, files, configuration, and dangling links', () => {
    const root = initialized();
    const outside = project();
    symlinkSync(outside, join(root, 'src/components'));
    expect(() => planAdd(root, ['button'])).toThrow('symlink');
    symlinkSync(join(outside, 'missing'), join(root, 'dangling'));
    expect(() => destination(root, 'dangling')).toThrow('symlink');
    symlinkSync(join(outside, 'package.json'), join(root, 'linked.json'));
    expect(() => destination(root, 'linked.json')).toThrow('symlink');
    write(
      root,
      'vibecn.json',
      JSON.stringify({
        version: 1,
        paths: { components: '../outside', lib: 'lib', styles: 'theme.css' },
      }),
    );
    expect(() => readConfig(root)).toThrow('Invalid destination');
    expect(readFileSync(join(outside, 'package.json'), 'utf8')).toContain('@usevibejs/ui');
  });
  it('rechecks symlinks introduced after planning', () => {
    const root = initialized();
    const plan = planAdd(root, ['button']);
    symlinkSync(project(), join(root, 'src/components'));
    expect(() => applyPlan(plan)).toThrow('symlink');
    expect(existsSync(join(root, 'src/lib'))).toBe(false);
  });
});
