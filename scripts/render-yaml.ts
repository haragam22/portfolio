// Writes render.yaml from public/_headers and public/_redirects (Node 24 runs this TypeScript directly).
import { readFileSync, writeFileSync } from 'node:fs';
import { renderYaml } from '../src/lib/renderConfig.ts';

writeFileSync(
  'render.yaml',
  renderYaml(readFileSync('public/_headers', 'utf8'), readFileSync('public/_redirects', 'utf8')),
);
console.log('render.yaml written');
