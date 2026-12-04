#!/usr/bin/env node
/*
 * License and search-engine audit.
 *
 * Walks every installed package (including transitive dependencies), verifies
 * licenses against an allowlist, and fails on AGPL/SSPL/GPL or any Orama
 * package. Writes machine-readable evidence to reports/.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const nodeModules = path.join(root, 'node_modules');
const reportsDir = path.join(root, 'reports');

const allowedLicenses = new Set([
  '0BSD',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'BlueOak-1.0.0',
  'CC-BY-4.0',
  'CC0-1.0',
  'ISC',
  'LGPL-3.0-or-later',
  'MIT',
  'MIT-0',
  'MPL-2.0',
  'Python-2.0',
  'Unlicense',
  'Unlicensed',
]);

// LGPL-3.0-or-later (sharp/libvips optional image dependency) and MPL-2.0
// (lightningcss build-time CSS tooling) are intentionally allowlisted above.
// AGPL/SSPL/GPL/Commons-Clause remain forbidden.
const deniedLicensePatterns = [
  /AGPL/i,
  /SSPL/i,
  /(?<!L)GPL-3/i,
  /(?<!L)GPL-2/i,
  /Commons-Clause/i,
];

function packageDirs(dir) {
  const result = [];

  function addPackage(packageDir) {
    result.push(packageDir);
    const nested = path.join(packageDir, 'node_modules');
    if (existsSync(nested)) walkNodeModules(nested);
  }

  function walkNodeModules(modulesDir) {
    for (const entry of readdirSync(modulesDir)) {
      if (entry.startsWith('.') || entry === '.bin') continue;
      const full = path.join(modulesDir, entry);
      if (!statSync(full).isDirectory()) continue;
      if (entry.startsWith('@')) {
        for (const child of readdirSync(full)) {
          const scoped = path.join(full, child);
          if (statSync(scoped).isDirectory()) addPackage(scoped);
        }
      } else {
        addPackage(full);
      }
    }
  }

  walkNodeModules(dir);
  return result;
}

function readLicense(pkg) {
  if (typeof pkg.license === 'string') return pkg.license;
  if (pkg.license && typeof pkg.license === 'object' && pkg.license.type) {
    return String(pkg.license.type);
  }
  if (Array.isArray(pkg.licenses)) {
    return pkg.licenses
      .map((entry) => (typeof entry === 'string' ? entry : entry?.type))
      .filter(Boolean)
      .join(' OR ');
  }
  return 'UNKNOWN';
}

const packages = [];
const failures = [];

if (!existsSync(nodeModules)) {
  console.error('node_modules is missing; run npm ci first.');
  process.exit(1);
}

for (const dir of packageDirs(nodeModules)) {
  const manifestPath = path.join(dir, 'package.json');
  if (!existsSync(manifestPath)) continue;
  const pkg = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const name = pkg.name ?? path.relative(nodeModules, dir);
  const version = pkg.version ?? 'UNKNOWN';
  const license = readLicense(pkg);
  packages.push({ name, version, license });

  if (/^@orama\//i.test(name) || /^orama$/i.test(name)) {
    failures.push(`Forbidden search package installed: ${name}@${version}`);
  }
  if (deniedLicensePatterns.some((pattern) => pattern.test(license))) {
    failures.push(`Denied license ${license}: ${name}@${version}`);
  }
  if (!allowedLicenses.has(license)) {
    failures.push(`License not on allowlist (${license}): ${name}@${version}`);
  }
}

packages.sort((a, b) => a.name.localeCompare(b.name));
mkdirSync(reportsDir, { recursive: true });
writeFileSync(
  path.join(reportsDir, 'license-report.json'),
  `${JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      packageCount: packages.length,
      allowedLicenses: [...allowedLicenses].sort(),
      packages,
    },
    null,
    2,
  )}\n`,
);

const licenseCounts = {};
for (const pkg of packages) {
  licenseCounts[pkg.license] = (licenseCounts[pkg.license] ?? 0) + 1;
}

if (failures.length > 0) {
  console.error('License checks failed:');
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(`License checks passed for ${packages.length} installed packages.`);
console.log('License summary:', JSON.stringify(licenseCounts));
