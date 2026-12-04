#!/usr/bin/env node
/*
 * Tests for the build-time OpenAPI generation pipeline.
 *
 * Validates:
 *   - missing canonical contract fails clearly;
 *   - required-canonical mode fails without a contract;
 *   - fixture mode works only when explicitly enabled;
 *   - env/path canonical input works for JSON and YAML;
 *   - fixture marker cannot be used as a required canonical contract.
 */
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { stringify as stringifyYaml } from 'yaml';

const root = process.cwd();
const tmpRoot = path.join(root, '.tmp-openapi-check');
const tsx = path.join(root, 'node_modules/tsx/dist/cli.mjs');
const generator = path.join(root, 'scripts/generate-openapi.mts');
const fixture = path.join(root, 'openapi/fixture/scaffold-fixture.json');

const baseEnv = { ...process.env };
for (const key of Object.keys(baseEnv)) {
  if (key.startsWith('NINETWOS_')) delete baseEnv[key];
}

function run(env, label) {
  const result = spawnSync(process.execPath, [tsx, generator], {
    cwd: root,
    env: { ...baseEnv, ...env },
    encoding: 'utf8',
  });
  return {
    label,
    status: result.status,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
  };
}

function assert(condition, message, result) {
  if (condition) return;
  console.error(`FAIL: ${message}`);
  if (result) {
    console.error(`  exit: ${result.status}`);
    if (result.stdout) console.error(`  stdout:\n${result.stdout}`);
    if (result.stderr) console.error(`  stderr:\n${result.stderr}`);
  }
  process.exit(1);
}

rmSync(tmpRoot, { recursive: true, force: true });
mkdirSync(tmpRoot, { recursive: true });

// 1. No contract, no fixture opt-in -> fail.
let result = run(
  { NINETWOS_OPENAPI_OUT_DIR: path.join(tmpRoot, 'none') },
  'no-contract',
);
assert(result.status !== 0, 'build must fail without contract or fixture opt-in', result);
assert(
  /No canonical OpenAPI contract was found/.test(result.stderr),
  'missing-contract error must be actionable',
  result,
);

// 2. Required canonical mode -> fail.
result = run(
  {
    NINETWOS_REQUIRE_CANONICAL_CONTRACT: '1',
    NINETWOS_OPENAPI_OUT_DIR: path.join(tmpRoot, 'required'),
  },
  'required-missing',
);
assert(result.status !== 0, 'required-canonical mode must fail when absent', result);
assert(
  /Canonical OpenAPI contract is required but was not found/.test(result.stderr),
  'required-canonical error must be clear',
  result,
);

// 3. Fixture mode -> succeed and label output.
const fixtureOut = path.join(tmpRoot, 'fixture');
result = run(
  {
    NINETWOS_ALLOW_FIXTURE_CONTRACT: '1',
    NINETWOS_OPENAPI_OUT_DIR: fixtureOut,
  },
  'fixture',
);
assert(result.status === 0, 'fixture mode must succeed', result);
assert(
  existsSync(path.join(fixtureOut, 'index.mdx')),
  'fixture index page must be generated',
  result,
);
assert(
  existsSync(path.join(fixtureOut, 'listModels.mdx')),
  'fixture operation pages must be generated',
  result,
);
const fixtureIndex = readFileSync(path.join(fixtureOut, 'index.mdx'), 'utf8');
assert(
  /Scaffold fixture/.test(fixtureIndex),
  'fixture output must be clearly marked',
  result,
);
const fixtureMeta = JSON.parse(
  readFileSync(path.join(fixtureOut, 'meta.json'), 'utf8'),
);
assert(
  fixtureMeta.pages.includes('index') &&
    fixtureMeta.pages.includes('listModels') &&
    fixtureMeta.pages.includes('createChatCompletion'),
  'generated meta.json must include index and operations',
  result,
);

// 4. Env/path JSON canonical input -> succeed without fixture warning.
const canonicalJson = path.join(tmpRoot, 'canonical.json');
const canonicalDoc = JSON.parse(readFileSync(fixture, 'utf8'));
delete canonicalDoc['x-ninetwos-scaffold-fixture'];
canonicalDoc.info.title = 'Canonical Test Contract';
writeFileSync(canonicalJson, JSON.stringify(canonicalDoc, null, 2));
const canonicalOut = path.join(tmpRoot, 'canonical');
result = run(
  {
    NINETWOS_OPENAPI_CONTRACT: canonicalJson,
    NINETWOS_OPENAPI_OUT_DIR: canonicalOut,
  },
  'canonical-json',
);
assert(result.status === 0, 'env/path canonical JSON must succeed', result);
const canonicalIndex = readFileSync(path.join(canonicalOut, 'index.mdx'), 'utf8');
assert(
  /Generated from the canonical contract/.test(canonicalIndex) &&
    !/Scaffold fixture/.test(canonicalIndex),
  'canonical output must not be labelled as fixture',
  result,
);

// 5. Env/path YAML canonical input -> succeed.
const canonicalYaml = path.join(tmpRoot, 'canonical.yaml');
writeFileSync(canonicalYaml, stringifyYaml(canonicalDoc));
const yamlOut = path.join(tmpRoot, 'canonical-yaml');
result = run(
  {
    NINETWOS_OPENAPI_CONTRACT: canonicalYaml,
    NINETWOS_OPENAPI_OUT_DIR: yamlOut,
  },
  'canonical-yaml',
);
assert(result.status === 0, 'env/path canonical YAML must succeed', result);
assert(
  existsSync(path.join(yamlOut, 'createChatCompletion.mdx')),
  'YAML canonical operations must be generated',
  result,
);

// 6. A fixture-marked document cannot satisfy required-canonical mode.
result = run(
  {
    NINETWOS_REQUIRE_CANONICAL_CONTRACT: '1',
    NINETWOS_OPENAPI_CONTRACT: fixture,
    NINETWOS_OPENAPI_OUT_DIR: path.join(tmpRoot, 'fixture-as-canonical'),
  },
  'fixture-as-canonical',
);
assert(
  result.status !== 0,
  'fixture-marked document must be rejected in required-canonical mode',
  result,
);
assert(
  /marked as a scaffold fixture/.test(result.stderr),
  'fixture-marked rejection must explain why',
  result,
);

// 7. Env pointing to a missing file -> fail.
result = run(
  {
    NINETWOS_OPENAPI_CONTRACT: path.join(tmpRoot, 'does-not-exist.json'),
    NINETWOS_OPENAPI_OUT_DIR: path.join(tmpRoot, 'missing-env'),
  },
  'missing-env-file',
);
assert(result.status !== 0, 'missing env contract path must fail', result);

rmSync(tmpRoot, { recursive: true, force: true });
console.log('OpenAPI pipeline checks passed (7 scenarios).');
