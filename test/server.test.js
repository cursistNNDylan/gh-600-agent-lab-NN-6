import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { maakServer } from '../src/server.js';
import { BON_VERPLICHT_BOVEN, CATEGORIEEN, KM_TARIEF, MAX_KM_PER_DECLARATIE, MAXIMUM_PER_CATEGORIE } from '../src/vergoeding/tarieven.js';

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

for (const [pad, contentType] of [
  ['/', 'text/html; charset=utf-8'],
  ['/styles.css', 'text/css; charset=utf-8'],
  ['/app.js', 'text/javascript; charset=utf-8'],
]) {
  test(`GET ${pad} levert een lokaal frontendbestand`, async () => {
    const res = await fetch(`${basis}${pad}`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), contentType);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.match(res.headers.get('content-security-policy'), /connect-src 'self'/);
    assert.ok((await res.text()).length > 0);
  });
}

test('GET /vergoeding/regels gebruikt de centrale tarieven en maxima', async () => {
  const res = await fetch(`${basis}/vergoeding/regels`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), {
    categorieen: CATEGORIEEN,
    kmTarief: KM_TARIEF,
    maxKmPerDeclaratie: MAX_KM_PER_DECLARATIE,
    maximumPerCategorie: MAXIMUM_PER_CATEGORIE,
  });
});

test('frontend maakt geen andere bestanden of schrijfmethodes bereikbaar', async () => {
  for (const pad of ['/src/server.js', '/package.json', '/.mcp.json', '/%2e%2e/.mcp.json', '/public/index.html']) {
    const res = await fetch(`${basis}${pad}`);
    assert.equal(res.status, 404, pad);
  }
  const res = await fetch(`${basis}/app.js`, { method: 'POST' });
  assert.equal(res.status, 404);
});

test('ongeldige JSON geeft 400 zonder de invoer te herhalen', async () => {
  const res = await fetch(`${basis}/declaraties`, { method: 'POST', body: '{"omschrijving":GEHEIM}' });
  assert.equal(res.status, 400);
  const { fout } = await res.json();
  assert.equal(fout.includes('GEHEIM'), false, 'de foutmelding herhaalt de invoer');
});

test('GET /declaraties/regels geeft de bongrens uit de tarieven', async () => {
  const res = await fetch(`${basis}/declaraties/regels`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { bonVerplichtBoven: BON_VERPLICHT_BOVEN });
});
