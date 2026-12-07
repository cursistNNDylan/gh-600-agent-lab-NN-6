// Eenvoudige lintcontrole zonder dependencies.
// Faalt bij: 'debugger' of een TODO zonder issuenummer in src/
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const fouten = [];

function loop(map) {
  for (const naam of readdirSync(map)) {
    const pad = join(map, naam);
    if (statSync(pad).isDirectory()) loop(pad);
    else if (pad.endsWith('.js')) controleer(pad);
  }
}

function controleer(pad) {
  readFileSync(pad, 'utf8').split('\n').forEach((regel, i) => {
    const plek = `${pad}:${i + 1}`;
    if (/\bdebugger\b/.test(regel)) fouten.push(`${plek} bevat 'debugger'`);
    if (/TODO(?!\s*\(#\d+\))/.test(regel)) fouten.push(`${plek} TODO zonder issuenummer, gebruik TODO(#12)`);
  });
}

loop('src');

if (fouten.length) {
  console.error(fouten.join('\n'));
  process.exit(1);
}
console.log('Lint: geen problemen gevonden.');
