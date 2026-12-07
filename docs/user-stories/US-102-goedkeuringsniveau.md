---
titel: "US-102: goedkeuringsniveau op basis van het bedrag"
labels: user-story
---

**Als** controller
**wil ik** dat declaraties boven de €250 door een manager worden goedgekeurd in plaats van door de teamleider
**zodat** grote uitgaven door de juiste persoon worden gecontroleerd.

## Input
- `src/vergoeding/bereken.js` en `src/vergoeding/tarieven.js`
- De acceptatiecriteria hieronder

## Acceptatiecriteria
1. Is het uit te keren bedrag hoger dan €250, dan is het goedkeuringsniveau `manager`. Anders is het `teamleider`.
2. De drempel geldt voor het uit te keren bedrag ná het maximum per categorie, niet voor het ingediende bedrag.
3. De drempel staat als constante in `tarieven.js`, niet in de rekencode.
4. `opbouw` in het resultaat bevat `goedkeuring`.
5. Unit tests voor €250,00, €250,01 en een hotelnota van €300 (afgetopt tot €250, dus `teamleider`).

## Output
- Een pull request naar `main` met code, tests en een korte uitleg in de PR-beschrijving.

## Autonomie
- De agent mag code en tests in `src/vergoeding/` en `test/` wijzigen.
- De agent wijzigt geen workflows, geen `package.json` en voegt geen dependencies toe.

## Menselijke controle
- Een developer keurt eerst het plan goed en reviewt daarna de pull request.
