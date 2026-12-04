#!/usr/bin/env node
// Retry a chat completion with exponential backoff and jitter.
import { randomUUID } from 'node:crypto';

const baseUrl = process.env.NINETWOS_BASE_URL;
const apiKey = process.env.NINETWOS_API_KEY;
const model = process.env.NINETWOS_MODEL ?? 'your-model-id';

if (!baseUrl || !apiKey) {
  console.error('Set NINETWOS_BASE_URL and NINETWOS_API_KEY.');
  process.exit(1);
}

const idempotencyKey = randomUUID();
const payload = {
  model,
  messages: [{ role: 'user', content: 'Hello with a safe retry' }],
  stream: false,
};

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

  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}`);
    error.status = response.status;
    error.body = await response.text().catch(() => '');
    throw error;
  }

  return response.json();
}

async function withRetry(fn, { attempts = 5, baseMs = 250 } = {}) {
  let lastError;
  for (let attemptNumber = 0; attemptNumber < attempts; attemptNumber++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const status = error?.status;
      const retryable =
        status === 429 || (status >= 500 && status <= 599) || status === undefined;
      if (!retryable || attemptNumber === attempts - 1) throw error;

      const delay = Math.min(baseMs * 2 ** attemptNumber, 10_000);
      const jitter = Math.floor(Math.random() * delay * 0.25);
      await new Promise((resolve) => setTimeout(resolve, delay + jitter));
    }
  }
  throw lastError;
}

const result = await withRetry(attempt);
console.log(JSON.stringify(result, null, 2));
