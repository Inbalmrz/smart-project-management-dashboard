'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { createServer } = require('../src/app/server');
const { readConfig } = require('../src/app/config');

async function withServer(run) {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.close();
  }
}

test('/health answers ok', () => withServer(async (base) => {
  const res = await fetch(`${base}/health`);
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(await res.json(), { status: 'ok' });
}));

test('home page is Hebrew and right-to-left', () => withServer(async (base) => {
  const res = await fetch(base);
  assert.strictEqual(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html; charset=utf-8/);
  assert.match(await res.text(), /<html lang="he" dir="rtl">/);
}));

test('unknown paths and repository files are not served', () => withServer(async (base) => {
  for (const url of ['/nope', '/.env', '/package.json', '/private/x', '/constructor']) {
    assert.strictEqual((await fetch(base + url)).status, 404, url);
  }
  assert.strictEqual((await fetch(`${base}/health`, { method: 'POST' })).status, 404);
}));

test('port comes from the environment and is validated', () => {
  assert.strictEqual(readConfig({}).port, 8000);
  assert.strictEqual(readConfig({ PORT: '' }).port, 8000);
  assert.strictEqual(readConfig({ PORT: '8123' }).port, 8123);
  assert.throws(() => readConfig({ PORT: 'abc' }));
});
