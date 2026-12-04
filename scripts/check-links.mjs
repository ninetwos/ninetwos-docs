#!/usr/bin/env node
/*
 * Lightweight internal link checker for MDX/Markdown content.
 *
 * Validates that /docs links resolve to a source MDX file (or generated API
 * reference page). External links are intentionally not fetched.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const docsDir = path.join(root, 'content/docs');

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.mdx?$/.test(entry)) out.push(full);
  }
  return out;
}

function resolvesToDoc(urlPath) {
  const clean = urlPath.split('#')[0].split('?')[0];
  if (clean === '/docs' || clean === '/docs/') {
    return existsSync(path.join(docsDir, 'index.mdx'));
  }
  if (!clean.startsWith('/docs/')) return true;

  // API reference pages are generated at build time from the external
  // canonical contract and are intentionally gitignored. They are validated
  // by the OpenAPI pipeline and the static build, not by source-file lookup.
  if (
    clean === '/docs/api-reference' ||
    clean.startsWith('/docs/api-reference/')
  ) {
    return true;
  }

  const relative = clean.slice('/docs/'.length).replace(/\/$/, '');
  const candidates = [
    path.join(docsDir, `${relative}.mdx`),
    path.join(docsDir, `${relative}.md`),
    path.join(docsDir, relative, 'index.mdx'),
    path.join(docsDir, relative, 'index.md'),
  ];
  return candidates.some((candidate) => existsSync(candidate));
}

const linkPattern = /(?:\]\(|href\s*=\s*["'])(\/[^\s)"']*)/g;
const failures = [];

for (const file of walk(docsDir)) {
  const content = readFileSync(file, 'utf8');
  for (const match of content.matchAll(linkPattern)) {
    const url = match[1];
    if (!url.startsWith('/')) continue;
    if (url.startsWith('/_next') || url.startsWith('/api/')) continue;
    if (!resolvesToDoc(url)) {
      failures.push(
        `${path.relative(root, file)} -> ${url} (no matching content page)`,
      );
    }
  }
}

if (failures.length > 0) {
  console.error('Link checks failed:');
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log('Internal link checks passed.');
