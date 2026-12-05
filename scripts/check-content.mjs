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

const failures = [];

for (const page of requiredPages) {
  if (!existsSync(path.join(docsDir, page))) {
    failures.push(`Missing required page: content/docs/${page}`);
  }
}

const forbiddenClaims = [
  /\bfully OpenAI[- ]compatible\b/i,
  /\b100%\s+OpenAI\s+compatible\b/i,
  /\bdrop-in replacement for OpenAI\b/i,
  /\bcomplete OpenAI parity\b/i,
];

const contextualParityClaim = /\bfull OpenAI parity\b/i;
const negation = /\b(no|not|never|without|instead of|rather than)\b/i;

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
  for (const line of content.split('\n')) {
    if (contextualParityClaim.test(line) && !negation.test(line)) {
      failures.push(
        `Unsupported full-parity claim in content/docs/${page}: ${line.trim()}`,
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

const requiredCanonicalFacts = [
  ['idempotency-recovery.mdx', /idempotency_conflict/],
  ['idempotency-recovery.mdx', /execution_in_progress/],
  ['idempotency-recovery.mdx', /X-Request-Id/],
  ['idempotency-recovery.mdx', /no public idempotency-key lookup endpoint/i],
  ['idempotency-recovery.mdx', /canonical_payload_digest/],
  ['idempotency-recovery.mdx', /cross-credential/i],
  ['idempotency-recovery.mdx', /outage/i],
  ['errors-retries.mdx', /same_key_after_delay/],
  ['errors-retries.mdx', /invalid_stream/],
  ['errors-retries.mdx', /inference_outcome_unknown/],
  ['errors-retries.mdx', /"error"\s*:\s*\{\s*"code"/],
  ['models.mdx', /capabilities/],
  ['models.mdx', /recommended/],
  ['chat-streaming.mdx', /invalid_stream_options/],
  ['chat-streaming.mdx', /invalid_stream/],
  ['chat-streaming.mdx', /reasoning_content/],
  ['chat-streaming.mdx', /stored JSON/i],
  ['chat-streaming.mdx', /\[DONE\]/],
  ['openai-compatibility.mdx', /max_completion_tokens/],
];
for (const [page, pattern] of requiredCanonicalFacts) {
  const content = readFileSync(path.join(docsDir, page), 'utf8');
  if (!pattern.test(content)) {
    failures.push(`Missing canonical contract fact ${pattern} in ${page}`);
  }
}

// Narrative docs/examples must not point at the retired placeholder API host
// or hardcode dynamic limits as permanent constants.
const narrativeFiles = [
  ...requiredPages.map((page) => path.join(docsDir, page)),
  path.join(root, 'README.md'),
  path.join(root, 'examples/README.md'),
  path.join(root, 'examples/curl/chat.sh'),
  path.join(root, 'examples/node/stream.mjs'),
  path.join(root, 'examples/node/retry.mjs'),
];
for (const file of narrativeFiles) {
  if (!existsSync(file)) continue;
  const content = readFileSync(file, 'utf8');
  if (/api\.example\.invalid/i.test(content)) {
    failures.push(
      `Stale placeholder API host in ${path.relative(root, file)}`,
    );
  }
  if (/\b(?:4096|8192|512)\b/.test(content)) {
    failures.push(
      `Hardcoded dynamic limit in ${path.relative(root, file)}; use capability discovery instead`,
    );
  }
}

const fixture = readFileSync(
  path.join(root, 'openapi/fixture/test-fixture.json'),
  'utf8',
);
if (!/"x-ninetwos-test-fixture":\s*true/.test(fixture)) {
  failures.push('Test fixture must be explicitly marked as a fixture.');
}

// Public pages and metadata must not expose retired scaffold, fixture, or
// internal build/deployment wording.
const publicLanguageFiles = [
  path.join(root, 'app/page.tsx'),
  path.join(root, 'app/layout.tsx'),
  path.join(root, 'lib/layout.shared.tsx'),
  ...requiredPages.map((page) => path.join(docsDir, page)),
];
const forbiddenPublicLanguage = [
  /NineTwos Docs/,
  /Static documentation scaffold/i,
  /documentation scaffold/i,
  /canonical public contract/i,
  /generated at build time/i,
  /build-time search indexing/i,
  /scaffold pipeline/i,
  /documentation repository/i,
  /Registry publication is being finalized/i,
];
for (const file of publicLanguageFiles) {
  if (!existsSync(file)) continue;
  const content = readFileSync(file, 'utf8');
  for (const pattern of forbiddenPublicLanguage) {
    if (pattern.test(content)) {
      failures.push(
        `Public-facing internal wording ${pattern} in ${path.relative(root, file)}`,
      );
    }
  }
}

if (process.env.NINETWOS_REQUIRE_CANONICAL_CONTRACT === '1') {
  const apiIndex = path.join(docsDir, 'api-reference/index.mdx');
  if (!existsSync(apiIndex)) {
    failures.push('Public API reference index was not generated.');
  } else {
    const content = readFileSync(apiIndex, 'utf8');
    if (!/NineTwo's public API reference/.test(content)) {
      failures.push('Public API reference has an unexpected description.');
    }
    if (!/API version/.test(content) || !/Operations available/.test(content)) {
      failures.push('Public API reference is missing its version or operation summary.');
    }
    if (/scaffold|test fixture|canonical contract|DE-00A|build time/i.test(content)) {
      failures.push('Public API reference contains internal generation wording.');
    }
  }
}

if (failures.length > 0) {
  console.error('Content checks failed:');
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(
  `Content checks passed (${requiredPages.length} required release pages).`,
);
