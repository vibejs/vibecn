import { readFileSync, writeFileSync } from 'node:fs';
import { applyPlan, planAdd, planInit } from '../src/install.ts';
import { registry } from '../src/registry.ts';

applyPlan(planInit('site', true));
applyPlan(
  planAdd(
    'site',
    registry.map((item) => item.name),
    true,
  ),
);

// The type check of the site covers the example of the README this way.
const [, example] = /```vibe\n(.+?)```/s.exec(readFileSync('README.md', 'utf8'))!;
writeFileSync('site/src/readme.vibe', example);
