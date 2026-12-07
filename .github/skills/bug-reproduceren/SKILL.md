---
name: bug-reproduceren
description: Reproduceert een bug in de declaratiedesk met een falende node:test-test voordat er iets wordt gerepareerd. Gebruik dit bij elk issue met het label bug of incident, en altijd als een melding vaag is.
---

# Bug reproduceren met een falende test

1. Haal uit de melding de **concrete invoer** (bijvoorbeeld een declaratie) en het **verwachte resultaat**. Staat het verwachte resultaat er niet in, leid het af uit `src/vergoeding/tarieven.js` of de acceptatiecriteria en schrijf je aanname op.
2. Zoek het bestaande testbestand voor die module in `test/`. Maak geen nieuw testbestand als er al een is.
3. Schrijf één test per voorbeeld, met de grenswaarden erbij. Voorbeeld:

   ```js
   test('BUG-101: 10 kilometer geeft 10 vergoede kilometers', () => {
     assert.equal(vergoedeKilometers(10), 10);
   });
   ```

4. Draai `npm test` en bevestig dat de nieuwe test **faalt om de juiste reden** (de verkeerde uitkomst, niet een typfout of importfout).
5. Noteer de uitvoer van de falende test. Die hoort in de PR-beschrijving of het incidentrapport, onder **Reproductie**.
6. Pas pas daarna de code aan, als je taak dat toestaat.
