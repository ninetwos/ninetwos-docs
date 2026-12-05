output "site_url" {
  description = "Public documentation URL."
  value       = local.site_url
}

output "bucket_name" {
  description = "Private S3 bucket that stores the exported site."
  value       = aws_s3_bucket.docs.id
}

output "bucket_arn" {
  description = "ARN of the private S3 bucket."
  value       = aws_s3_bucket.docs.arn
}

output "cloudfront_distribution_id" {
  description = "CloudFront distribution ID used for cache invalidations."
  value       = aws_cloudfront_distribution.docs.id
}

output "cloudfront_distribution_arn" {
  description = "CloudFront distribution ARN."
  value       = aws_cloudfront_distribution.docs.arn
}

output "cloudfront_domain_name" {
  description = "CloudFront-assigned domain name (previewable before DNS cutover)."
  value       = aws_cloudfront_distribution.docs.domain_name
}

output "deploy_role_arn" {
  description = "IAM role ARN for the GitHub Actions OIDC deployment workflow."
  value       = aws_iam_role.deploy.arn
}

output "deploy_role_name" {
  description = "IAM role name for the GitHub Actions OIDC deployment workflow."
  value       = aws_iam_role.deploy.name
}

output "acm_certificate_arn" {
  description = "Validated ACM certificate ARN (us-east-1)."
  value       = aws_acm_certificate.docs.arn
}

output "directory_index_function_arn" {
  description = "CloudFront Function ARN for extensionless route rewrites."
  value       = aws_cloudfront_function.directory_index.arn
}

output "dns_cutover_enabled" {
  description = "Whether public A/AAAA alias records are managed by this apply."
  value       = var.manage_dns
}
