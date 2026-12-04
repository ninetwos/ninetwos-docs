#!/usr/bin/env node
/**
 * Content checks: required structure, draft labels, and claim guardrails.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const docsDir = path.join(root, 'content/docs');

const requiredPages = [
  'index.mdx',
  'quickstart.mdx',
  'authentication.mdx',
  'models.mdx',
  'chat-streaming.mdx',
  'idempotency-recovery.mdx',
  'errors-retries.mdx',
  'openai-compatibility.mdx',
  'sdk.mdx',
  'cli.mdx',
  'mcp.mdx',
  'ci.mdx',
  'cookbook/index.mdx',
  'cookbook/curl.mdx',
  'cookbook/streaming-node.mdx',
  'cookbook/retry-node.mdx',
];

const draftPages = ['sdk.mdx', 'cli.mdx', 'mcp.mdx', 'ci.mdx'];

const failures = [];

for (const page of requiredPages) {
  if (!existsSync(path.join(docsDir, page))) {
    failures.push(`Missing required page: content/docs/${page}`);
  }
}

for (const page of draftPages) {
  const file = path.join(docsDir, page);
  if (!existsSync(file)) continue;
  const content = readFileSync(file, 'utf8');
  if (!/draft/i.test(content)) {
    failures.push(`Draft page is not marked as draft: content/docs/${page}`);
  }
  if (!/title:\s*.*\(Draft\)/i.test(content)) {
    failures.push(
      `Draft page title does not include "(Draft)": content/docs/${page}`,
    );
  }
}

const forbiddenClaims = [
  /\bfully OpenAI[- ]compatible\b/i,
  /\b100%\s+OpenAI\s+compatible\b/i,
  /\bdrop-in replacement for OpenAI\b/i,
  /\bcomplete OpenAI parity\b/i,
  /\bfull OpenAI parity\b(?!\s+claim)/i,
];

for (const page of requiredPages) {
  const file = path.join(docsDir, page);
  if (!existsSync(file)) continue;
  const content = readFileSync(file, 'utf8');
  for (const pattern of forbiddenClaims) {
    if (pattern.test(content)) {
      failures.push(
        `Unsupported compatibility claim matched ${pattern} in content/docs/${page}`,
      );
    }
  }
}

const compatibility = readFileSync(
  path.join(docsDir, 'openai-compatibility.mdx'),
  'utf8',
);
if (!/does not claim full (OpenAI )?(API )?parity/i.test(compatibility)) {
  failures.push(
    'OpenAI compatibility page must explicitly state that full parity is not claimed.',
  );
}
if (!/L0/.test(compatibility) || !/L3/.test(compatibility)) {
  failures.push('OpenAI compatibility page must define compatibility levels.');
}

const fixture = readFileSync(
  path.join(root, 'openapi/fixture/scaffold-fixture.json'),
  'utf8',
);
if (!/"x-ninetwos-scaffold-fixture":\s*true/.test(fixture)) {
  failures.push('Scaffold fixture must be explicitly marked as a fixture.');
}

if (failures.length > 0) {
  console.error('Content checks failed:');
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(
  `Content checks passed (${requiredPages.length} required pages, ${draftPages.length} draft pages).`,
);
