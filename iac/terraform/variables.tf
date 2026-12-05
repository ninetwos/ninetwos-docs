variable "project" {
  description = "Project name used in resource names and tags."
  type        = string
  default     = "ninetwos-docs"
}

variable "environment" {
  description = "Deployment environment name."
  type        = string
  default     = "production"
}

variable "aws_region" {
  description = "AWS region for regional application resources (private docs bucket)."
  type        = string
  default     = "eu-north-1"
}

variable "global_aws_region" {
  description = "Service region for global resources: CloudFront and the CloudFront-required ACM certificate."
  type        = string
  default     = "us-east-1"

  validation {
    condition     = var.global_aws_region == "us-east-1"
    error_message = "CloudFront ACM viewer certificates must be in us-east-1."
  }
}

variable "domain_name" {
  description = "Public documentation hostname. Replace the placeholder before use."
  type        = string
  default     = "docs.example.invalid"

  validation {
    condition     = !endswith(var.domain_name, ".invalid")
    error_message = "Replace the .invalid placeholder domain with a real hostname before applying."
  }
}

variable "hosted_zone_id" {
  description = "Route 53 hosted zone ID for domain_name. Replace the placeholder before use."
  type        = string
  default     = "Z000000000000000000000"

  validation {
    condition     = can(regex("^Z[A-Z0-9]{6,}$", var.hosted_zone_id)) && var.hosted_zone_id != "Z000000000000000000000"
    error_message = "Set a real Route 53 hosted zone ID before applying."
  }
}

variable "bucket_name" {
  description = "Globally unique private S3 bucket name. Replace the placeholder before use."
  type        = string
  default     = "ninetwos-docs-placeholder-000000000000"
}

variable "manage_dns" {
  description = "Create the public docs.ninetwos.com A/AAAA alias records. Keep false for the first infrastructure apply; enable only for the approved DNS cutover."
  type        = bool
  default     = false
}

variable "github_org" {
  description = "GitHub organization that owns the repository."
  type        = string
  default     = "ninetwos"
}

variable "github_repo" {
  description = "GitHub repository name."
  type        = string
  default     = "ninetwos-docs"
}

variable "github_deploy_branch" {
  description = "Branch allowed to assume the deployment role."
  type        = string
  default     = "main"
}

variable "github_environment" {
  description = "GitHub Actions environment allowed to assume the deployment role."
  type        = string
  default     = "production"
}

variable "create_github_oidc_provider" {
  description = "Create the GitHub Actions OIDC provider. Set false if the account already has one."
  type        = bool
  default     = true
}

variable "github_oidc_provider_arn" {
  description = "Existing GitHub OIDC provider ARN. Required when create_github_oidc_provider is false."
  type        = string
  default     = ""

  validation {
    condition     = var.create_github_oidc_provider || var.github_oidc_provider_arn != ""
    error_message = "Provide github_oidc_provider_arn when create_github_oidc_provider is false."
  }
}

variable "github_oidc_thumbprint" {
  description = "GitHub Actions OIDC TLS thumbprint. Verify against current GitHub/AWS guidance before applying."
  type        = string
  default     = "6938fd4d98bab03faadb97b34396831e3780aea1"
}

variable "price_class" {
  description = "CloudFront price class."
  type        = string
  default     = "PriceClass_100"
}

variable "html_cache_default_ttl" {
  description = "Default CloudFront TTL (seconds) for HTML and other non-hashed content. Deploys invalidate /*."
  type        = number
  default     = 300
}

variable "html_cache_max_ttl" {
  description = "Maximum CloudFront TTL (seconds) for HTML and other non-hashed content."
  type        = number
  default     = 3600
}

variable "github_org_id" {
  type        = string
  description = "Immutable GitHub organization/user ID used in OIDC subject claims"
  default     = "364890063"
}

variable "github_repo_id" {
  type        = string
  description = "Immutable GitHub repository ID used in OIDC subject claims"
  default     = "1483672591"
}
