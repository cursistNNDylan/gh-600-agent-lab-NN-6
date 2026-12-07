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

for (const { declaratie, uitTeKeren, opbouw } of [
  {
    declaratie: { categorie: 'hotel', bedrag: 300 },
    uitTeKeren: 250,
    opbouw: { categorie: 'hotel', ingediend: 300, maximum: 250, afgetopt: true, goedkeuring: 'teamleider' },
  },
  {
    declaratie: { categorie: 'kilometers', kilometers: 200 },
    uitTeKeren: 34.5,
    opbouw: { categorie: 'kilometers', kilometers: 200, vergoedeKilometers: 150, tarief: 0.23, goedkeuring: 'teamleider' },
  },
]) {
  test(`POST /vergoeding geeft goedkeuring voor ${declaratie.categorie}`, async () => {
    const res = await fetch(`${basis}/vergoeding`, { method: 'POST', body: JSON.stringify(declaratie) });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { uitTeKeren, opbouw });
  });
}

test('onbekende route geeft 404', async () => {
  const res = await fetch(`${basis}/bestaat-niet`);
  assert.equal(res.status, 404);
});
