<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ninetwos/ninetwos-docs/main/public/media/ninetwos-white.svg">
    <img alt="NineTwo's" src="https://raw.githubusercontent.com/ninetwos/ninetwos-docs/main/public/media/ninetwos-black.svg" width="220">
  </picture>
</p>

# NineTwo's Documentation

The source for [docs.ninetwos.com](https://docs.ninetwos.com), covering the
Zuv public API, SDKs, CLI, MCP server, and CI integrations.

[![Documentation](https://img.shields.io/badge/docs-live-2563eb)](https://docs.ninetwos.com) [![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[Documentation](https://docs.ninetwos.com) · [Console](https://console.ninetwos.com) · [API reference](https://docs.ninetwos.com/docs/api-reference) · [GitHub organization](https://github.com/ninetwos)

## Developer ecosystem

| Product | Install | Repository |
| --- | --- | --- |
| Python SDK | `pip install ninetwos==0.1.0rc1` | [ninetwos-python](https://github.com/ninetwos/ninetwos-python) |
| TypeScript SDK | `npm install @ninetwos-/sdk` | [ninetwos-node](https://github.com/ninetwos/ninetwos-node) |
| CLI | `npm install --global @ninetwos-/cli` | [ninetwos-cli](https://github.com/ninetwos/ninetwos-cli) |
| MCP server | `npm install --global @ninetwos-/mcp` | [ninetwos-mcp](https://github.com/ninetwos/ninetwos-mcp) |
| GitHub Action | `ninetwos/ninetwos-action@v0.1.0` | [ninetwos-action](https://github.com/ninetwos/ninetwos-action) |

## Local development

Requirements: Node.js 20.9+ and npm 11+.

```bash
npm ci
export NINETWOS_OPENAPI_CONTRACT=/absolute/path/to/openapi.yaml
npm run dev
```

Open http://localhost:3000. The documentation is available at `/docs`.

## Production build

```bash
export NINETWOS_OPENAPI_CONTRACT=/absolute/path/to/openapi.yaml
npm run build:production
```

The static site is written to `out/`. It can be hosted by any static web server
or CDN; no Node.js runtime is required in production. Preview it locally with:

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
confirmation. It downloads the versioned public API contract artifact, runs all
checks, builds the static export, and deploys through the configured production
environment.

Infrastructure examples use generic AWS values. Copy
`iac/terraform/terraform.tfvars.example` to a gitignored `terraform.tfvars`
file and supply your own account, domain, bucket, and OIDC settings.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the documentation contribution
workflow. For product and API questions, use [SUPPORT.md](SUPPORT.md).

## Security

See [SECURITY.md](SECURITY.md) for responsible disclosure.

## License

MIT © NineTwo's. See [LICENSE](LICENSE).
