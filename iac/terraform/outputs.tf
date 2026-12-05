output "site_url" {
  description = "Public documentation URL (placeholder until a real domain is supplied)."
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
  description = "CloudFront-assigned domain name."
  value       = aws_cloudfront_distribution.docs.domain_name
}

output "deploy_role_arn" {
  description = "IAM role ARN for the GitHub Actions OIDC deployment workflow."
  value       = aws_iam_role.deploy.arn
}

output "acm_certificate_arn" {
  description = "Validated ACM certificate ARN (us-east-1)."
  value       = aws_acm_certificate.docs.arn
}
