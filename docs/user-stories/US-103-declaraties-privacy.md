---
titel: "US-103: dubbele declaraties weigeren en geen IBAN in logs"
labels: user-story,security
---

**Als** security officer
**wil ik** dat er geen rekeningnummers (IBAN) in de applicatielogs komen en dat dezelfde declaratie niet twee keer wordt ingediend
**zodat** we voldoen aan de AVG en niets dubbel uitbetalen.

## Input
- `src/declaraties/declaratie.js`, `src/server.js`
- Bevinding uit een pentest: "Bij het indienen van een declaratie staat de volledige declaratie, inclusief IBAN, in de logs."

## Acceptatiecriteria
1. Er wordt nergens een IBAN gelogd. Log alleen personeelsnummer en declaratieId.
2. Een declaratie met hetzelfde personeelsnummer, dezelfde omschrijving en hetzelfde bedrag binnen 24 uur geeft een `DeclaratieFout` ("Deze declaratie is al ingediend").
3. De API geeft bij een dubbele declaratie status 409 in plaats van 400.
4. Tests voor beide gevallen.

## Output
- Een pull request met de wijziging, tests en een securityparagraaf in de PR-beschrijving.

## Autonomie
- Code en tests in `src/declaraties/`, `src/server.js` en `test/`.

## Menselijke controle
- Plan goedkeuren, daarna review door een developer én de security-auditor-agent.
