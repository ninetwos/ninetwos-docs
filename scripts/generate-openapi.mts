#!/usr/bin/env node
/**
 * Build-time OpenAPI reference generator.
 *
 * There is exactly ONE production contract input: the external canonical
 * public contract supplied by DE-00A. It is never copied into this repo as a
 * hand-maintained specification.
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
 *     canonical contract exists. Use this only for scaffold validation.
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
const FIXTURE_PATH = path.join(root, 'openapi/fixture/scaffold-fixture.json');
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

type ContractSource = {
  kind: 'canonical' | 'fixture';
  path: string;
};

function fail(message: string): never {
  console.error(`\n[openapi] ERROR: ${message}\n`);
  process.exit(1);
}

function resolveContract(): ContractSource {
  const fromEnv = process.env.NINETWOS_OPENAPI_CONTRACT?.trim();

  if (fromEnv) {
    const resolved = path.resolve(root, fromEnv);
    if (!existsSync(resolved)) {
      fail(
        `NINETWOS_OPENAPI_CONTRACT points to a missing file: ${resolved}\n` +
          'Provide the DE-00A canonical public contract or unset the variable.',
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
        'For scaffold-only validation, run: npm run build:scaffold\n' +
        '(Do not use the fixture for a production deployment.)',
    );
  }

  if (allowFixture) {
    if (!existsSync(FIXTURE_PATH)) {
      fail(`Scaffold fixture is missing: ${FIXTURE_PATH}`);
    }
    return { kind: 'fixture', path: FIXTURE_PATH };
  }

  fail(
    'No canonical OpenAPI contract was found, and fixture mode is not enabled.\n' +
      'Choose one of:\n' +
      '  - production/canonical: NINETWOS_OPENAPI_CONTRACT=/path/to/de-00a-contract.json npm run build\n' +
      '  - scaffold validation:  npm run build:scaffold\n' +
      '  - tests:                npm test',
  );
}

function readDocument(filePath: string): Record<string, unknown> {
  const raw = readFileSync(filePath, 'utf8');
  const ext = path.extname(filePath).toLowerCase();
  try {
    if (ext === '.yaml' || ext === '.yml') {
      return parseYaml(raw) as Record<string, unknown>;
    }
    return JSON.parse(raw) as Record<string, unknown>;
  } catch (error) {
    fail(
      `Failed to parse OpenAPI contract at ${filePath}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}

function escapeMdxText(value: string): string {
  return value.replace(/</g, '&lt;').replace(/\{/g, '&#123;');
}

function buildIndexPage(options: {
  isFixture: boolean;
  title: string;
  version: string;
  operationCount: number;
}): string {
  const { isFixture, title, version, operationCount } = options;

  const notice = isFixture
    ? `<Callout type="warn" title="Scaffold fixture — not production API documentation">
  This reference was generated from the repository's TEST FIXTURE solely to
  validate the documentation pipeline. It does not describe the NineTwos
  production API. DE-00A will supply the canonical public contract.
</Callout>`
    : `<Callout type="info" title="Generated from the canonical contract">
  This reference is generated at build time from the DE-00A canonical public
  OpenAPI contract. Do not edit generated operation pages directly.
</Callout>`;

  return `---
title: API Reference
description: ${isFixture ? 'Scaffold fixture API reference (not production).' : 'Generated API reference.'}
---

${notice}

## ${escapeMdxText(title)}

- Contract version: \`${escapeMdxText(version)}\`
- Operations rendered: ${operationCount}
- Source: ${isFixture ? 'scaffold test fixture' : 'external canonical contract'}

The pages in this section are generated by \`npm run generate:openapi\` using
\`fumadocs-openapi\`. See the repository README for the DE-00A integration
steps.
`;
}

async function main() {
  const source = resolveContract();
  const document = readDocument(source.path);
  const info = (document.info ?? {}) as { title?: string; version?: string };
  const title = info.title ?? 'NineTwos API';
  const version = info.version ?? 'unknown';
  const fixtureMarker = document['x-ninetwos-scaffold-fixture'] === true;
  const isFixture = source.kind === 'fixture' || fixtureMarker;

  if (requireCanonical && fixtureMarker) {
    fail(
      `The contract at ${source.path} is marked as a scaffold fixture (x-ninetwos-scaffold-fixture=true).\n` +
        'A production build requires the real DE-00A canonical public contract.',
    );
  }

  console.log(
    `[openapi] source=${isFixture ? 'fixture' : 'canonical'} contract=${path.relative(root, source.path)} out=${path.relative(root, outDir)}`,
  );
  if (isFixture) {
    console.warn(
      '[openapi] WARNING: using the scaffold test fixture. This output must not be deployed as production API documentation.',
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

  const generatedFiles: string[] = [];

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
          file.content += `\n\n<Callout type="warn" title="Scaffold fixture — not production API documentation">\nThis operation page was generated from the TEST FIXTURE. It does not describe the NineTwos production API.\n</Callout>\n`;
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
