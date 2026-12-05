terraform {
  required_version = ">= 1.6.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.70"
    }
  }

  # Example remote-state backend. Replace the bucket and lock table names before use. Bootstrap the bucket and lock table with
  # bootstrap/remote-state.sh before running `terraform init`.
  backend "s3" {
    bucket         = "ninetwos-terraform-state-123456789012-us-east-1"
    key            = "ninetwos-docs/production/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "ninetwos-terraform-locks"
    encrypt        = true
  }
}

# Regional application resources (the private docs bucket) live in eu-north-1.
provider "aws" {
  region = var.aws_region

  default_tags {
    tags = local.tags
  }
}

# CloudFront is global, but its viewer certificate must be in us-east-1. The
# CloudFront resources use this provider alias as their service endpoint.
provider "aws" {
  alias  = "us_east_1"
  region = var.global_aws_region

  default_tags {
    tags = local.tags
  }
}
