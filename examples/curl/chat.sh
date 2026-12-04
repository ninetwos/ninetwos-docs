#!/usr/bin/env bash
set -euo pipefail

: "${NINETWOS_API_KEY:?Set NINETWOS_API_KEY}"
: "${NINETWOS_BASE_URL:?Set NINETWOS_BASE_URL, e.g. https://api.example.invalid/v1}"
: "${NINETWOS_MODEL:=your-model-id}"

curl -sS "$NINETWOS_BASE_URL/chat/completions" \
  -H "Authorization: Bearer $NINETWOS_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: cookbook-curl-001" \
  -d @- <<JSON
{
  "model": "$NINETWOS_MODEL",
  "messages": [{"role": "user", "content": "Hello from the cookbook"}],
  "stream": false
}
JSON
