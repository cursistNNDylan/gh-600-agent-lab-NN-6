# Instructies voor Copilot: Veilig Verzekerd declaratiedesk

## Project
- Node.js 22, ES modules, **geen dependencies**. Voeg geen npm-pakketten toe.
- Tests met `node:test` en `node:assert/strict` in `test/`.
- Controleer je werk altijd met `npm run check` (lint + tests) voordat je een pull request voorstelt.

## Werkwijze
- Begin bij een bug met een **falende test** die de bug reproduceert. Pas daarna de code aan.
- Houd wijzigingen klein en binnen de scope van het issue. Raak geen bestanden aan die het issue niet noemt.
- Schrijf een plan in `docs/plannen/<issuenummer>-plan.md` als de taak meer dan één bestand in `src/` raakt.
- Beschrijf in elke pull request: wat er veranderd is, waarom, hoe je het getest hebt (met de uitvoer van `npm run check`) en welke risico's er zijn.

## Code
- Domeintermen in het Nederlands (`declaratie`, `vergoeding`, `categorie`), zoals de bestaande code.
- Tarieven, percentages en grenzen staan als constante in `src/vergoeding/tarieven.js`, nooit los in de rekencode.
- Fouten van de gebruiker gooi je als `VergoedingFout` of `DeclaratieFout`; de server maakt daar een 4xx van.

## Grenzen
- Wijzig nooit `.github/workflows/`, `.github/hooks/`, `.github/agents/` of `package.json`, tenzij het issue daar expliciet om vraagt.
- Push nooit rechtstreeks naar `main`. Werk altijd via een branch en een pull request.
- Log of print nooit persoonsgegevens zoals een IBAN, en zet geen geheimen in code, logs of comments.
