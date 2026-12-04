# Examples

Runnable examples referenced by the cookbook. They live in the documentation
repository; there is no separate examples repository.

Requirements:

- Node.js 20.9+ for the `.mjs` examples (uses global `fetch` and
  `TextDecoderStream`).
- `bash` and `curl` for the shell example.

Environment:

```bash
export NINETWOS_API_KEY="nt_test_placeholder"
export NINETWOS_BASE_URL="https://api.example.invalid/v1"
export NINETWOS_MODEL="your-model-id"
```

Run:

```bash
node examples/node/stream.mjs
node examples/node/retry.mjs
bash examples/curl/chat.sh
```

The hosts and model IDs are placeholders. These examples demonstrate only the
documented compatibility subset and do not assert full OpenAI parity.
