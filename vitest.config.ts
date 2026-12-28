import { resolve } from 'node:path';
import { vibe } from '@usevibejs/compiler/vite';
import { defineConfig, type ViteUserConfig } from 'vitest/config';

const components: ViteUserConfig = {
  resolve: { alias: { '@': resolve('site/src') } },
  plugins: [
    vibe(),
    {
      // Installed components import the copied helpers; test the registry sources instead, so
      // their coverage counts.
      name: 'registry-lib',
      enforce: 'pre',
      resolveId(source, importer) {
        if (importer?.includes('/site/src/components/ui/') && source.startsWith('../../lib/'))
          return resolve('registry/lib', source.slice('../../lib/'.length));
      },
    },
  ],
};

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', environment: 'node', include: ['src/**/*.test.ts'] } },
      {
        ...components,
        test: {
          name: 'server',
          environment: 'node',
          include: ['test/server.vibe.test.ts'],
          // A warning of the core fails the test.
          setupFiles: ['@usevibejs/ui/testing'],
        },
      },
      {
        ...components,
        test: {
          name: 'components',
          environment: 'jsdom',
          include: ['test/*.vibe.test.ts'],
          exclude: ['test/server.vibe.test.ts'],
          setupFiles: ['@usevibejs/ui/testing', 'test/setup.ts'],
          // Calendar keyboard walks are a few seconds; coverage can push them past the default.
          testTimeout: 15_000,
        },
      },
      {
        test: { name: 'integration', include: ['test/*.integration.test.ts'], testTimeout: 60_000 },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts', 'registry/lib/**/*.ts'],
      exclude: ['**/*.test.ts'],
      thresholds: { 100: true, perFile: true },
    },
  },
});
