#!/usr/bin/env node
/**
 * Regression tests for compound SPDX license expressions.
 *
 * Run directly: node --test scripts/check-licenses.test.mjs
 * Also runs as part of: npm run check:licenses
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createLicensePolicy } from './license-policy.mjs';

const policy = createLicensePolicy();
const checkerPath = path.resolve('scripts/check-licenses.mjs');

test('sharp wasm32 compound expression is accepted', () => {
  const license = 'Apache-2.0 AND LGPL-3.0-or-later AND MIT';
  assert.equal(policy.isAllowed(license), true);
  assert.equal(policy.isDenied(license), false);
  assert.equal(policy.isAcceptable(license), true);
});

test('parenthesized expressions are parsed and accepted', () => {
  const license = '(Apache-2.0 OR MIT) AND LGPL-3.0-or-later';
  assert.equal(policy.isAllowed(license), true);
  assert.equal(policy.isAcceptable(license), true);
});

test('all-approved OR alternatives are accepted', () => {
  assert.equal(policy.isAcceptable('MIT OR Apache-2.0'), true);
});

test('unknown components fail in AND expressions', () => {
  const license = 'Apache-2.0 AND LicenseRef-Proprietary';
  assert.equal(policy.isAllowed(license), false);
  assert.equal(policy.isAcceptable(license), false);
});

test('unknown components fail in OR expressions', () => {
  const license = 'MIT OR LicenseRef-Proprietary';
  assert.equal(policy.isAllowed(license), false);
  assert.equal(policy.isAcceptable(license), false);
});

test('denied license families fail even alongside approved licenses', () => {
  assert.equal(policy.isDenied('MIT OR AGPL-3.0'), true);
  assert.equal(policy.isAcceptable('MIT OR AGPL-3.0'), false);
  assert.equal(policy.isAcceptable('MIT AND GPL-3.0-only'), false);
});

test('LGPL-3.0-or-later is approved but not treated as GPL', () => {
  assert.equal(policy.isAllowed('LGPL-3.0-or-later'), true);
  assert.equal(policy.isDenied('LGPL-3.0-or-later'), false);
});

test('WITH exceptions use the approved base license', () => {
  assert.equal(
    policy.isAcceptable('Apache-2.0 WITH LLVM-exception'),
    true,
  );
});

test('malformed or unknown expressions fail closed', () => {
  for (const license of ['', 'MIT AND', 'OR MIT', 'UNKNOWN', 'MIT OR']) {
    assert.equal(policy.isAcceptable(license), false, license);
  }
});

function runCheckerWithLicense(license) {
  const dir = mkdtempSync(path.join(tmpdir(), 'license-check-'));
  const packageDir = path.join(dir, 'node_modules', '@img', 'sharp-wasm32');
  mkdirSync(packageDir, { recursive: true });
  writeFileSync(
    path.join(packageDir, 'package.json'),
    `${JSON.stringify(
      {
        name: '@img/sharp-wasm32',
        version: '0.35.6',
        license,
      },
      null,
      2,
    )}\n`,
  );

  const result = spawnSync(process.execPath, [checkerPath], {
    cwd: dir,
    encoding: 'utf8',
  });

  return { dir, result };
}

test('checker accepts the Linux sharp-wasm32 optional package end to end', (t) => {
  const { dir, result } = runCheckerWithLicense(
    'Apache-2.0 AND LGPL-3.0-or-later AND MIT',
  );
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /License checks passed for 1 installed packages/);
});

test('checker rejects an unknown compound license end to end', (t) => {
  const { dir, result } = runCheckerWithLicense(
    'MIT AND LicenseRef-Proprietary',
  );
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  assert.notEqual(result.status, 0);
  assert.match(
    result.stderr,
    /License not on allowlist \(MIT AND LicenseRef-Proprietary\)/,
  );
});
