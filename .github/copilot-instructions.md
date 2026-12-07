# Copilot-instructies: declaratiedesk van Veilig Verzekerd

## Project
- Node.js 22 met ES modules en **geen dependencies**. Voeg geen npm-pakketten toe; gebruik alleen ingebouwde modules zoals `node:http`, `node:test` en `node:assert/strict`.
- `src/vergoeding/` berekent het uit te keren bedrag. Tarieven en grenzen staan alleen in `src/vergoeding/tarieven.js`, nooit los in de rekencode.
- `src/declaraties/` registreert declaraties; `src/server.js` is de HTTP-API.
- Tests staan in `test/<module>.test.js`. Breid het bestaande testbestand uit in plaats van een nieuw bestand te maken.
- Gebruik Nederlandse domeintermen, zoals de bestaande code (`declaratie`, `vergoeding`, `categorie`).
- Invoerfouten gooi je als `VergoedingFout` of `DeclaratieFout`; de server maakt daar een 4xx-respons van.

## Testen
- Controleer elke wijziging met `npm run check` (lint en alle tests). Je werk is pas klaar als die groen is.
- Een bug begint altijd met een falende test die de bug reproduceert. Laat zien dat die test faalt om de juiste reden en pas pas daarna de code aan.
- Pas bestaande tests niet aan om een wijziging groen te krijgen.

## Plannen
- Plannen komen in `docs/plannen/<issuenummer>-plan.md`, met de kopjes Doel, Analyse, Stappen, Tests, Buiten scope en Risico's en open vragen.
- Maak eerst een plan als de taak meer dan één bestand in `src/` raakt of als het issue erom vraagt. Voer het pas uit nadat een mens het heeft goedgekeurd.

## Pull request
Neem in de beschrijving op:
- **Samenvatting**: wat er veranderd is en waarom, met een verwijzing naar het issue.
- **Oorzaak** (bij een bug): bestand en regelnummer.
- **Reproductie**: de uitvoer van de falende test vóór de wijziging.
- **Tests**: de uitvoer van `npm run check` na de wijziging.
- **Buiten scope en risico's**: wat je bewust niet hebt gedaan en waar de reviewer op moet letten.

## Grenzen
- Wijzig `.github/workflows/`, `.github/hooks/`, `.github/agents/` en `package.json` alleen als de taak daar expliciet om vraagt.
- Push nooit naar `main`. Werk op een eigen branch en lever op via een pull request.
- Log, print of retourneer nooit een IBAN, ook niet gedeeltelijk. Zet geen geheimen in code, logs of comments.
- Blijf binnen de scope van het issue. Is iets onduidelijk, zet je vraag dan in de PR in plaats van te gokken.
