import { appendFileSync } from 'node:fs';

const parseList = (text) => [...new Set(text.split(',').map((item) => item.trim()).filter(Boolean))];

const allowed = parseList(process.env.INPUT_ALLOWED ?? '');
const selected = parseList(process.env.INPUT_VALUE ?? '');
const unknown = selected.filter((item) => !allowed.includes(item));

if (!allowed.length) {
  fail('The "allowed" input is empty.');
} else if (unknown.length) {
  fail(`Not an allowed option: ${unknown.join(', ')}. Allowed: ${allowed.join(', ')}.`);
} else {
  const outputs = { json: JSON.stringify(selected), count: selected.length, any: selected.length > 0 };
  const lines = Object.entries(outputs).map(([name, value]) => `${name}=${value}\n`);
  appendFileSync(process.env.GITHUB_OUTPUT, lines.join(''));
  console.log(selected.length ? `Selected: ${selected.join(', ')}` : 'Nothing selected.');
}

function fail(message) {
  // Workflow commands end at a newline, so user text must be escaped.
  const escaped = message.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  console.log(`::error::${escaped}`);
  process.exitCode = 1;
}
