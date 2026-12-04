# AWS static hosting IaC (prepared, NOT applied)

This Terraform configuration prepares the production hosting path for the
static `out/` export. **No resources have been created and `terraform apply`
has not been run.**

## Architecture

- Private S3 bucket (all public access blocked, versioning, SSE-S3).
- CloudFront distribution with Origin Access Control (OAC); the bucket policy
  allows only the CloudFront distribution ARN.
- ACM certificate in `us-east-1` with DNS validation.
- Route 53 A/AAAA alias records to CloudFront.
- GitHub Actions OIDC provider and a least-privilege deployment role scoped to
  `ninetwos/ninetwos-docs` on the configured branch/environment.
- No persistent Node server, database, hosted search, or public S3 website
  endpoint.

## Placeholders to replace

| Value | Placeholder | Where |
| --- | --- | --- |
| Domain | `docs.example.invalid` | `domain_name` |
| Hosted zone | `Z000000000000000000000` | `hosted_zone_id` |
| Bucket | `ninetwos-docs-placeholder-000000000000` | `bucket_name` |
| AWS account | Derived by the AWS provider; no account ID is hardcoded | n/a |
| GitHub OIDC provider | Created by default, or supply an existing ARN | `create_github_oidc_provider`, `github_oidc_provider_arn` |
| Deploy role | Output `deploy_role_arn` after apply | GitHub `production` environment secret/variable |

## Validate without applying

```bash
cd iac/terraform
terraform fmt -recursive
terraform init -backend=false
terraform validate
```

`terraform validate` does not contact AWS. Do not run `plan`/`apply` with the
placeholder values; the variable validations intentionally reject `.invalid`
and the placeholder hosted zone.

## Future use (not performed here)

1. Replace placeholders in a local, uncommitted `terraform.tfvars`.
2. Configure remote state and review a plan with the infrastructure owner.
3. Apply only after approval.
4. Set the GitHub environment variable/secret used by the deployment workflow
   to the `deploy_role_arn` output.
5. Upload `out/` and invalidate CloudFront from the OIDC workflow.
