---
applyTo: "src/declaraties/**,src/server.js,test/declaraties.test.js"
---

# Declaraties en privacy

- Een IBAN is een persoonsgegeven. Log het nooit, ook niet gedeeltelijk, en geef het niet terug in API-responses.
- Log alleen `personeelsnummer`, `declaratieId` en `status`.
- Een dubbele declaratie is een `DeclaratieFout`; de server geeft daarvoor HTTP 409.
- Neem in de PR-beschrijving een paragraaf **Security en privacy** op.
