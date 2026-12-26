import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../action/index.mjs', import.meta.url));

function run(value, allowed) {
  const output = join(mkdtempSync(join(tmpdir(), 'multi-dispatch-')), 'output');
  writeFileSync(output, '');
  const env = { ...process.env, INPUT_VALUE: value, INPUT_ALLOWED: allowed, GITHUB_OUTPUT: output };
  const { status, stdout } = spawnSync(process.execPath, [script], { env, encoding: 'utf8' });
  return { status, stdout, output: readFileSync(output, 'utf8') };
}

test('outputs the selection', () => {
  const result = run(' web, api,,web ', 'web, api, server');
  assert.equal(result.status, 0);
  assert.equal(result.output, 'json=["web","api"]\ncount=2\nany=true\n');
});

test('accepts an empty selection', () => {
  assert.equal(run('', 'web').output, 'json=[]\ncount=0\nany=false\n');
});

test('rejects options that are not allowed', () => {
  const result = run('web,x\n::warning::injected', 'web');
  assert.equal(result.status, 1);
  assert.equal(result.output, '');
  assert.match(result.stdout, /^::error::Not an allowed option: x%0A::warning::injected\. Allowed: web\.\n$/);
});

test('rejects an empty list of allowed options', () => {
  assert.equal(run('', ' , ').status, 1);
});
