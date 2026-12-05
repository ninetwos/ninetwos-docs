#!/usr/bin/env node
// Retry a chat completion with coded-error classification, exponential
// backoff, and one idempotency key/payload for the logical operation.
import { randomUUID } from 'node:crypto';

const baseUrl = process.env.NINETWOS_BASE_URL ?? 'https://api.ninetwos.com/v1';
const apiKey = process.env.NINETWOS_API_KEY;
const model = process.env.NINETWOS_MODEL ?? 'zuv-0.5';
const maxCompletionTokens = Number(
  process.env.NINETWOS_MAX_COMPLETION_TOKENS ?? '256',
);

if (!apiKey) {
  console.error('Set NINETWOS_API_KEY.');
  process.exit(1);
}

const idempotencyKey =
  process.env.NINETWOS_IDEMPOTENCY_KEY ?? randomUUID();
const payload = {
  model,
  messages: [{ role: 'user', content: 'Hello with a safe retry' }],
  max_completion_tokens: maxCompletionTokens,
  stream: false,
};

const retryableCodes = new Set([
  'execution_in_progress',
  'execution_already_processing',
  'rate_limit_exceeded',
  'rate_limited',
  'concurrency_limit',
  'model_unavailable',
  'serving_unavailable',
  'tokenizer_unavailable',
  'reservation_unconfirmed',
  'completed_evidence_unavailable',
  'service_unavailable',
]);

async function attempt() {
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(payload),
  });

  if (response.ok) return response.json();

  const body = await response.json().catch(() => null);
  const code = body?.error?.code;
  const error = new Error(`${response.status} ${code ?? 'unknown_error'}`);
  error.status = response.status;
  error.code = code;
  error.retryAfter = Number(response.headers.get('retry-after'));
  error.requestId = response.headers.get('x-request-id');
  throw error;
}

async function withRetry(fn, { attempts = 5, baseMs = 250 } = {}) {
  let lastError;

  for (let attemptNumber = 0; attemptNumber < attempts; attemptNumber++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const retryable = retryableCodes.has(error?.code);
      if (!retryable || attemptNumber === attempts - 1) throw error;

      const delay =
        Number.isFinite(error.retryAfter) && error.retryAfter > 0
          ? error.retryAfter * 1000
          : Math.min(baseMs * 2 ** attemptNumber, 10_000) +
            Math.floor(Math.random() * baseMs);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

try {
  const result = await withRetry(attempt);
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error({
    message: error.message,
    code: error.code,
    requestId: error.requestId,
    idempotencyKey,
    recovery:
      error.code === 'inference_outcome_unknown'
        ? 'Retry the same key to obtain X-Request-Id, then poll /v1/requests/{id}.'
        : 'Do not change the payload or key unless the error class permits it.',
  });
  process.exit(1);
}
