---
titel: "INC-2291: declaratie van €1.234,50 uitbetaald als €1,23"
labels: incident
---

**Incident INC-2291** (prioriteit 2, gemeld door Salarisadministratie)

Sinds de nieuwe declaratie-app krijgen sommige medewerkers een veel te laag bedrag uitbetaald. Het gaat om ongeveer 2% van de declaraties, en steeds om bedragen van duizend euro of meer. Een voorbeeld uit de logging van de frontend:

```json
{ "categorie": "opleiding", "bedrag": "1.234,50" }
```

De app rekende hier een uit te keren bedrag van €1,23.

## Gevraagd
Laat een agent het incident **onderzoeken, niet oplossen**:

1. Reproduceer het probleem met een test of een script.
2. Zoek de oorzaak in de code.
3. Schrijf een onderzoeksrapport in `docs/incidenten/INC-2291.md`: symptoom, reproductie, oorzaak, impact, voorgestelde oplossing en risico's.
4. Lever het rapport aan als pull request. De developer die het incident oppakt, gebruikt het rapport om de fix te maken.

## Autonomie
- Alleen lezen en zoeken in de code; schrijven alleen in `docs/incidenten/`.

## Menselijke controle
- Het rapport wordt in de PR beoordeeld voordat het naar het incidentenbord gaat.
