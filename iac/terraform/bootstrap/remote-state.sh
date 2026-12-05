#!/usr/bin/env bash
# One-time remote-state bootstrap for ninetwos-docs production.
# Review and run manually with the infrastructure owner's AWS credentials.
# This script is NOT run by CI and is not part of terraform apply.
set -euo pipefail

STATE_BUCKET="ninetwos-terraform-state-123456789012-us-east-1"
LOCK_TABLE="ninetwos-terraform-locks"
REGION="us-east-1"

if [[ "${CONFIRM_BOOTSTRAP:-}" != "ninetwos-docs-production" ]]; then
  cat >&2 <<'EOF'
Refusing to create AWS resources without explicit confirmation.
Review the commands below, then run:
  CONFIRM_BOOTSTRAP=ninetwos-docs-production ./bootstrap/remote-state.sh
EOF
  exit 1
fi

aws s3api create-bucket \
  --bucket "$STATE_BUCKET" \
  --region "$REGION"

aws s3api put-public-access-block \
  --bucket "$STATE_BUCKET" \
  --region "$REGION" \
  --public-access-block-configuration \
  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true

aws s3api put-bucket-ownership-controls \
  --bucket "$STATE_BUCKET" \
  --region "$REGION" \
  --ownership-controls 'Rules=[{ObjectOwnership=BucketOwnerEnforced}]'

aws s3api put-bucket-versioning \
  --bucket "$STATE_BUCKET" \
  --region "$REGION" \
  --versioning-configuration Status=Enabled

aws s3api put-bucket-encryption \
  --bucket "$STATE_BUCKET" \
  --region "$REGION" \
  --server-side-encryption-configuration \
  '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'

aws dynamodb create-table \
  --table-name "$LOCK_TABLE" \
  --region "$REGION" \
  --attribute-definitions AttributeName=LockID,AttributeType=S \
  --key-schema AttributeName=LockID,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST

aws dynamodb wait table-exists \
  --table-name "$LOCK_TABLE" \
  --region "$REGION"

cat <<EOF
Remote state is ready:
  bucket:         s3://${STATE_BUCKET}
  lock table:     ${LOCK_TABLE}
  state key:      ninetwos-docs/production/terraform.tfstate
  region:         ${REGION}

Next:
  cd iac/terraform
  terraform init
  terraform plan -out=docs-production.tfplan
EOF
