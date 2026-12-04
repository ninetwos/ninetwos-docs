# NineTwos Docs

Static documentation scaffold for NineTwos, built with Next.js, Fumadocs, and
FlexSearch. It produces a fully static `out/` directory and requires no
persistent Node server, database, or hosted search service.

> **Status:** DE-02 scaffold. Narrative pages use placeholder hosts. The API
> reference is generated from the DE-00A canonical public contract when it is
> supplied; a clearly marked test fixture validates the pipeline in this
> repository. No production infrastructure is deployed and no packages are
> published.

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
| `zod` | 4.4.3 | MIT | Fumadocs peer requirement |
| `yaml` | 2.9.1 | ISC | JSON/YAML contract parsing |
| `tailwindcss` | 4.3.0 | MIT | Build-time styling |
| `typescript` | 6.0.3 | Apache-2.0 | Type checking |

`@orama/core` is **not installed**. Fumadocs lists it as an optional peer for
its Orama adapter, but this project uses the FlexSearch adapter only. The
license audit walks all 321 installed packages (including transitive
dependencies) and fails on AGPL/SSPL/GPL/Commons-Clause or any Orama package.
Two weak-copyleft licenses are explicitly allowlisted:

- `LGPL-3.0-or-later`: `@img/sharp-libvips-darwin-arm64` (optional Next.js
  image dependency; this site uses `images.unoptimized`).
- `MPL-2.0`: `lightningcss` and its platform binary (Tailwind build tooling).

Evidence is written to `reports/license-report.json`.

## Requirements

- Node.js 20.9+ (verified with Node 24.22.2).
- npm 11+ (verified with npm 11.19.1).
- No AWS credentials are needed for local build or validation.

## Local development

```bash
npm ci
npm run dev:scaffold
```

Open http://localhost:3000. `dev:scaffold` explicitly enables the test
fixture. Plain `npm run dev` requires a canonical contract, just like a
production build.

## Build

### Scaffold validation (fixture)

```bash
npm ci
npm run build:scaffold
```

This sets `NINETWOS_ALLOW_FIXTURE_CONTRACT=1`, generates reference pages from
`openapi/fixture/scaffold-fixture.json`, and exports the site to `out/`.

### Canonical contract build

```bash
NINETWOS_OPENAPI_CONTRACT=/absolute/path/to/de-00a-contract.json \
  npm run build:production
```

`build:production` sets `NINETWOS_REQUIRE_CANONICAL_CONTRACT=1`. It fails if
the contract is absent or if the document is marked as the scaffold fixture.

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
npm run build:scaffold
npm run preview
```

`preview` serves `out/` at http://localhost:4173. Any static file server can
be used; no Node runtime is required in production.

## Tests and checks

```bash
npm test              # OpenAPI pipeline (7 scenarios), content, internal links
npm run check:licenses # transitive license + Orama absence audit
npm run typecheck      # TypeScript
npm run test:all       # all of the above
```

`npm test` regenerates the fixture reference first (`pretest`). The OpenAPI
pipeline tests verify:

1. No contract and no fixture opt-in fails.
2. `NINETWOS_REQUIRE_CANONICAL_CONTRACT=1` fails when the contract is absent.
3. Fixture mode succeeds only when explicitly enabled and labels its output.
4. An env/path JSON contract succeeds without fixture labels.
5. An env/path YAML contract succeeds.
6. A fixture-marked document is rejected in required-canonical mode.
7. An env path pointing to a missing file fails.

## DE-00A integration steps

1. Obtain the canonical public contract artifact from DE-00A. Do not
   hand-maintain a second production specification in this repository.
2. Make it available to the build as a file path:
   - Local/CI: set `NINETWOS_OPENAPI_CONTRACT=/path/to/contract.json` (or
     `.yaml`/`.yml`), or place it at `openapi/ninetwos-public.openapi.json`
     (gitignored).
   - CI checkout: fetch the contract from its owning repository/artifact
     store before `npm run build`; do not commit it here.
3. Run `npm run build:production`. The prebuild step regenerates
   `content/docs/api-reference/` from that single input.
4. Review generated operation pages and update the per-operation levels in
   `content/docs/openai-compatibility.mdx`. Do not claim full OpenAI parity;
   unlisted surfaces remain "not claimed".
5. Run `npm test`, `npm run check:licenses`, and `npm run typecheck`.
6. Archive `out/` as the deployment artifact. Infrastructure deployment is a
   separate, explicitly approved step (see `iac/terraform/README.md`).

The generated reference includes a canonical-contract callout when the input
is not fixture-marked. If the canonical contract should carry a version or
title, ensure its `info.title` and `info.version` are set.

## Repository layout

```text
app/                      Next.js App Router (static export)
  api/search/route.ts     Build-time FlexSearch index -> out/api/search
  docs/[[...slug]]/       Fumadocs pages
components/               Search dialog, MDX, OpenAPI renderers
content/docs/             Guides, drafts, cookbook, generated api-reference/
examples/                 Runnable cookbook examples (same repo)
lib/                      Source loader and contract-backed OpenAPI server
openapi/fixture/          TEST FIXTURE ONLY
scripts/                  Generator and validation scripts
iac/terraform/            Prepared AWS static hosting (not applied)
.github/workflows/        CI/deploy definitions (see CI note below)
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

Recorded on 2026-12-04 with Node `v24.22.2` / npm `11.19.1`:

- `npm ci`: clean install completed successfully.
- `npm run build:scaffold`: succeeded; Next.js 16.5.0 static export.
- Static output: `out/` (19 documentation HTML pages plus the home page, 404,
  and the static search index at `out/api/search`).
- `npm test`: passed (7 OpenAPI scenarios, 16 required content pages, 4 draft
  pages, internal links).
- `npm run check:licenses`: passed for 321 installed packages; no Orama
  packages; license counts: MIT 297, Apache-2.0 9, ISC 7, MPL-2.0 2,
  BSD-3-Clause 2, LGPL-3.0-or-later 1, CC-BY-4.0 1, BlueOak-1.0.0 1, 0BSD 1.
- `npm run typecheck`: passed (`tsc --noEmit`).
- Terraform 1.9.8 with AWS provider 5.100.0: `terraform fmt -recursive`
  returned no changes and `terraform validate` returned `Success! The
  configuration is valid.` No `plan` or `apply` was run.
