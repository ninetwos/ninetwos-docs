#!/usr/bin/env node
// Stream a chat completion using only Node.js built-ins.
import { randomUUID } from 'node:crypto';

const baseUrl = process.env.NINETWOS_BASE_URL ?? 'https://api.ninetwos.com/v1';
const apiKey = process.env.NINETWOS_API_KEY;
const model = process.env.NINETWOS_MODEL ?? 'zuv-0.5';
const maxCompletionTokens = Number(
  process.env.NINETWOS_MAX_COMPLETION_TOKENS ?? '256',
);
const idempotencyKey =
  process.env.NINETWOS_IDEMPOTENCY_KEY ?? randomUUID();

if (!apiKey) {
  console.error('Set NINETWOS_API_KEY.');
  process.exit(1);
}

const response = await fetch(`${baseUrl}/chat/completions`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'Idempotency-Key': idempotencyKey,
  },
  body: JSON.stringify({
    model,
    messages: [{ role: 'user', content: 'Write a haiku about retries' }],
    max_completion_tokens: maxCompletionTokens,
    stream: true,
    stream_options: { include_usage: true },
  }),
});

const requestId = response.headers.get('x-request-id');
const contentType = response.headers.get('content-type') ?? '';

if (!response.ok) {
  const body = await response.json().catch(() => null);
  console.error('Request failed', response.status, body ?? '');
  process.exit(1);
}

// A completed replay is JSON even when the original request streamed.
if (contentType.includes('application/json')) {
  const replay = await response.json();
  console.log(replay.choices?.[0]?.message?.content ?? '');
  process.exit(0);
}

if (!response.body) {
  console.error('Missing response body');
  process.exit(1);
}

const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
let buffer = '';
let sawTerminalMarker = false;

while (true) {
  const { value, done } = await reader.read();
  if (done) break;
  buffer += value;

  const frames = buffer.split('\n\n');
  buffer = frames.pop() ?? '';

  for (const frame of frames) {
    const dataLine = frame
      .split('\n')
      .find((line) => line.startsWith('data:'));
    if (!dataLine) continue;

    const data = dataLine.slice(5).trim();
    if (data === '[DONE]') {
      sawTerminalMarker = true;
      break;
    }

    const event = JSON.parse(data);
    if (event.usage) {
      console.error('\nusage', event.usage);
      continue;
    }

    const choice = event.choices?.[0];
    if (choice?.finish_reason) sawTerminalMarker = true;

    // reasoning_content is an unstable backend passthrough; only content is
    // accumulated/rendered here.
    process.stdout.write(choice?.delta?.content ?? '');
  }
}

process.stdout.write('\n');

if (!sawTerminalMarker) {
  console.error(
    'Stream ended without finish_reason or [DONE]. Recover with the same ' +
      'Idempotency-Key and payload, or poll GET /v1/requests/{id}.',
    { idempotencyKey, requestId },
  );
  process.exit(2);
}
