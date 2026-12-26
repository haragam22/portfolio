// Writes render.yaml and vercel.json from public/_headers and public/_redirects (Node 24 runs this TypeScript directly).
import { readFileSync, writeFileSync } from 'node:fs';
import { renderYaml, vercelJson } from '../src/lib/renderConfig.ts';

const headers = readFileSync('public/_headers', 'utf8');
const redirects = readFileSync('public/_redirects', 'utf8');
writeFileSync('render.yaml', renderYaml(headers, redirects));
writeFileSync('vercel.json', vercelJson(headers, redirects));
console.log('render.yaml and vercel.json written');
