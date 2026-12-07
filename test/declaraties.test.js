import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registreerDeclaratie, haalDeclaratie, DeclaratieFout, _resetVoorTests } from '../src/declaraties/declaratie.js';

const declaratie = {
  personeelsnummer: 'P-123456',
  iban: 'NL91ABNA0417164300',
  omschrijving: 'Lunch met klant na de workshop in Apeldoorn.',
  bedrag: 27.5,
  bon: true,
};

beforeEach(() => _resetVoorTests());

test('declaratie met bon wordt ingediend', () => {
  const { declaratieId, status } = registreerDeclaratie(declaratie);
  assert.equal(declaratieId, 'DC-1001');
  assert.equal(status, 'ingediend');
});

test('declaratie zonder bon boven 50 euro wacht op de bon', () => {
  const { status } = registreerDeclaratie({ ...declaratie, bedrag: 75, bon: false });
  assert.equal(status, 'bon-nodig');
});

test('ingediende declaratie is op te halen', () => {
  const { declaratieId } = registreerDeclaratie(declaratie);
  assert.equal(haalDeclaratie(declaratieId).personeelsnummer, 'P-123456');
});

test('ongeldig personeelsnummer wordt geweigerd', () => {
  assert.throws(() => registreerDeclaratie({ ...declaratie, personeelsnummer: '123' }), DeclaratieFout);
});

test('te korte omschrijving wordt geweigerd', () => {
  assert.throws(() => registreerDeclaratie({ ...declaratie, omschrijving: 'lunch' }), DeclaratieFout);
});
