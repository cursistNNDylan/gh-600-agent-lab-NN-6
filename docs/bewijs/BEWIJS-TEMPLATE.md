# Bewijsdossier: <issuenummer en titel>

Kopieer dit bestand naar `docs/bewijs/<issuenummer>.md` en vul het in nadat de pull request is gemerged. Het dossier beantwoordt één vraag: **kunnen we aantonen wat de agent deed, waarom, en wie het goedkeurde?**

| Vraag | Bewijs | Link |
|---|---|---|
| Wat was de opdracht? | Issue met input, succescriteria en autonomieniveau | #… |
| Welk plan was goedgekeurd, en door wie? | `docs/plannen/…-plan.md`, plan-PR en review | #… |
| Wat deed de agent? | Sessielog (PR › **View session**) | … |
| Welke tools gebruikte de agent, en wat werd geblokkeerd? | Hook-auditlog (`.copilot-logs/tool-audit.jsonl`, alleen bij CLI-sessies lokaal) of sessielog | … |
| Werkt het? | CI-run: lint + tests | … |
| Wat vonden de review-agents? | Workflow **Agent review**: artifacts + PR-comment | … |
| Wie keurde de PR goed? | PR-tijdlijn: review van een mens | … |
| Kon iemand de controles omzeilen? | Ruleset op `main` (ruleset-insights) | … |
| Wie heeft instellingen of artifacts gewijzigd? | Audit log (organisatie of enterprise), bijv. `artifact.destroy` | … |

## Afwijkingen
_Week de uitvoering af van het plan? Moest de agent bijgestuurd worden? Wat leerden we, en wat passen we aan (instructies, tools, hooks, setup)?_
