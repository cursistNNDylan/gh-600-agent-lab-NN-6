# Plan voor #2 / US-102

## Doel

Voeg aan iedere vergoedingsopbouw het goedkeuringsniveau toe op basis van het afgeronde uit te keren bedrag na aftopping.

## Analyse

- `docs/user-stories/US-102-goedkeuringsniveau.md:10-19` noemt `bereken.js` en `tarieven.js` en vereist `manager` uitsluitend boven €250, anders `teamleider`, met de drempel als constante en het resultaat in `opbouw.goedkeuring`.
- `src/vergoeding/bereken.js:19-29` heeft een afzonderlijke vroege return voor kilometers; deze rondt het product van vergoede kilometers en tarief af. `src/vergoeding/bereken.js:31-41` leest bij andere categorieën het bedrag in, past het maximum toe en rondt daarna af. Beide returns moeten de nieuwe eigenschap krijgen, zonder bestaande velden te verliezen.
- `src/vergoeding/bereken.js:44-46` trekt momenteel één kilometer af en begrenst daarna op 150; dit bestaande, afzonderlijke probleem is niet nodig voor US-102. `src/vergoeding/bereken.js:52-59` bevat de bestaande parser en afronding.
- `src/vergoeding/tarieven.js:4-19` centraliseert tarieven en maxima: hotel maximaal €250, ov onbeperkt, opleiding maximaal €2500 en kilometers maximaal 150 à €0,23. Met de huidige kilometertarieven is de hoogste vergoeding €34,50, zodat het kilometerpad de managergrens niet kan bereiken.
- `test/vergoeding.test.js:5-39` gebruikt `node:test` en `node:assert/strict` en test al aftopping, parsing, kilometerbegrenzing en foutinvoer. `src/server.js:14-15` geeft de berekening rechtstreeks terug; `test/server.test.js:22-25` test daar nu alleen ongeldige invoer.
- `.github/instructions/vergoeding.instructions.md:7-10` schrijft aftoppen vóór de nieuwe regel, één afronding op centen en grenswaardetests voor. `package.json:10-14` definieert `npm run check` als lint plus alle tests.

## Stappen

Voer deze stappen pas uit na menselijke goedkeuring van dit plan.

1. **`test/vergoeding.test.js`**: voeg eerst de onderstaande unitgevallen toe met asserts op zowel `uitTeKeren` als `opbouw.goedkeuring`, en op de relevante bestaande opbouwvelden. Draai `node --test test/vergoeding.test.js` en controleer dat de nieuwe tests vóór de implementatie falen omdat `goedkeuring` ontbreekt. Laat bestaande tests en verwachtingen intact.
2. **`test/server.test.js`**: voeg succesvolle `POST /vergoeding`-tests toe voor een kilometerdeclaratie en een afgetopte hoteldeclaratie; controleer status 200 en de relevante JSON-resultaten. Controleer ook hier vooraf dat de nieuwe asserts op het ontbrekende veld falen.
3. **`src/vergoeding/tarieven.js`**: exporteer een nieuwe constante `GOEDKEURING_MANAGER_BOVEN = 250` in euro's. Gebruik de bestaande conventie voor constanten en voeg geen package toe.
4. **`src/vergoeding/bereken.js`**: importeer de constante. Gebruik één interne beslisfunctie die het reeds afgeronde `uitTeKeren` vergelijkt met de constante: strikt `>` geeft `manager`, anders `teamleider`. Bereken in het kilometerpad eerst eenmaal `uitTeKeren` met de bestaande `rondAf`, en voeg de uitkomst van de beslisfunctie toe aan `opbouw`; doe hetzelfde na de bestaande aftopping en afronding in het andere pad. Behoud alle bestaande velden, validatie, berekeningen en exports.
5. **`test/vergoeding.test.js`, `test/server.test.js`**: draai de betrokken tests opnieuw en vervolgens `npm run check` met de privacymaatregel hieronder. Controleer dat lint en de volledige testsuite slagen; rapporteer alleen veilige testresultaten.

## Tests

Voeg in `test/vergoeding.test.js` minimaal toe:

| Invoer | Verwacht `uitTeKeren` | Verwacht `opbouw.goedkeuring` | Aanvullende controle |
|---|---:|---|---|
| ov, `"250,00"` | 250 | `teamleider` | `ingediend` 250, `maximum` null, `afgetopt` false |
| ov, `"250,01"` | 250,01 | `manager` | `ingediend` 250,01, `maximum` null, `afgetopt` false |
| hotel, 300 | 250 | `teamleider` | `ingediend` 300, `maximum` 250, `afgetopt` true |
| opleiding, 300 | 300 | `manager` | geen aftopping; een categorie mét maximum kan boven de grens uitkomen |
| ov, 250,004 | 250 | `teamleider` | beslissing volgt het afgeronde bedrag, niet de ruwe invoer |
| ov, 250,006 | 250,01 | `manager` | beslissing volgt het afgeronde bedrag |
| kilometers, 1 | 0 | `teamleider` | bestaande `kilometers`, `vergoedeKilometers` en `tarief` blijven aanwezig; vergoede kilometers zijn 0 |
| kilometers, 151 en 200 | beide 34,50 | beide `teamleider` | beide 150 vergoede kilometers; bestaande begrenzing en tarief blijven behouden |

Gebruik voor de decimale numerieke invoer JavaScript-punten, bijvoorbeeld `250.004`. Controleer in `test/server.test.js` voor hotel 300 de aftopping en `teamleider` en voor kilometers 200 de vergoeding 34,50 en `teamleider` in de JSON-respons. Behoud bestaande tests voor maaltijden, ov, parsing, validatie en kilometerbegrenzing ongewijzigd; de volledige suite is de regressiecontrole.

**Veilig uitvoeren van de volledige check:** `npm run check` is vereist. De bestaande registratietests roepen logging aan die de volledige declaratie kan bevatten (`src/declaraties/declaratie.js:26-29`). Bij risico op privacygevoelige uitvoer kan de uitvoer worden onderdrukt, bijvoorbeeld door deze naar `/dev/null` om te leiden. Controleer de exitstatus en rapporteer uitsluitend de exitstatus en veilige resultaten; log of toon geen rekeninggegevens. Gebruik Node.js 22 conform `package.json:7-8`.

## Buiten scope

- De bestaande kilometerafwijking, parser, afrondingsmethode, tarieven en maxima aanpassen.
- Goedkeuringsworkflow, opslag, declaratiestatus of serverlogica wijzigen; dit issue voegt alleen informatie aan de bestaande vergoedingsrespons toe.
- De bestaande privacyfout in declaratielogging repareren, workflows of `package.json` wijzigen, of packages toevoegen.

## Risico's en open vragen

- De kilometerafwijking staat los van deze story; tests voor dit plan leggen het huidige gedrag vast en mogen die niet stilzwijgend corrigeren. Een manageruitkomst is met de huidige kilometertarieven niet via echte invoer bereikbaar; de gedeelde beslisfunctie wordt aan beide kanten van de grens via ov getest.
- De bestaande declaratielog kan rekeninggegevens bevatten. Onderdruk zo nodig de uitvoer van de volledige check en behandel de structurele reparatie afzonderlijk.
- De beslissing gebruikt expliciet het bedrag na afronding, ook als het niet-afgeronde bedrag net boven €250 ligt. Er zijn verder geen open vragen voor de implementatie.
