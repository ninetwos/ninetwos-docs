# NineTwos Docs

Static documentation for the NineTwos public API, built with Next.js, Fumadocs,
and FlexSearch. It produces a fully static `out/` directory and requires no
persistent Node server, database, or hosted search service.

> **Status:** DE-02 canonical integration. The API reference is generated from
> the DE-00A canonical public contract. Narrative pages target the canonical
> origin `https://api.ninetwos.com`. No production infrastructure is deployed
> and no packages are published.

## Canonical contract source

There is exactly one production contract input:

| Field | Value |
| --- | --- |
| Repository | `ninetwos/ninetwos-platform` |
| Branch | `de-00a/public-api-contract` |
| Commit | `4103ec16519fedafaad0cc4b12b09277c2a4e5a9` |
| Contract | `docs/api/openapi.yaml` |
| Companion fixtures | `docs/api/fixtures/*.json` (owned by DE-00A) |

The contract is fetched/cloned separately and consumed through
`NINETWOS_OPENAPI_CONTRACT`. It is **not vendored, copied, or hand-maintained**
in this repository. Generated files under `content/docs/api-reference/` are
gitignored.

The final contract includes durable replay semantics: completed replay is
resolved before serving dependencies, completed streaming requests replay as
stored JSON, cross-credential key reuse is rejected, and strict structural
validation (including `invalid_stream`) runs before replay.

The generator is plain ESM JavaScript (`scripts/generate-openapi.mjs`) run
directly by Node. It intentionally avoids TypeScript loaders so Node 22 CI uses
the same module resolution path as a plain Node import.

```bash
# Example local layout (clone is read-only for docs work).
git clone --branch de-00a/public-api-contract \
  https://github.com/ninetwos/ninetwos-platform.git ../de-00a-contract
git -C ../de-00a-contract checkout 4103ec16519fedafaad0cc4b12b09277c2a4e5a9

export NINETWOS_OPENAPI_CONTRACT="$PWD/../de-00a-contract/docs/api/openapi.yaml"
```

## Verified stack

Verified against the npm registry and a clean install on 2026-12-04:

| Package | Version | License | Notes |
| --- | --- | --- | --- |
| `next` | 16.5.0 | MIT | `output: 'export'`, `trailingSlash: true` |
| `react` / `react-dom` | 19.3.1 | MIT | Required by Fumadocs 16 |
| `fumadocs-core` | 16.19.10 | MIT | Search adapter: FlexSearch |
| `fumadocs-ui` | 16.19.10 | MIT | Docs layout and UI |
| `fumadocs-mdx` | 15.6.5 | MIT | Build-time MDX collection |
| `fumadocs-openapi` | 12.6.10 | MIT | Build-time reference generation |
| `flexsearch` | 0.8.212 | Apache-2.0 | Static client-side search index |
| `zod` | 4.6.7 | MIT | Fumadocs peer requirement (`^4.6.7`) |
| `yaml` | 2.9.1 | ISC | JSON/YAML contract parsing |
| `tailwindcss` | 4.3.0 | MIT | Build-time styling |
| `postcss` | 8.5.34 | MIT | Direct dependency + override for transitive copies |
| `typescript` | 6.0.3 | Apache-2.0 | Type checking |

`postcss` is declared directly and pinned through npm `overrides` so Next's
transitive copy also resolves to the fixed release. `npm audit` reports zero
vulnerabilities (including zero high/critical) after the update.

`@orama/core` is **not installed**. Fumadocs lists it as an optional peer for
its Orama adapter, but this project uses the FlexSearch adapter only. The
license audit walks all 317 installed packages (including transitive
dependencies) and fails on AGPL/SSPL/GPL/Commons-Clause or any Orama package.
Two weak-copyleft licenses are explicitly allowlisted:

- `LGPL-3.0-or-later`: `@img/sharp-libvips-darwin-arm64` (optional Next.js
  image dependency; this site uses `images.unoptimized`).
- `MPL-2.0`: `lightningcss` and its platform binary (Tailwind build tooling).

Compound SPDX expressions are parsed with AND/OR and parentheses. The policy
is conservative: every referenced license must be on the approved list, and
unknown or denied components fail closed. Regression tests cover the
Linux-only `@img/sharp-wasm32` expression `Apache-2.0 AND LGPL-3.0-or-later
AND MIT`, malformed expressions, and unknown compound licenses.

Evidence is written to `reports/license-report.json`.

## Requirements

- Node.js 20.9+ (verified with Node 22.23.5 and Node 24.22.2).
- npm 11+ (verified with npm 11.19.1).
- No AWS credentials are needed for local build or validation.

## Local development

```bash
npm ci
export NINETWOS_OPENAPI_CONTRACT="$PWD/../de-00a-contract/docs/api/openapi.yaml"
npm run dev
```

Open http://localhost:3000. For scaffold-only validation without the canonical
clone, use `npm run dev:scaffold`, which explicitly enables the test fixture.

## Build

### Canonical production build

```bash
export NINETWOS_OPENAPI_CONTRACT="$PWD/../de-00a-contract/docs/api/openapi.yaml"
npm run build:production
```

`build:production` sets `NINETWOS_REQUIRE_CANONICAL_CONTRACT=1`. It fails if
the contract is absent or if the document is marked as the scaffold fixture.
The generated reference contains the canonical title/version and the
"Generated from the canonical contract" label.

### Scaffold validation (fixture)

```bash
npm ci
npm run build:scaffold
```

This sets `NINETWOS_ALLOW_FIXTURE_CONTRACT=1`, generates reference pages from
`openapi/fixture/scaffold-fixture.json`, and exports the site to `out/`. The
fixture is used only to validate the pipeline in CI; it must never be deployed
as production API documentation.

### Contract resolution order

1. `NINETWOS_OPENAPI_CONTRACT` (JSON or YAML path).
2. `openapi/ninetwos-public.openapi.json` (gitignored local drop-in).
3. `openapi/contract.json` (gitignored local drop-in).
4. Fixture only when `NINETWOS_ALLOW_FIXTURE_CONTRACT=1`.

If none of these is available, the generator exits non-zero with an actionable
message. Generated files under `content/docs/api-reference/` are gitignored and
must never be hand-edited.

## Preview the static export

```bash
npm run build:production   # or build:scaffold
npm run preview
```

`preview` serves `out/` at http://localhost:4173. Any static file server can
be used; no Node runtime is required in production.

## Tests and checks

```bash
npm test               # OpenAPI pipeline (7 scenarios), content, internal links
npm run check:licenses # transitive license + Orama absence audit
npm run typecheck      # TypeScript
npm run test:all       # all of the above
```

`npm test` regenerates reference pages first (`pretest`). With
`NINETWOS_OPENAPI_CONTRACT` set and `NINETWOS_REQUIRE_CANONICAL_CONTRACT=1`,
content checks also assert that generated reference labels are canonical, not
fixture.

The OpenAPI pipeline tests verify:

1. No contract and no fixture opt-in fails.
2. `NINETWOS_REQUIRE_CANONICAL_CONTRACT=1` fails when the contract is absent.
3. Fixture mode succeeds only when explicitly enabled and labels its output.
4. An env/path JSON contract succeeds without fixture labels.
5. An env/path YAML contract succeeds.
6. A fixture-marked document is rejected in required-canonical mode.
7. An env path pointing to a missing file fails.

## Updating the canonical contract

1. Fetch the new DE-00A commit in the separate clone. Do not modify that clone
   from docs work and do not copy the spec into this repository.
2. Point `NINETWOS_OPENAPI_CONTRACT` at the new `docs/api/openapi.yaml`.
3. Run `npm run build:production`. The prebuild step regenerates
   `content/docs/api-reference/` from that single input.
4. Verify the generated reference is labelled canonical and review the
   operation pages.
5. Update narrative pages if the contract changes error codes, recovery
   semantics, capability fields, or compatibility boundaries. Keep
   per-operation levels in `content/docs/openai-compatibility.mdx` accurate;
   never claim full OpenAI parity.
6. Run `npm test`, `npm run check:licenses`, and `npm run typecheck`.
7. Archive `out/` as the deployment artifact. Infrastructure deployment is a
   separate, explicitly approved step (see `iac/terraform/README.md`).

## Repository layout

```text
app/                      Next.js App Router (static export)
  api/search/route.ts     Build-time FlexSearch index -> out/api/search
  docs/[[...slug]]/       Fumadocs pages
components/               Search dialog, MDX, OpenAPI renderers
content/docs/             Guides, drafts, cookbook, generated api-reference/
examples/                 Runnable cookbook examples (same repo)
lib/                      Source loader and contract-backed OpenAPI server
openapi/fixture/          TEST FIXTURE ONLY (not the canonical contract)
scripts/                  Generator and validation scripts
iac/terraform/            Prepared AWS static hosting (not applied)
.github/workflows/        CI/deploy definitions (separate local-only commit)
```

## CI note

The CI workflow is prepared in a separate local-only commit because the
available GitHub token lacks the `workflow` scope. It runs `npm ci`, fixture
reference generation, static build, content/link/license checks, and uploads
`out/` as an artifact. It does not deploy. See the PR description for the exact
local commit and the remaining credential blocker.

## AWS hosting (prepared, not applied)

`iac/terraform/` defines private S3, CloudFront OAC, ACM, Route 53, and GitHub
Actions OIDC deployment with safe placeholders. It has not been applied and no
AWS resources exist. See `iac/terraform/README.md` for validation and the
placeholder replacement checklist.

## Evidence (local verification)

Recorded on 2026-12-04 with Node `v22.23.5` / npm `11.19.1` (also checked with Node `v24.22.2`):

- Canonical contract: `ninetwos/ninetwos-platform@4103ec16519fedafaad0cc4b12b09277c2a4e5a9`,
  `docs/api/openapi.yaml` (version `0.5.0`, 5 operations).
- `npm ci`: clean install completed successfully (317 packages).
- `npm audit`: 0 vulnerabilities (0 high, 0 critical).
- `NINETWOS_OPENAPI_CONTRACT=../de-00a-contract/docs/api/openapi.yaml npm run build:production`:
  succeeded; generated reference labelled canonical, not fixture.
- `npm test` with the canonical contract: passed (7 OpenAPI scenarios,
  16 required content pages, 4 draft pages, internal links, canonical labels).
- `npm run check:licenses`: 11 regression tests passed, then the audit passed
  for 317 installed packages; no Orama packages; license counts: MIT 293, Apache-2.0 9, ISC 7, MPL-2.0 2,
  BSD-3-Clause 2, LGPL-3.0-or-later 1, CC-BY-4.0 1, BlueOak-1.0.0 1, 0BSD 1.
- `npm run typecheck`: passed (`tsc --noEmit`).
- Static output: `out/` (17 MB), including 22 documentation `index.html`
  pages, home, 404, and the FlexSearch index at `out/api/search`
  (709,616 bytes).
- Terraform 1.9.8 with AWS provider 5.100.0: `terraform fmt -recursive`
  returned no changes and `terraform validate` returned `Success! The
  configuration is valid.` No `plan` or `apply` was run.

### Static output details

`out/` contains 25 `index.html` files in total: 22 documentation pages plus
home, 404, and the not-found page. The generated canonical API reference
contains an index plus `listModels`, `createChatCompletion`, `getRequest`,
`listUsage`, and `getStatus` operation pages. No generated page contains the
scaffold-fixture label.
