import path from 'node:path';
import { existsSync } from 'node:fs';
import { createOpenAPI } from 'fumadocs-openapi/server';

/**
 * Resolve the same external canonical contract used by
 * scripts/generate-openapi.mjs. The generator validates the contract before
 * `next build` runs; this module only loads it for build-time rendering.
 */
function resolveContractPath(): string {
  const root = process.cwd();
  const fromEnv = process.env.NINETWOS_OPENAPI_CONTRACT?.trim();
  if (fromEnv) return path.resolve(root, fromEnv);

  const candidates = [
    path.join(root, 'openapi/ninetwos-public.openapi.json'),
    path.join(root, 'openapi/contract.json'),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }

  if (process.env.NINETWOS_ALLOW_FIXTURE_CONTRACT === '1') {
    return path.join(root, 'openapi/fixture/scaffold-fixture.json');
  }

  throw new Error(
    'OpenAPI contract not found while loading the docs. Run `npm run build:scaffold` for fixture validation or set NINETWOS_OPENAPI_CONTRACT to the DE-00A canonical contract.',
  );
}

export const openapi = createOpenAPI({
  input: {
    'ninetwos-public': resolveContractPath(),
  },
});
