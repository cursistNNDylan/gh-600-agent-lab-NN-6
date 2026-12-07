# GH-600 Agent Lab: van user story naar gecontroleerde pull request

Oefenrepository bij de training **GH-600 Developing in Agentic AI Systems** van [Skills4-IT](https://www.skills4-it.nl/trainingen/developing-in-agentic-ai-systems-gh-600/).

De lab-gids met alle stappen staat op **https://www.skills4-it.nl/online-leeromgeving/gh-600-lab/**

## Wat je bouwt

Je begint met een kleine, werkende declaratie-app van de fictieve verzekeraar *Veilig Verzekerd*: medewerkers declareren hun onkosten (kilometers, ov, maaltijd, hotel, opleiding). Node.js zonder dependencies. Stap voor stap maak je de repository **agent-ready**, totdat je dit hebt:

```text
Issue (user story)
  └─► story-orchestrator (custom agent)
        ├─► planner        plan in de PR, mens keurt goed
        ├─► implementer    code + tests op een eigen branch
        └─► reviewer       review zonder schrijfrechten
  └─► Pull request
        ├─► CI: lint + tests             (verplichte check)
        ├─► agent-review: reviewer + security-auditor parallel in Actions
        ├─► hooks: geen git push, geen geheimen, geen wijzigingen buiten scope
        └─► ruleset: geen merge zonder groene checks en menselijke review
  └─► Bewijs: sessielog, PR-tijdlijn, workflow-artifacts, audit log
```

| Lab | Examendomein | Wat er in je repo bijkomt |
|---|---|---|
| 0 | – | Je eigen kopie, de oefenissues, Copilot aan |
| 1 | Agentarchitectuur en SDLC | Issue-template voor agenttaken, autonomieniveaus |
| 2 | Tools en omgeving | Instructies, custom agents, skill, setup steps |
| 3 | Geheugen, state en uitvoering | Plan- en overdrachtsbestanden, sessies hervatten |
| 4 | Evaluatie en tuning | Een mislukte agentrun analyseren en bijsturen |
| 5 | Multi-agent | Orchestrator-agent en een agent-reviewpipeline in Actions |
| 6 | Guardrails en verantwoording | Hooks, ruleset, bewijsdossier |
| 7 | Eindopdracht | Een user story van issue tot merge, zonder dat jij code typt |

## Starten

1. Klik op **Use this template** > **Create a new repository** (publiek of privé, onder je eigen account).
2. Ga in je nieuwe repo naar **Actions** > **Oefenissues aanmaken** > **Run workflow**. Je krijgt vier issues.
3. Lokaal (optioneel): `npm test`. Je hebt Node.js 22 nodig, verder niets.

## De app

| Pad | Inhoud |
|---|---|
| `src/vergoeding/` | Uit te keren bedrag per declaratie: kilometervergoeding, maximum per categorie, bedragen inlezen |
| `src/declaraties/` | Declaraties indienen |
| `src/server.js` | Kleine HTTP-API: `GET /health`, `POST /vergoeding`, `GET /vergoeding/regels`, `POST /declaraties`, `GET /declaraties/regels` |
| `test/` | Unit- en API-tests met `node:test` |
| `docs/user-stories/` | De oefenissues |

> In de code zitten bewust een paar fouten. Ze zijn het werk voor je agents. Niet vooraf repareren!

## Lokale frontend

Start met `npm start` en open **http://127.0.0.1:3000**. De server luistert alleen op de lokale loopback-interface. Met de omgevingsvariabele `PORT` kun je een andere poort kiezen.

De frontend gebruikt de compacte portaalindeling en lokale Interpolis-stijlen van VerzuimOfferte als ontwerpreferentie: een witte en lichtgrijze basis, een kleine oranje app-titel, blauwe details, grijze bediening en een smalle vergoedingssamenvatting naast het formulier. Kleine oranje tekst gebruikt een donkerdere tint voor voldoende contrast; op mobiel staan formulier en samenvatting onder elkaar. De code is nieuw geschreven; bedrijfslogo's, fonts en bestanden uit die repo zijn niet overgenomen.

- Bereken vergoedingen voor kilometers, ov, maaltijd, hotel en opleiding via de bestaande `POST /vergoeding`-API.
- Dien een declaratie in via `POST /declaraties`. Het formulier laat eerst de vergoeding controleren door de server en verstuurt daarna precies dat bedrag. Vanuit een berekening kun je met **Declareer dit bedrag** direct verder.
- Bekijk de centrale tarieven, maxima en de bongrens via `GET /vergoeding/regels` en `GET /declaraties/regels`; de frontend rekent niets zelf.
- Vul bedragen in als `1234,50` of `1234.50`, zonder duizendtalscheiding. De frontend verstuurt een getal.
- De tab **Ingediend** toont de declaraties uit deze sessie, alleen in het geheugen van de pagina. Na herladen is die lijst leeg. Het IBAN wordt alleen meegestuurd bij het indienen, daarna leeggemaakt en nergens getoond of opgeslagen.
- Geen localStorage, cookies, analytics of externe diensten.
- Alle HTML, CSS en JavaScript staan in [public/](public/). Er zijn geen frontend-packages of buildstappen nodig.

De UI toont de uitkomst van de huidige backend; dit is geen productieomgeving voor uitbetalingen. De server bewaart declaraties alleen in het geheugen, houdt nog geen dubbele declaraties tegen en rekent het bedrag niet zelf na. Goedkeuren en uitbetalen zitten niet in deze oefenapp. Zie [docs/plannen/12-plan.md](docs/plannen/12-plan.md) voor de keuzes en wat buiten scope bleef. `npm run check` controleert ook de frontend-routes, tariefrespons en afscherming van andere bestanden.

## Frontend-design-skill

De projectskill [frontend-design](.github/skills/frontend-design/SKILL.md) helpt bij visueel ontwerp, typografie en toegankelijke interfaces. Copilot ontdekt deze in `.github/skills/`. Vraag bijvoorbeeld:

> Gebruik de frontend-design-skill om een ontwerpvoorstel voor de declaratiedesk te maken. Wijzig nog geen code.

De skill en licentie zijn ongewijzigd overgenomen uit [anthropics/skills, commit c82f95b](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design). Voor deze externe skill geldt de meegeleverde [Apache-2.0-licentie](.github/skills/frontend-design/LICENSE.txt).

Er zijn geen npm-packages nodig. De [repository-instructies](.github/copilot-instructions.md) blijven gelden, waaronder de dependencyvrije app en menselijke goedkeuring waar vereist.

## Referentie-oplossing

De branch `oplossing` bevat het complete eindproduct. Gebruik hem om bij te komen als je achterloopt, of om je eigen werk te vergelijken.

---

Lesmateriaal © Skills4-IT. De code mag je vrij gebruiken (MIT).
