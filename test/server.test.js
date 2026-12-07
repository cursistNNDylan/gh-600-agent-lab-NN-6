import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { maakServer } from '../src/server.js';

let server;
let basis;

before(async () => {
  server = maakServer();
  await new Promise((resolve) => server.listen(0, resolve));
  basis = `http://localhost:${server.address().port}`;
});

after(() => server.close());

test('GET /health geeft status ok', async () => {
  const res = await fetch(`${basis}/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok' });
});

test('POST /vergoeding met ongeldige invoer geeft 400', async () => {
  const res = await fetch(`${basis}/vergoeding`, { method: 'POST', body: '{"categorie":"maaltijd"}' });
  assert.equal(res.status, 400);
});

test('onbekende route geeft 404', async () => {
  const res = await fetch(`${basis}/bestaat-niet`);
  assert.equal(res.status, 404);
});
