# NineTwo's Documentation

Documentation for the NineTwo's public API, official SDKs, CLI, MCP server, and
CI integrations. The site is built with Next.js and Fumadocs and exported as
static files, including the API reference and client-side search index.

## Requirements

- Node.js 20.9 or newer.
- npm 11 or newer.

## Local development

```bash
npm ci
export NINETWOS_OPENAPI_CONTRACT=/absolute/path/to/openapi.yaml
npm run dev
```

Open http://localhost:3000. The root path opens the documentation directly.

## Production build

```bash
export NINETWOS_OPENAPI_CONTRACT=/absolute/path/to/openapi.yaml
npm run build:production
```

The static site is written to `out/`. It can be hosted by any static web server
or CDN; no Node.js runtime is required in production.

To preview the exported site locally:

```bash
npm run preview
```

The preview is available at http://localhost:4173.

## Validation

```bash
npm test
npm run typecheck
npm run check:licenses
```

The checks cover OpenAPI generation, required documentation pages, public
wording, internal links, dependency licenses, and the absence of unsupported
search dependencies.

## Deployment

The `deploy.yml` workflow publishes the exported site after an explicit manual
confirmation. It runs the same checks before deploying to the configured
production hosting environment.
