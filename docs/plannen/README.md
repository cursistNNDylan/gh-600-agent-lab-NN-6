# Plannen

De agent `planner` legt hier per issue een plan vast: `<issuenummer>-plan.md`.

Waarom in een bestand en niet alleen in de chat?

- **Goedkeuren**: een mens beoordeelt het plan in een pull request, met comments per regel.
- **Overdracht**: de agent `implementer` (of een collega) leest het plan in een nieuwe sessie. Er gaat geen context verloren.
- **Verantwoording**: achteraf is te zien welk plan er was goedgekeurd en of de uitvoering ervan afweek.

Werkwijze met poort (hoge controle):

1. Issue toewijzen aan Copilot met agent **planner** → PR met alleen het plan.
2. Review en merge van de plan-PR = het plan is goedgekeurd.
3. Hetzelfde issue opnieuw toewijzen met agent **implementer** → PR met code en tests.
