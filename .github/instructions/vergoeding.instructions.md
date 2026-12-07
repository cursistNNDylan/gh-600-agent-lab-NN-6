---
applyTo: "src/vergoeding/**,test/vergoeding.test.js"
---

# Vergoedingsberekening

- Volgorde: eerst het bedrag inlezen (`parseBedrag`), dan het maximum per categorie toepassen, daarna pas regels die op het uit te keren bedrag gelden (zoals het goedkeuringsniveau).
- Afronden gebeurt één keer, aan het eind, op hele centen (`rondAf`).
- Elke nieuwe regel krijgt tests op de grenswaarden (bijvoorbeeld € 250,00 en € 250,01, of 149, 150 en 151 kilometer).
- `opbouw` in het resultaat laat elke stap zien, zodat de salarisadministratie het bedrag kan uitleggen. Voeg nieuwe stappen daar ook aan toe.
