# Plan voor #12: declaratie indienen in de lokale Declaratiedesk

Verwerkt ook: #3 (alleen acceptatiecriterium 1, logging), #9 (zichtbaarheid van de IBAN), #10 (foutmeldingen) en #11 (bonregel tonen).

## Doel

Breid de lokale frontend uit van alleen een vergoeding berekenen naar ook een declaratie indienen. De route wordt: kosten invullen, het bedrag controleren, de declaratie indienen en de bevestiging zien. Daarna staat de declaratie in een lijst die alleen in deze browsersessie bestaat. Dicht vóór het indienen het IBAN-lek in de backend. Een IBAN komt niet meer in een log, foutmelding of API-respons, en ook niet in de browser buiten het invoerveld.

## Analyse

- **Gekozen route (#12):** primaire gebruiker is de medewerker en de belangrijkste taak is een declaratie indienen. Het eindpunt is een *geregistreerde declaratie* met declaratienummer en status. De proceseigenaar (de gebruiker) heeft gekozen voor: indienen plus een lijst "Ingediend in deze sessie", lokaal, zonder goedkeuren.
- **Bestaande API:** `POST /declaraties` (`src/server.js:44-45`) roept `registreerDeclaratie` aan en geeft `{ declaratieId, status }` terug. Er komt dus geen IBAN in de respons. De declaratie verwacht `personeelsnummer`, `iban`, `omschrijving`, `bedrag` (het uit te keren bedrag) en `bon` (`src/declaraties/declaratie.js:15-26`).
- **Lek 1, log (#3, criterium 1):** `src/declaraties/declaratie.js:29` logt de hele declaratie met `JSON.stringify(declaratie)`, inclusief IBAN.
- **Lek 2, foutmelding:** `src/declaraties/declaratie.js:60` noemt een voorbeeld-IBAN in de `DeclaratieFout`. Die tekst gaat via `src/server.js:49-50` naar de client.
- **Lek 3, API-respons:** `src/server.js:49-50` geeft bij een `SyntaxError` `err.message` terug. `JSON.parse` neemt daarin een stuk van de invoer op. Met een lokaal script is aangetoond dat een ongeldige body met een markeertekst die tekst terugkrijgt in de melding. Een IBAN in kapotte JSON komt zo terug in de API-respons. Dat verbiedt `.github/instructions/declaraties.instructions.md`.
- **Bonregel (#11):** `BON_VERPLICHT_BOVEN` staat in `src/vergoeding/tarieven.js:19` en wordt gebruikt in `src/declaraties/declaratie.js:32`. De frontend kent de grens niet en mag hem niet zelf vastleggen. Hij krijgt daarom een eigen alleen-lezen route.
- **Bedrag:** de frontend berekent eerst via `POST /vergoeding` het uit te keren bedrag en stuurt dat als `bedrag` mee. De server rekent het niet opnieuw na. Dat is het bestaande contract en blijft zo (zie Risico's).
- **Frontend:** `public/app.js` werkt nu met één formulier met vaste id's. De kostenvelden, de kassabon en de API-aanroep worden herbruikbaar gemaakt, zodat het declaratieformulier dezelfde validatie en weergave gebruikt.

## Stappen

Voer deze stappen pas uit na menselijke goedkeuring van dit plan. Alles blijft lokaal op `feat/lokale-declaratie-frontend`: geen commit, push of PR.

1. **Falende tests eerst.** Breid `test/declaraties.test.js` en `test/server.test.js` uit met de tests hieronder. Draai ze met gefilterde uitvoer en laat zien dat ze om de juiste reden falen. Bestaande tests blijven ongewijzigd.
2. **`src/declaraties/declaratie.js`:** vervang de log door één regel `Declaratie geregistreerd` met alleen `personeelsnummer`, `declaratieId` en `status`, gelogd nadat id en status bekend zijn. Vervang de IBAN-melding door een formaatbeschrijving zonder voorbeeldnummer: "IBAN heeft niet het juiste formaat: NL, 2 cijfers, 4 letters en 10 cijfers, zonder spaties."
3. **`src/server.js`:**
   - Geef bij `SyntaxError` een vaste melding: "De invoer is geen geldige JSON."
   - Voeg `GET /declaraties/regels` toe, met `{ bonVerplichtBoven }` uit `tarieven.js`.
   - De whitelist van frontendbestanden blijft gelijk.
4. **`public/index.html`:**
   - Tabs: Vergoeding berekenen, Declaratie indienen, Ingediend (aantal) en Vergoedingsregels.
   - Het nieuwe paneel heeft drie groepen: *De kosten*, *Over de declaratie* (personeelsnummer, omschrijving, bon) en *Uitbetaling* (IBAN). Rechts staat een kassabon "Jouw declaratie", onderaan een eigen actiebalk.
   - In de kassabon van de berekening komt na een geslaagde berekening de knop "Declareer dit bedrag".
   - In de regelstab komt de bonregel erbij.
5. **`public/app.js`:**
   - De kostenvelden, de kassabon en `POST /vergoeding` worden generiek, zodat beide formulieren ze gebruiken. Het gedrag van de bestaande berekening verandert niet.
   - De declaratie gaat in twee stappen. "Controleer declaratie" valideert alle velden en toont het bedrag. Daarna verstuurt "Declaratie indienen" alles.
   - Als de kosten wijzigen, moet je opnieuw controleren. Een wijziging in de persoonlijke velden vraagt dat niet.
   - Na een succesvolle registratie wordt het formulier geleegd, ook de IBAN. De bevestiging toont het nummer en de status, en de declaratie komt in de sessielijst. In die lijst staan alleen het nummer, de kostensoort, de omschrijving, het bedrag, de status en de tijd.
   - Niets gaat naar `localStorage`, `sessionStorage`, cookies of de console.
6. **`public/styles.css`:** een tekstveld en een selectievakje in de bestaande portaalstijl, een tabbalk die op mobiel twee bij twee staat, en een tabel en lege staat voor de ingediende declaraties.
7. **`README.md`:** de sectie "Lokale frontend" bijwerken met de route, de privacyregels en wat buiten scope blijft.
8. **Controleren:**
   - `npm run check` met gefilterde uitvoer, `node --check public/app.js` en `git diff --check`.
   - Lokale preview herstarten.
   - Browsercontrole op 1440, 768, 390 en 320 px: indienen met en zonder bon, foutpaden en toetsenbordbediening. Het IBAN mag na het indienen niet meer in de DOM, de opslag of de serverlog staan.

## Tests

`test/declaraties.test.js`:

| Test | Faalt nu omdat |
|---|---|
| Registratie logt alleen `personeelsnummer`, `declaratieId` en `status` (`console.log` wordt stil gemockt) | de log bevat de hele declaratie, inclusief IBAN |
| De foutmelding bij een ongeldig IBAN bevat geen rekeningnummer, maar noemt wel "IBAN" | de melding bevat een voorbeeld-IBAN |

`test/server.test.js`:

| Test | Faalt nu omdat |
|---|---|
| Ongeldige JSON op `POST /declaraties` geeft 400 en herhaalt de invoer niet (markeertekst, geen IBAN) | de melding van `JSON.parse` bevat de invoer |
| `GET /declaraties/regels` geeft `{ bonVerplichtBoven: BON_VERPLICHT_BOVEN }` | de route bestaat niet (404) |

Privacy bij testen: de eerste IBAN-test controleert eerst met een eigen melding dat het IBAN ontbreekt. Een falende assert toont daardoor geen rekeninggegevens. De uitvoer van `npm run check` wordt alleen gefilterd getoond: Lint-regel, samenvatting en namen van falende tests.

## Buiten scope

- Dubbele declaraties weigeren met HTTP 409 (#3, criteria 2–4). De frontend voorkomt alleen dubbel klikken tijdens een verzoek. #3 blijft daarom open.
- Goedkeuren door teamleider of manager (#2, PR #8), rollen en inloggen (#13), en declaraties ophalen via de API. De lijst bestaat alleen in het geheugen van de pagina.
- Bonnen uploaden, betalen of een bewaartermijn instellen.
- Kilometerbug (#1, #5, PR #6), bedragparser (#4), tarieven, workflows en `package.json`.
- De gegevensmatrix (#9) en de beleidstabel (#11) zelf. Dit plan past alleen de afspraken toe die al vastliggen.

## Risico's en open vragen

- **#12 vraagt eerst om een keuze, niet om bouwen.** De gebruiker treedt hier op als proceseigenaar en kiest de route via dit plan. Leg die keuze later ook vast in #12.
- **Het bedrag komt van de client.** De server rekent het niet na, en bij een directe API-aanroep is elk positief bedrag mogelijk. Een vervolgissue kan de server de vergoeding laten berekenen uit categorie en invoer.
- **Dubbele declaraties.** Bij een time-out weet de gebruiker niet of de declaratie binnen is. De melding zegt dat eerlijk en raadt aan eerst te controleren. Echte bescherming komt pas met #3.
- **Dubbele validatie.** De frontend controleert het formaat van het personeelsnummer, de IBAN en de omschrijving om direct te kunnen melden wat er mis is. De server blijft leidend; bij een afwijking toont de frontend de servermelding.
- **Kilometerbug.** Bij 1 km is de vergoeding nu € 0,00 en weigert de server de declaratie. De frontend meldt vooraf dat er niets te declareren valt.
- **Logregel.** #3 noemt alleen `personeelsnummer` en `declaratieId`; de repo-instructie staat ook `status` toe. Volgens jouw keuze loggen we alle drie.
- De IBAN blijft, zoals nu, in het servergeheugen staan voor de uitbetaling. Hij wordt niet teruggegeven.
