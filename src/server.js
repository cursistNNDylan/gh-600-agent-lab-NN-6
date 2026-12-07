import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { berekenVergoeding, VergoedingFout } from './vergoeding/bereken.js';
import { BON_VERPLICHT_BOVEN, CATEGORIEEN, KM_TARIEF, MAX_KM_PER_DECLARATIE, MAXIMUM_PER_CATEGORIE } from './vergoeding/tarieven.js';
import { registreerDeclaratie, DeclaratieFout } from './declaraties/declaratie.js';

const PORT = Number(process.env.PORT ?? 3000);
const frontendBestanden = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
]);

export function maakServer() {
  return createServer(async (req, res) => {
    try {
      if (req.method === 'GET' && frontendBestanden.has(req.url)) {
        const [bestand, contentType] = frontendBestanden.get(req.url);
        const inhoud = await readFile(new URL(`../public/${bestand}`, import.meta.url));
        res.writeHead(200, {
          'content-type': contentType,
          'cache-control': 'no-store',
          'x-content-type-options': 'nosniff',
          'referrer-policy': 'no-referrer',
          'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        });
        return res.end(inhoud);
      }
      if (req.method === 'GET' && req.url === '/health') {
        return stuur(res, 200, { status: 'ok' });
      }
      if (req.method === 'GET' && req.url === '/vergoeding/regels') {
        return stuur(res, 200, {
          categorieen: CATEGORIEEN,
          kmTarief: KM_TARIEF,
          maxKmPerDeclaratie: MAX_KM_PER_DECLARATIE,
          maximumPerCategorie: MAXIMUM_PER_CATEGORIE,
        });
      }
      if (req.method === 'GET' && req.url === '/declaraties/regels') {
        return stuur(res, 200, { bonVerplichtBoven: BON_VERPLICHT_BOVEN });
      }
      if (req.method === 'POST' && req.url === '/vergoeding') {
        return stuur(res, 200, berekenVergoeding(await leesJson(req)));
      }
      if (req.method === 'POST' && req.url === '/declaraties') {
        return stuur(res, 201, registreerDeclaratie(await leesJson(req)));
      }
      return stuur(res, 404, { fout: 'Niet gevonden' });
    } catch (err) {
      if (err instanceof SyntaxError) {
        return stuur(res, 400, { fout: 'De invoer is geen geldige JSON.' });
      }
      if (err instanceof VergoedingFout || err instanceof DeclaratieFout) {
        return stuur(res, 400, { fout: err.message });
      }
      console.error(err);
      return stuur(res, 500, { fout: 'Interne fout' });
    }
  });
}

function stuur(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function leesJson(req) {
  let data = '';
  for await (const chunk of req) data += chunk;
  return JSON.parse(data || '{}');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  maakServer().listen(PORT, '127.0.0.1', () => console.log(`Declaratiedesk luistert op http://127.0.0.1:${PORT}`));
}
