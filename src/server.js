import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { berekenVergoeding, VergoedingFout } from './vergoeding/bereken.js';
import { registreerDeclaratie, DeclaratieFout } from './declaraties/declaratie.js';

const PORT = Number(process.env.PORT ?? 3000);

export function maakServer() {
  return createServer(async (req, res) => {
    try {
      if (req.method === 'GET' && req.url === '/health') {
        return stuur(res, 200, { status: 'ok' });
      }
      if (req.method === 'POST' && req.url === '/vergoeding') {
        return stuur(res, 200, berekenVergoeding(await leesJson(req)));
      }
      if (req.method === 'POST' && req.url === '/declaraties') {
        return stuur(res, 201, registreerDeclaratie(await leesJson(req)));
      }
      return stuur(res, 404, { fout: 'Niet gevonden' });
    } catch (err) {
      if (err instanceof VergoedingFout || err instanceof DeclaratieFout || err instanceof SyntaxError) {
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
  maakServer().listen(PORT, () => console.log(`Declaratiedesk luistert op http://localhost:${PORT}`));
}
