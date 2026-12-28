import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { project, write } from '../test/project.ts';
import { help, run } from './cli.ts';
import { isComponent, registry } from './registry.ts';

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

function invoke(args: string[], root = project()): { code: number; output: string; root: string } {
  const output = vi.fn<(message: string) => void>();
  const code = run(args, root, output);
  return { code, output: output.mock.calls.map(([message]) => String(message)).join('\n'), root };
}

describe('CLI commands', () => {
  it.each([[], ['--help'], ['-h']].map((args) => ({ args })))(
    'shows help with $args',
    ({ args }) => {
      expect(invoke(args).output).toBe(help);
    },
  );
  it('prints its version and component catalog in text or JSON', () => {
    expect(invoke(['--version']).output).toBe(manifest.version);
    expect(invoke(['list']).output).toContain('button');
    const result = JSON.parse(invoke(['list', '--json']).output);
    expect(result.ok).toBe(true);
    expect(result.components).toHaveLength(registry.filter(isComponent).length);
  });
  it('initializes a different application and supports previewing without writes', () => {
    const root = project();
    const result = invoke(['init', '--cwd', root, '--dry-run', '--json']);
    expect(result.code).toBe(0);
    expect(JSON.parse(result.output).dryRun).toBe(true);
    expect(existsSync(join(root, 'vibecn.json'))).toBe(false);
    expect(invoke(['init', '--cwd', root, '--overwrite']).output).toContain('Source files ready.');
    expect(invoke(['add', 'button', '--dry-run'], root).output).toContain(
      'Dry run. No files written.',
    );
    expect(existsSync(join(root, 'src/components/ui/Button.vibe'))).toBe(false);
  });
  it('adds all components, provides dependency guidance and skips identical files', () => {
    const { root } = invoke(['init']);
    expect(invoke(['add', '--all'], root).code).toBe(0);
    expect(readFileSync(join(root, 'src/components/ui/Textarea.vibe'), 'utf8')).toContain(
      'defineModel',
    );
    const result = JSON.parse(invoke(['add', 'button', '--json'], root).output);
    expect(result.files.every((file: { action: string }) => file.action === 'skip')).toBe(true);
    expect(result.dependencies).toEqual(['clsx', 'tailwind-merge']);
    expect(invoke(['add', 'utils'], root).output).toContain('Required npm dependencies');
  });
  it('names the dependencies that it keeps and the command that replaces them', () => {
    const { root } = invoke(['init']);
    write(root, 'src/components/ui/Button.vibe', 'user source');
    write(root, 'src/lib/utils.ts', 'user source');
    const result = JSON.parse(invoke(['add', 'login-form', '--json'], root).output);
    expect(result.files).toContainEqual({
      path: 'src/components/ui/Button.vibe',
      action: 'keep',
    });
    expect(result.next.slice(2)).toEqual([
      'Kept src/lib/utils.ts with different content.',
      'Kept src/components/ui/Button.vibe with different content.',
      expect.stringContaining('run "vibecn add utils button --overwrite"'),
    ]);
    expect(invoke(['add', 'utils', 'button', '--overwrite'], root).output).not.toContain('Kept');
    expect(invoke(['add', 'login-form'], root).output).not.toContain('Kept');
  });
  it('adds no components for another version of the core', () => {
    const { root } = invoke(['init']);
    const core = (version: string): void =>
      write(root, 'node_modules/@usevibejs/ui/package.json', JSON.stringify({ version }));
    core('0.99.0');
    expect(invoke(['add', 'badge'], root).output).toContain('the application has 0.99.0');
    expect(existsSync(join(root, 'src/components/ui/Badge.vibe'))).toBe(false);
    core('0.1.9');
    expect(invoke(['add', 'badge'], root).code).toBe(0);
  });
  it.each(
    [
      ['--wat'],
      ['init', '--cwd'],
      ['init', '--cwd', '--json'],
      ['unknown'],
      ['init', 'button'],
      ['init', '--all'],
      ['add'],
      ['add', 'button', '--all'],
      ['list', 'button'],
      ['list', '--all'],
      ['list', '--dry-run'],
      ['list', '--overwrite'],
    ].map((args) => ({ args })),
  )('reports invalid usage $args', ({ args }) => {
    const result = invoke(args);
    expect(result.code).toBe(1);
    expect(result.output).toContain(args.includes('--json') ? '"ok":false' : 'Error:');
  });
  it('reports an actionable machine-readable failure', () => {
    const result = invoke(['add', 'unknown', '--json']);
    expect(result.code).toBe(1);
    expect(JSON.parse(result.output)).toEqual({
      ok: false,
      error: expect.stringContaining('vibecn init'),
    });
  });
});
