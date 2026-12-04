#!/usr/bin/env node
// Stream a chat completion using only Node.js built-ins.
const baseUrl = process.env.NINETWOS_BASE_URL;
const apiKey = process.env.NINETWOS_API_KEY;
const model = process.env.NINETWOS_MODEL ?? 'your-model-id';

if (!baseUrl || !apiKey) {
  console.error('Set NINETWOS_BASE_URL and NINETWOS_API_KEY.');
  process.exit(1);
}

const response = await fetch(`${baseUrl}/chat/completions`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'Idempotency-Key': `stream-${Date.now()}`,
  },
  body: JSON.stringify({
    model,
    messages: [{ role: 'user', content: 'Write a haiku about retries' }],
    stream: true,
  }),
});

if (!response.ok || !response.body) {
  const body = await response.text().catch(() => '');
  console.error(`Request failed: ${response.status} ${body}`);
  process.exit(1);
}

const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
let buffer = '';

while (true) {
  const { value, done } = await reader.read();
  if (done) break;
  buffer += value;

  const events = buffer.split('\n\n');
  buffer = events.pop() ?? '';

  for (const event of events) {
    const dataLine = event
      .split('\n')
      .find((line) => line.startsWith('data:'));
    if (!dataLine) continue;

    const data = dataLine.slice(5).trim();
    if (data === '[DONE]') {
      process.stdout.write('\n');
      process.exit(0);
    }

    const chunk = JSON.parse(data);
    process.stdout.write(chunk.choices?.[0]?.delta?.content ?? '');
  }
}
