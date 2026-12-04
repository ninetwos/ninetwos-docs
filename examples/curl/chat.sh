#!/usr/bin/env bash
set -euo pipefail

: "${NINETWOS_API_KEY:?Set NINETWOS_API_KEY}"
: "${NINETWOS_BASE_URL:=https://api.ninetwos.com/v1}"
: "${NINETWOS_MODEL:=zuv-0.5}"
: "${NINETWOS_MAX_COMPLETION_TOKENS:=256}"
: "${NINETWOS_IDEMPOTENCY_KEY:=cookbook-curl-001}"

curl -sS "$NINETWOS_BASE_URL/chat/completions" \
  -H "Authorization: Bearer $NINETWOS_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $NINETWOS_IDEMPOTENCY_KEY" \
  -d @- <<JSON
{
  "model": "$NINETWOS_MODEL",
  "messages": [{"role": "user", "content": "Hello from the cookbook"}],
  "max_completion_tokens": $NINETWOS_MAX_COMPLETION_TOKENS,
  "stream": false
}
JSON
