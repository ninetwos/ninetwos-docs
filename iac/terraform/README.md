# AWS static hosting IaC (prepared, NOT applied)

This Terraform configuration prepares the production hosting path for the
static `out/` export. **No resources have been created and `terraform apply`
has not been run.**

## Architecture

- Private regional S3 bucket in `eu-north-1` (all public access blocked,
  versioning, SSE-S3, `BucketOwnerEnforced`). No public website endpoint.
- CloudFront distribution using an Origin Access Control (OAC); the bucket
  policy allows only `s3:GetObject` from the docs distribution ARN.
- CloudFront Function on viewer-request rewrites extensionless routes to
  `index.html`, so the private S3 REST origin serves `/docs/`, `/docs/foo/`,
  `/docs/api-reference/`, and the home route correctly. Real files such as
  `/_next/static/*`, `/api/search`, and `/404.html` are not rewritten.
- CloudFront response headers policy: CSP `frame-ancestors 'none'; object-src
  'none'; base-uri 'self'`, `nosniff`, `DENY`, `strict-origin-when-cross-origin`,
  and HSTS `max-age=86400` (raise after stable cutover).
- Cache policies:
  - `/_next/static/*`: one year, immutable (`31536000` seconds), gzip + brotli.
  - Everything else: short HTML/search caching (0/300/3600 seconds). Each
    deployment invalidates `/*`.
- ACM DNS-validated certificate for `docs.ninetwos.com` in `us-east-1`
  (required by CloudFront), with validation records in hosted zone
  `Z0585187R0E7MAAFJD3V`.
- Optional Route 53 A/AAAA aliases to CloudFront. `manage_dns` defaults to
  `false` so the first apply creates the certificate and distribution without
  public DNS cutover; enable it in a second reviewed apply.
- GitHub Actions OIDC deployment role `ninetwos-docs-github-deploy`, scoped to
  `ninetwos/ninetwos-docs` on `main` / the `production` environment, with only
  S3 object sync and CloudFront invalidation permissions.
- No persistent Node server, database, hosted search, or public S3 website
  endpoint. The static architecture, FlexSearch index, OpenAPI generation, and
  license policy are unchanged.

## Remote state

`versions.tf` contains the concrete S3 backend:

| Setting | Value |
| --- | --- |
| Bucket | `ninetwos-terraform-state-021019539309-us-east-1` |
| Key | `ninetwos-docs/production/terraform.tfstate` |
| Region | `us-east-1` |
| Lock table | `ninetwos-terraform-locks` (`LockID`, on-demand) |
| Encryption | SSE-S3 (`encrypt = true`) |

Bootstrap once, with infrastructure-owner credentials:

```bash
cd iac/terraform
CONFIRM_BOOTSTRAP=ninetwos-docs-production ./bootstrap/remote-state.sh
terraform init
```

The script creates a private, versioned, encrypted state bucket with public
access blocked and a DynamoDB lock table. It refuses to run without the
explicit confirmation variable. Do not run it from CI.

## Production values

`terraform.tfvars.example` is resolved for account `021019539309`. Copy it to
the gitignored `terraform.tfvars`:

```bash
cp terraform.tfvars.example terraform.tfvars
```

Key values: `aws_region = "eu-north-1"`, `global_aws_region = "us-east-1"`,
bucket `ninetwos-docs-021019539309-eu-north-1`, domain `docs.ninetwos.com`,
hosted zone `Z0585187R0E7MAAFJD3V`, and the existing account OIDC provider.
`manage_dns = false` initially. Recheck global bucket-name uniqueness at apply
time.

## Validate without applying

```bash
cd iac/terraform
terraform fmt -check -recursive
terraform init -backend=false -input=false
terraform validate
```

`terraform validate` does not contact AWS. Do not run `plan`/`apply` with the
placeholder values; the variable validations intentionally reject `.invalid`
and the placeholder hosted zone.

## Apply order (future, approval required)

1. Bootstrap remote state and run `terraform init`.
2. Copy the resolved `terraform.tfvars.example` to `terraform.tfvars`.
3. `terraform plan -out=docs-production.tfplan`; review with the infrastructure
   owner. With `manage_dns = false`, only the ACM validation DNS record is
   created, not the public docs alias.
4. Apply the reviewed plan. Record `deploy_role_arn`,
   `cloudfront_distribution_id`, and `cloudfront_domain_name` outputs.
5. Configure the protected GitHub `production` environment (variables below),
   then run the manual deploy workflow to build and sync `out/`.
6. Smoke-test `https://<distribution>.cloudfront.net` before DNS cutover.
7. Set `manage_dns = true`, review the DNS-only plan, and apply with DNS-owner
   approval. Verify `https://docs.ninetwos.com`.

## GitHub production environment

| Type | Name | Value |
| --- | --- | --- |
| Variable | `AWS_DEPLOY_ROLE_ARN` | `arn:aws:iam::021019539309:role/ninetwos-docs-github-deploy` |
| Variable | `AWS_REGION` | `eu-north-1` |
| Variable | `DOCS_BUCKET_NAME` | `ninetwos-docs-021019539309-eu-north-1` |
| Variable | `CLOUDFRONT_DISTRIBUTION_ID` | `terraform output cloudfront_distribution_id` |
| Secret | `NINETWOS_PLATFORM_READ_TOKEN` | Scoped read-only credential for `ninetwos/ninetwos-platform` contents |

The deploy workflow checks out the pinned final DE-00A contract from
`ninetwos/ninetwos-platform` at
`f3edbe1d9fffc1987bb4d064cd7dcddca5365950` (merged PR #20 on `main`), runs
tests/typecheck/license audit, builds with `NINETWOS_REQUIRE_CANONICAL_CONTRACT=1`,
refuses fixture-labelled output, syncs the static export with cache metadata,
and waits for the `/*` CloudFront invalidation to complete.
