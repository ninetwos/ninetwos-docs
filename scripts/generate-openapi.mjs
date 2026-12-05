#!/usr/bin/env node
/**
 * Build-time OpenAPI reference generator.
 *
 * There is exactly ONE production contract input: the external canonical
 * public contract. It is never copied into this repo as a hand-maintained
 * specification.
 *
 * Resolution order:
 *   1. NINETWOS_OPENAPI_CONTRACT (file path; .json/.yaml/.yml)
 *   2. openapi/ninetwos-public.openapi.json (local drop-in, gitignored)
 *   3. openapi/contract.json (local drop-in, gitignored)
 *
 * Modes:
 *   - NINETWOS_REQUIRE_CANONICAL_CONTRACT=1  fail unless a canonical contract
 *     is found. Use this for production/docs-deploy builds.
 *   - NINETWOS_ALLOW_FIXTURE_CONTRACT=1      allow the TEST FIXTURE when no
 *     canonical contract exists. Use this only for fixture validation.
 *   - neither set                          fail with an actionable message.
 *
 * Optional:
 *   - NINETWOS_OPENAPI_OUT_DIR              override output directory (tests).
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { parse as parseYaml } from 'yaml';
import { generateFiles } from 'fumadocs-openapi';
import { createOpenAPI } from 'fumadocs-openapi/server';

const root = process.cwd();
const FIXTURE_PATH = path.join(root, 'openapi/fixture/test-fixture.json');
const DEFAULT_CANDIDATES = [
  path.join(root, 'openapi/ninetwos-public.openapi.json'),
  path.join(root, 'openapi/contract.json'),
];
const outDir = path.resolve(
  root,
  process.env.NINETWOS_OPENAPI_OUT_DIR ?? 'content/docs/api-reference',
);

const requireCanonical = process.env.NINETWOS_REQUIRE_CANONICAL_CONTRACT === '1';
const allowFixture = process.env.NINETWOS_ALLOW_FIXTURE_CONTRACT === '1';

function fail(message) {
  console.error(`\n[openapi] ERROR: ${message}\n`);
  process.exit(1);
}

function resolveContract() {
  const fromEnv = process.env.NINETWOS_OPENAPI_CONTRACT?.trim();

  if (fromEnv) {
    const resolved = path.resolve(root, fromEnv);
    if (!existsSync(resolved)) {
      fail(
        `NINETWOS_OPENAPI_CONTRACT points to a missing file: ${resolved}\n` +
          'Provide the public API contract or unset the variable.',
      );
    }
    return { kind: 'canonical', path: resolved };
  }

  for (const candidate of DEFAULT_CANDIDATES) {
    if (existsSync(candidate)) {
      return { kind: 'canonical', path: candidate };
    }
  }

  if (requireCanonical) {
    fail(
      'Canonical OpenAPI contract is required but was not found.\n' +
        'Set NINETWOS_OPENAPI_CONTRACT=/absolute/or/relative/path/to/contract.(json|yaml|yml)\n' +
        'or place it at openapi/ninetwos-public.openapi.json.\n' +
        'For fixture-only validation, run: npm run build:fixture\n' +
        '(Do not use the fixture for a production deployment.)',
    );
  }

  if (allowFixture) {
    if (!existsSync(FIXTURE_PATH)) {
      fail(`Test fixture is missing: ${FIXTURE_PATH}`);
    }
    return { kind: 'fixture', path: FIXTURE_PATH };
  }

  fail(
    'No canonical OpenAPI contract was found, and fixture mode is not enabled.\n' +
      'Choose one of:\n' +
      '  - production/canonical: NINETWOS_OPENAPI_CONTRACT=/path/to/de-00a-contract.json npm run build\n' +
      '  - fixture validation:  npm run build:fixture\n' +
      '  - tests:                npm test',
  );
}

function readDocument(filePath) {
  const raw = readFileSync(filePath, 'utf8');
  const ext = path.extname(filePath).toLowerCase();
  try {
    if (ext === '.yaml' || ext === '.yml') {
      return parseYaml(raw);
    }
    return JSON.parse(raw);
  } catch (error) {
    fail(
      `Failed to parse OpenAPI contract at ${filePath}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}

function escapeMdxText(value) {
  return value.replace(/</g, '&lt;').replace(/\{/g, '&#123;');
}

function buildIndexPage(options) {
  const { isFixture, title, version, operationCount } = options;

  const notice = isFixture
    ? `<Callout type="warn" title="Test fixture — not production API documentation">
  This reference uses a test fixture and does not describe the NineTwo's
  production API.
</Callout>

`
    : '';

  return `---
title: API Reference
description: ${isFixture ? 'Test API reference.' : "NineTwo's public API reference."}
---

${notice}## ${escapeMdxText(title)}

- API version: \`${escapeMdxText(version)}\`
- Operations available: ${operationCount}
${isFixture ? '- Source: test fixture\n' : ''}
Select an operation to view its request parameters, response schemas, and
examples.
`;
}

async function main() {
  const source = resolveContract();
  const document = readDocument(source.path);
  const info = document.info ?? {};
  const title = (info.title ?? "NineTwo's API").replace(/NINETWO['’]?S/gi, "NineTwo's");
  const version = info.version ?? 'unknown';
  const fixtureMarker = document['x-ninetwos-test-fixture'] === true;
  const isFixture = source.kind === 'fixture' || fixtureMarker;

  if (requireCanonical && fixtureMarker) {
    fail(
      `The contract at ${source.path} is marked as a test fixture (x-ninetwos-test-fixture=true).\n` +
        'A production build requires the public API contract.',
    );
  }

  console.log(
    `[openapi] source=${isFixture ? 'fixture' : 'canonical'} contract=${path.relative(root, source.path)} out=${path.relative(root, outDir)}`,
  );
  if (isFixture) {
    console.warn(
      '[openapi] WARNING: using the test fixture. This output must not be deployed as production API documentation.',
    );
  }

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  const schemaId = 'ninetwos-public';
  const openapi = createOpenAPI({
    input: {
      [schemaId]: source.path,
    },
  });

  const generatedFiles = [];

  await generateFiles({
    input: openapi,
    output: outDir,
    per: 'operation',
    includeDescription: true,
    meta: false,
    beforeWrite(files) {
      for (const file of files) {
        if (file.path.endsWith('.mdx')) {
          generatedFiles.push(path.basename(file.path, '.mdx'));
        }
        if (isFixture && file.path.endsWith('.mdx')) {
          file.content += `\n\n<Callout type="warn" title="Test fixture — not production API documentation">\nThis operation page uses a test fixture and does not describe the NineTwo's production API.\n</Callout>\n`;
        }
      }
    },
  });

  const pages = ['index', ...generatedFiles.sort()];
  writeFileSync(
    path.join(outDir, 'meta.json'),
    `${JSON.stringify({ title: 'API Reference', pages }, null, 2)}\n`,
  );
  writeFileSync(
    path.join(outDir, 'index.mdx'),
    buildIndexPage({
      isFixture,
      title,
      version,
      operationCount: generatedFiles.length,
    }),
  );

  console.log(
    `[openapi] generated ${generatedFiles.length} operation page(s) + index into ${path.relative(root, outDir)}`,
  );
}

main().catch((error) => {
  fail(error instanceof Error ? error.stack ?? error.message : String(error));
});
