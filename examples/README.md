# Examples

Runnable examples referenced by the cookbook. They live in the documentation
repository; there is no separate examples repository.

Requirements:

- Node.js 20.9+ for the `.mjs` examples (uses global `fetch` and
  `TextDecoderStream`).
- `bash` and `curl` for the shell example.

Environment:

```bash
export NINETWOS_API_KEY="ntw_replace_with_your_project_api_key"
export NINETWOS_BASE_URL="https://api.ninetwos.com/v1"
export NINETWOS_MODEL="zuv-0.5"
export NINETWOS_MAX_COMPLETION_TOKENS="256" # example request value, not a limit
```

Run:

```bash
node examples/node/stream.mjs
node examples/node/retry.mjs
bash examples/curl/chat.sh
```

The examples use the canonical public API. Output caps must be discovered from
`GET /v1/models` (`capabilities.limits.max_output_tokens.recommended`) rather
than hardcoded as protocol constants. These examples demonstrate only the
documented compatibility subset and do not assert full OpenAI parity.
