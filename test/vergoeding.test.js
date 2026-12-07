import { test } from 'node:test';
import assert from 'node:assert/strict';
import { berekenVergoeding, vergoedeKilometers, parseBedrag, VergoedingFout } from '../src/vergoeding/bereken.js';

test('maaltijd onder het maximum wordt volledig vergoed', () => {
  const { uitTeKeren } = berekenVergoeding({ categorie: 'maaltijd', bedrag: 18.5 });
  assert.equal(uitTeKeren, 18.5);
});

test('nul kilometer geeft geen vergoeding', () => {
  assert.equal(vergoedeKilometers(0), 0);
});

test('maximaal 150 kilometer per declaratie', () => {
  assert.equal(vergoedeKilometers(200), 150);
});

test('bedrag met een komma wordt goed gelezen', () => {
  assert.equal(parseBedrag('12,50'), 12.5);
});

test('euroteken en spaties worden genegeerd', () => {
  assert.equal(parseBedrag(' € 7,95'), 7.95);
});

test('maaltijd boven het maximum wordt afgetopt, ov niet', () => {
  const maaltijd = berekenVergoeding({ categorie: 'maaltijd', bedrag: 45 });
  assert.equal(maaltijd.uitTeKeren, 30);
  assert.equal(maaltijd.opbouw.afgetopt, true);
  assert.equal(berekenVergoeding({ categorie: 'ov', bedrag: 45 }).uitTeKeren, 45);
});

for (const { naam, declaratie, uitTeKeren, opbouw } of [
  {
    naam: 'ov op de grens',
    declaratie: { categorie: 'ov', bedrag: '250,00' },
    uitTeKeren: 250,
    opbouw: { categorie: 'ov', ingediend: 250, maximum: null, afgetopt: false, goedkeuring: 'teamleider' },
  },
  {
    naam: 'ov boven de grens',
    declaratie: { categorie: 'ov', bedrag: '250,01' },
    uitTeKeren: 250.01,
    opbouw: { categorie: 'ov', ingediend: 250.01, maximum: null, afgetopt: false, goedkeuring: 'manager' },
  },
  {
    naam: 'hotel boven het maximum',
    declaratie: { categorie: 'hotel', bedrag: 300 },
    uitTeKeren: 250,
    opbouw: { categorie: 'hotel', ingediend: 300, maximum: 250, afgetopt: true, goedkeuring: 'teamleider' },
  },
  {
    naam: 'opleiding boven de grens',
    declaratie: { categorie: 'opleiding', bedrag: 300 },
    uitTeKeren: 300,
    opbouw: { categorie: 'opleiding', ingediend: 300, maximum: 2500, afgetopt: false, goedkeuring: 'manager' },
  },
  {
    naam: 'afronding naar de grens',
    declaratie: { categorie: 'ov', bedrag: 250.004 },
    uitTeKeren: 250,
    opbouw: { categorie: 'ov', ingediend: 250.004, maximum: null, afgetopt: true, goedkeuring: 'teamleider' },
  },
  {
    naam: 'afronding boven de grens',
    declaratie: { categorie: 'ov', bedrag: 250.006 },
    uitTeKeren: 250.01,
    opbouw: { categorie: 'ov', ingediend: 250.006, maximum: null, afgetopt: false, goedkeuring: 'manager' },
  },
  ...[1, 151, 200].map((kilometers) => ({
    naam: `${kilometers} kilometer`,
    declaratie: { categorie: 'kilometers', kilometers },
    uitTeKeren: kilometers === 1 ? 0 : 34.5,
    opbouw: {
      categorie: 'kilometers',
      kilometers,
      vergoedeKilometers: kilometers === 1 ? 0 : 150,
      tarief: 0.23,
      goedkeuring: 'teamleider',
    },
  })),
]) {
  test(`goedkeuring voor ${naam}`, () => {
    const resultaat = berekenVergoeding(declaratie);
    assert.equal(resultaat.uitTeKeren, uitTeKeren);
    assert.deepEqual(resultaat.opbouw, opbouw);
  });
}

test('onbekende categorie wordt geweigerd', () => {
  assert.throws(() => berekenVergoeding({ categorie: 'cadeau', bedrag: 20 }), VergoedingFout);
});

test('bedrag van nul wordt geweigerd', () => {
  assert.throws(() => berekenVergoeding({ categorie: 'hotel', bedrag: '0,00' }), VergoedingFout);
});
