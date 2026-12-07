const namen = {
  kilometers: 'Kilometers',
  ov: 'Openbaar vervoer',
  maaltijd: 'Maaltijd',
  hotel: 'Hotel',
  opleiding: 'Opleiding',
};
const statusNamen = { ingediend: 'Ingediend', 'bon-nodig': 'Bon nodig' };
const euro = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' });
const getal = new Intl.NumberFormat('nl-NL');
const tijd = new Intl.DateTimeFormat('nl-NL', { hour: '2-digit', minute: '2-digit' });
const element = (id) => document.getElementById(id);

class Melding extends Error {}

function kostenvelden(prefix) {
  const veld = (naam) => element(`${prefix}${naam}`);
  return {
    categorie: veld('categorie'),
    kilometers: veld('kilometers'),
    bedrag: veld('bedrag'),
    kilometersRij: veld('kilometers-rij'),
    bedragRij: veld('bedrag-rij'),
    help: veld('categorie-help'),
  };
}

function kassabon(prefix) {
  const deel = (naam) => element(`${prefix}${naam}`);
  return {
    vak: deel('samenvatting'),
    staat: deel('receipt-state'),
    leeg: deel('lege-samenvatting'),
    opbouw: deel('opbouw'),
    uitleg: deel('resultaat-uitleg'),
    totaal: deel('totaal'),
  };
}

const berekening = {
  formulier: element('vergoeding-form'),
  velden: kostenvelden(''),
  kassa: kassabon(''),
  knop: element('berekenen'),
  status: element('berekening-status'),
  fout: element('formulier-error'),
};
const declaratie = {
  formulier: element('declaratie-form'),
  velden: kostenvelden('declaratie-'),
  kassa: kassabon('declaratie-'),
  knop: element('declaratie-verder'),
  status: element('declaratie-status'),
  fout: element('declaratie-formulier-error'),
  personeelsnummer: element('personeelsnummer'),
  omschrijving: element('omschrijving'),
  bonAanwezig: element('bon-aanwezig'),
  iban: element('iban'),
};
const ingediend = [];
let regels;
let regelsLaden = false;
let actieveBerekening;
let laatsteBerekening;
let actieveControle;
let controle;
let indienen = false;

function geldigeRegels(data) {
  return Array.isArray(data?.categorieen)
    && data.categorieen.length > 0
    && data.categorieen.every((naam) => Object.hasOwn(namen, naam))
    && Number.isFinite(data.kmTarief) && data.kmTarief > 0
    && Number.isSafeInteger(data.maxKmPerDeclaratie) && data.maxKmPerDeclaratie > 0
    && Number.isFinite(data.bonVerplichtBoven) && data.bonVerplichtBoven > 0
    && data.categorieen.filter((naam) => naam !== 'kilometers').every((naam) => {
      const maximum = data.maximumPerCategorie?.[naam];
      return maximum === null || (Number.isFinite(maximum) && maximum > 0);
    });
}

function toonCategorie(velden) {
  const isKilometers = velden.categorie.value === 'kilometers';
  velden.kilometersRij.hidden = !isKilometers;
  velden.bedragRij.hidden = isKilometers;
  velden.kilometers.disabled = !isKilometers;
  velden.kilometers.required = isKilometers;
  velden.bedrag.disabled = isKilometers;
  velden.bedrag.required = !isKilometers;
  const maximum = regels.maximumPerCategorie[velden.categorie.value];
  velden.help.textContent = isKilometers
    ? `${euro.format(regels.kmTarief)} per kilometer, tot maximaal ${getal.format(regels.maxKmPerDeclaratie)} km.`
    : maximum === null
      ? 'De werkelijke kosten worden vergoed, zonder maximum per declaratie.'
      : `De werkelijke kosten worden vergoed, tot maximaal ${euro.format(maximum)} per declaratie.`;
}

function toonRegels() {
  const rijen = regels.categorieen.map((naam) => {
    const rij = document.createElement('tr');
    const maximum = regels.maximumPerCategorie[naam];
    const waarden = [
      namen[naam],
      naam === 'kilometers' ? `${euro.format(regels.kmTarief)} per km` : 'Werkelijke kosten',
      naam === 'kilometers'
        ? `${getal.format(regels.maxKmPerDeclaratie)} km`
        : maximum === null ? 'Geen maximum' : euro.format(maximum),
    ];
    for (const waarde of waarden) {
      const cel = document.createElement('td');
      cel.textContent = waarde;
      rij.append(cel);
    }
    return rij;
  });
  element('regels-tabel').replaceChildren(...rijen);
  const grens = euro.format(regels.bonVerplichtBoven);
  element('bon-regel').textContent = `Bon: boven ${grens} per declaratie is een bon nodig. Zonder bon krijgt een declaratie de status Bon nodig.`;
  element('bon-aanwezig-help').textContent = `Boven ${grens} is een bon nodig. Uploaden kan nog niet in deze oefenapp.`;
}

async function haalJson(pad) {
  const response = await fetch(pad, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`${pad} is niet beschikbaar.`);
  return response.json();
}

function zetDeclaratieInvoer(beschikbaar) {
  for (const groep of declaratie.formulier.querySelectorAll('fieldset')) groep.disabled = !beschikbaar;
  element('declaratie-wissen').disabled = !beschikbaar;
}

async function laadRegels() {
  if (regelsLaden) return;
  regelsLaden = true;
  element('opnieuw-laden').disabled = true;
  element('service-error').hidden = true;
  element('api-status').textContent = 'Verbinding controleren';
  try {
    const [vergoedingsregels, declaratieregels] = await Promise.all([haalJson('/vergoeding/regels'), haalJson('/declaraties/regels')]);
    const data = { ...vergoedingsregels, bonVerplichtBoven: declaratieregels?.bonVerplichtBoven };
    if (!geldigeRegels(data)) throw new Error('Ongeldige regels.');
    regels = data;
    for (const velden of [berekening.velden, declaratie.velden]) {
      velden.categorie.replaceChildren(...regels.categorieen.map((naam) => new Option(namen[naam], naam)));
      toonCategorie(velden);
    }
    toonRegels();
    element('invoer').disabled = false;
    element('wissen').disabled = false;
    berekening.knop.disabled = false;
    zetDeclaratieInvoer(true);
    zetDeclaratieKnop(false);
    element('api-status').textContent = 'Lokale API verbonden';
    element('api-dot').className = 'status-dot ready';
  } catch {
    element('service-error').hidden = false;
    element('api-status').textContent = 'Niet verbonden';
    element('api-dot').className = 'status-dot offline';
    element('regels-tabel').textContent = '';
  } finally {
    regelsLaden = false;
    element('opnieuw-laden').disabled = false;
  }
}

function wisVeldfout(veld) {
  veld.removeAttribute('aria-invalid');
  veld.closest('.input-wrap')?.classList.remove('has-error');
  const fout = element(`${veld.id}-error`);
  if (fout) fout.hidden = true;
}

function wisFouten(context) {
  for (const veld of context.formulier.querySelectorAll('[aria-invalid]')) wisVeldfout(veld);
  context.fout.hidden = true;
}

function toonVeldfouten(context, fouten) {
  for (const { veld, melding } of fouten) {
    veld.setAttribute('aria-invalid', 'true');
    veld.closest('.input-wrap')?.classList.add('has-error');
    const fout = element(`${veld.id}-error`);
    fout.textContent = melding;
    fout.hidden = false;
  }
  context.status.textContent = fouten.length === 1
    ? fouten[0].melding
    : `Controleer ${fouten.length} velden. ${fouten[0].melding}`;
  fouten[0].veld.focus();
}

function formulierFout(context, melding, staat) {
  context.status.textContent = '';
  context.fout.textContent = melding;
  context.fout.hidden = false;
  context.kassa.staat.textContent = staat;
}

function foutTekst(error, traag, anders) {
  if (error instanceof Melding) return error.message;
  return error?.name === 'TimeoutError' ? traag : anders;
}

function leesKosten(velden) {
  if (!regels?.categorieen.includes(velden.categorie.value)) {
    return { fouten: [{ veld: velden.categorie, melding: 'Kies een geldige kostensoort.' }] };
  }
  if (velden.categorie.value === 'kilometers') {
    const afstand = Number(velden.kilometers.value);
    if (!Number.isSafeInteger(afstand) || afstand < 1) {
      return { fouten: [{ veld: velden.kilometers, melding: 'Vul een heel aantal kilometers van 1 of meer in.' }] };
    }
    return { invoer: { categorie: 'kilometers', kilometers: afstand } };
  }
  const tekst = velden.bedrag.value.trim();
  const waarde = Number(tekst.replace(',', '.'));
  if (!/^\d+(?:[,.]\d{1,2})?$/.test(tekst) || !Number.isFinite(waarde) || waarde <= 0) {
    return { fouten: [{ veld: velden.bedrag, melding: 'Vul een bedrag groter dan 0 in, met maximaal twee decimalen. Bijvoorbeeld 1234,50, zonder duizendtalscheiding.' }] };
  }
  return { invoer: { categorie: velden.categorie.value, bedrag: waarde } };
}

function leesGegevens() {
  const personeelsnummer = declaratie.personeelsnummer.value.trim().toUpperCase();
  const omschrijving = declaratie.omschrijving.value.trim();
  const iban = declaratie.iban.value.replace(/\s+/g, '').toUpperCase();
  const fouten = [];
  if (!/^P-\d{6}$/.test(personeelsnummer)) {
    fouten.push({ veld: declaratie.personeelsnummer, melding: 'Vul je personeelsnummer in als een P, een streepje en 6 cijfers, bijvoorbeeld P-123456.' });
  }
  if (omschrijving.length < 10) {
    fouten.push({ veld: declaratie.omschrijving, melding: 'Beschrijf in minimaal 10 tekens waarvoor je de kosten maakte.' });
  }
  if (!/^NL\d{2}[A-Z]{4}\d{10}$/.test(iban)) {
    fouten.push({ veld: declaratie.iban, melding: 'Vul een Nederlands IBAN in: NL, 2 cijfers, 4 letters en 10 cijfers. Spaties mogen.' });
  }
  return { fouten, gegevens: { personeelsnummer, omschrijving, iban, bon: declaratie.bonAanwezig.checked } };
}

function geldigeUitkomst(data, invoer) {
  const opbouw = data?.opbouw;
  if (!Number.isFinite(data?.uitTeKeren) || data.uitTeKeren < 0 || opbouw?.categorie !== invoer.categorie) return false;
  if (opbouw.goedkeuring !== undefined && !['teamleider', 'manager'].includes(opbouw.goedkeuring)) return false;
  if (invoer.categorie === 'kilometers') {
    return opbouw.kilometers === invoer.kilometers
      && Number.isSafeInteger(opbouw.vergoedeKilometers) && opbouw.vergoedeKilometers >= 0
      && Number.isFinite(opbouw.tarief) && opbouw.tarief > 0;
  }
  return Number.isFinite(opbouw.ingediend) && opbouw.ingediend > 0
    && (opbouw.maximum === null || (Number.isFinite(opbouw.maximum) && opbouw.maximum > 0))
    && typeof opbouw.afgetopt === 'boolean';
}

async function vraagVergoeding(invoer, signaal) {
  const response = await fetch('/vergoeding', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(invoer),
    signal: AbortSignal.any([signaal, AbortSignal.timeout(10000)]),
  });
  const data = await response.json();
  if (!response.ok) throw new Melding(typeof data?.fout === 'string' ? data.fout : 'De server heeft deze berekening geweigerd.');
  if (!geldigeUitkomst(data, invoer)) throw new Melding('De lokale server gaf geen geldige berekening terug. Probeer opnieuw.');
  return data;
}

function wisKassa(kassa, staat) {
  kassa.totaal.textContent = '—';
  kassa.opbouw.replaceChildren();
  kassa.opbouw.hidden = true;
  kassa.uitleg.hidden = true;
  kassa.leeg.hidden = false;
  kassa.staat.textContent = staat;
}

function opbouwRegel(kassa, naam, waarde) {
  const term = document.createElement('dt');
  const beschrijving = document.createElement('dd');
  term.textContent = naam;
  beschrijving.textContent = waarde;
  kassa.opbouw.append(term, beschrijving);
}

function toonOpbouw(kassa, data, eersteRegels = []) {
  const { opbouw } = data;
  kassa.totaal.textContent = euro.format(data.uitTeKeren);
  kassa.leeg.hidden = true;
  kassa.uitleg.hidden = true;
  kassa.opbouw.replaceChildren();
  kassa.opbouw.hidden = false;
  for (const [naam, waarde] of eersteRegels) opbouwRegel(kassa, naam, waarde);
  opbouwRegel(kassa, 'Kostensoort', namen[opbouw.categorie]);
  if (opbouw.categorie === 'kilometers') {
    opbouwRegel(kassa, 'Gereden afstand', `${getal.format(opbouw.kilometers)} km`);
    opbouwRegel(kassa, 'Vergoede afstand', `${getal.format(opbouw.vergoedeKilometers)} km`);
    opbouwRegel(kassa, 'Tarief per kilometer', euro.format(opbouw.tarief));
    if (opbouw.kilometers > regels.maxKmPerDeclaratie) {
      kassa.uitleg.textContent = `Er geldt een maximum van ${getal.format(regels.maxKmPerDeclaratie)} km per declaratie. De vergoede afstand staat hierboven.`;
      kassa.uitleg.hidden = false;
    }
  } else {
    opbouwRegel(kassa, 'Betaald bedrag', euro.format(opbouw.ingediend));
    opbouwRegel(kassa, 'Maximum', opbouw.maximum === null ? 'Geen maximum' : euro.format(opbouw.maximum));
    if (opbouw.afgetopt && opbouw.maximum !== null) {
      kassa.uitleg.textContent = `Je bedrag ligt boven het maximum van ${euro.format(opbouw.maximum)}. Je vergoeding is daarom afgetopt.`;
      kassa.uitleg.hidden = false;
    }
  }
  if (opbouw.goedkeuring) {
    opbouwRegel(kassa, 'Goedkeuring door', opbouw.goedkeuring === 'manager' ? 'Manager' : 'Teamleider');
  }
}

function zetBerekenBezig(bezig) {
  berekening.knop.disabled = bezig || !regels;
  berekening.knop.textContent = bezig ? 'Berekenen...' : 'Bereken vergoeding';
  berekening.kassa.vak.setAttribute('aria-busy', String(bezig));
}

function wisBerekening(gewijzigd = false) {
  if (actieveBerekening) {
    actieveBerekening.abort();
    actieveBerekening = undefined;
  }
  zetBerekenBezig(false);
  wisKassa(berekening.kassa, gewijzigd ? 'Klaar om te berekenen' : 'Nog niet berekend');
  berekening.status.textContent = '';
  laatsteBerekening = undefined;
  element('declareer-actie').hidden = true;
}

berekening.formulier.addEventListener('submit', async (event) => {
  event.preventDefault();
  wisFouten(berekening);
  wisBerekening();
  const { invoer, fouten } = leesKosten(berekening.velden);
  if (fouten) {
    toonVeldfouten(berekening, fouten);
    return;
  }
  const verzoek = new AbortController();
  actieveBerekening = verzoek;
  zetBerekenBezig(true);
  berekening.kassa.staat.textContent = 'Wordt berekend';
  berekening.status.textContent = 'Je vergoeding wordt berekend.';
  try {
    const data = await vraagVergoeding(invoer, verzoek.signal);
    if (actieveBerekening !== verzoek) return;
    toonOpbouw(berekening.kassa, data);
    berekening.kassa.staat.textContent = 'Berekening klaar';
    berekening.status.textContent = `Berekening klaar. Je vergoeding is ${euro.format(data.uitTeKeren)}. De opbouw staat in de samenvatting.`;
    laatsteBerekening = { invoer, data };
    element('declareer-actie').hidden = data.uitTeKeren <= 0;
  } catch (error) {
    if (actieveBerekening !== verzoek) return;
    formulierFout(berekening, foutTekst(error,
      'De berekening duurt te lang. Probeer opnieuw.',
      'De berekening kon niet worden afgerond. Controleer of de lokale server draait en probeer opnieuw.'), 'Berekening niet gelukt');
  } finally {
    if (actieveBerekening === verzoek) {
      actieveBerekening = undefined;
      zetBerekenBezig(false);
    }
  }
});

for (const invoer of [berekening.velden.kilometers, berekening.velden.bedrag]) {
  invoer.addEventListener('input', () => {
    wisFouten(berekening);
    wisBerekening(true);
  });
}
berekening.velden.categorie.addEventListener('change', () => {
  wisFouten(berekening);
  wisBerekening(true);
  toonCategorie(berekening.velden);
});
element('wissen').addEventListener('click', () => {
  berekening.formulier.reset();
  wisFouten(berekening);
  wisBerekening();
  toonCategorie(berekening.velden);
  berekening.velden.categorie.focus();
});
element('opnieuw-laden').addEventListener('click', laadRegels);

function zetDeclaratieKnop(bezig) {
  declaratie.knop.disabled = bezig || !regels;
  declaratie.knop.textContent = controle
    ? bezig ? 'Indienen...' : 'Declaratie indienen'
    : bezig ? 'Controleren...' : 'Controleer declaratie';
  declaratie.kassa.vak.setAttribute('aria-busy', String(bezig));
}

function toonBonUitleg() {
  const uitleg = element('declaratie-bon-uitleg');
  uitleg.hidden = !controle || declaratie.bonAanwezig.checked || controle.data.uitTeKeren <= regels.bonVerplichtBoven;
  uitleg.textContent = `Je declareert meer dan ${euro.format(regels.bonVerplichtBoven)} zonder bon. Je declaratie krijgt dan de status Bon nodig.`;
}

function wisControle(staat = 'Nog niet gecontroleerd') {
  if (actieveControle) {
    actieveControle.abort();
    actieveControle = undefined;
  }
  controle = undefined;
  wisKassa(declaratie.kassa, staat);
  element('declaratie-bon-uitleg').hidden = true;
  element('declaratie-bevestiging').hidden = true;
  declaratie.status.textContent = '';
  zetDeclaratieKnop(false);
}

function zetControle(invoer, data) {
  controle = { invoer, data };
  toonOpbouw(declaratie.kassa, data);
  declaratie.kassa.staat.textContent = 'Gecontroleerd';
  toonBonUitleg();
  zetDeclaratieKnop(false);
}

async function controleer(invoer) {
  const verzoek = new AbortController();
  actieveControle = verzoek;
  zetDeclaratieKnop(true);
  declaratie.kassa.staat.textContent = 'Wordt gecontroleerd';
  declaratie.status.textContent = 'Je declaratie wordt gecontroleerd.';
  try {
    const data = await vraagVergoeding(invoer, verzoek.signal);
    if (actieveControle !== verzoek) return;
    if (data.uitTeKeren <= 0) {
      toonOpbouw(declaratie.kassa, data);
      formulierFout(declaratie, `Voor deze invoer is de vergoeding ${euro.format(data.uitTeKeren)}. Er valt niets te declareren.`, 'Niets te declareren');
      return;
    }
    zetControle(invoer, data);
    declaratie.status.textContent = `Gecontroleerd. Je declareert ${euro.format(data.uitTeKeren)}. Kies Declaratie indienen om te versturen.`;
  } catch (error) {
    if (actieveControle !== verzoek) return;
    formulierFout(declaratie, foutTekst(error,
      'De controle duurt te lang. Probeer opnieuw.',
      'De controle kon niet worden afgerond. Controleer of de lokale server draait en probeer opnieuw.'), 'Controle niet gelukt');
  } finally {
    if (actieveControle === verzoek) {
      actieveControle = undefined;
      zetDeclaratieKnop(false);
    }
  }
}

function geldigeBevestiging(data) {
  return typeof data?.declaratieId === 'string' && /^DC-\d+$/.test(data.declaratieId) && Object.hasOwn(statusNamen, data.status);
}

async function dienIn(gegevens) {
  const { invoer, data } = controle;
  let gelukt = false;
  indienen = true;
  zetDeclaratieInvoer(false);
  zetDeclaratieKnop(true);
  declaratie.kassa.staat.textContent = 'Wordt ingediend';
  declaratie.status.textContent = 'Je declaratie wordt ingediend.';
  try {
    const response = await fetch('/declaraties', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        personeelsnummer: gegevens.personeelsnummer,
        iban: gegevens.iban,
        omschrijving: gegevens.omschrijving,
        bedrag: data.uitTeKeren,
        bon: gegevens.bon,
      }),
      signal: AbortSignal.timeout(15000),
    });
    const resultaat = await response.json();
    if (!response.ok) throw new Melding(typeof resultaat?.fout === 'string' ? resultaat.fout : 'De server heeft deze declaratie geweigerd.');
    if (!geldigeBevestiging(resultaat)) {
      throw new Melding('De lokale server gaf een onverwacht antwoord. Je declaratie is mogelijk toch ontvangen. Dien hem niet opnieuw in voordat je dit hebt nagevraagd.');
    }
    const { declaratieId, status } = resultaat;
    ingediend.unshift({ declaratieId, status, categorie: invoer.categorie, omschrijving: gegevens.omschrijving, uitTeKeren: data.uitTeKeren, tijdstip: new Date() });
    toonIngediend();
    declaratie.formulier.reset();
    toonCategorie(declaratie.velden);
    controle = undefined;
    element('declaratie-bon-uitleg').hidden = true;
    toonOpbouw(declaratie.kassa, data, [['Declaratienummer', declaratieId], ['Status', statusNamen[status]]]);
    declaratie.kassa.staat.textContent = 'Ingediend';
    element('declaratie-bevestiging').hidden = false;
    declaratie.status.textContent = `Declaratie ${declaratieId} is ingediend met de status ${statusNamen[status]}. Je vindt hem bij Ingediend.`;
    gelukt = true;
  } catch (error) {
    formulierFout(declaratie, foutTekst(error,
      'Er kwam geen antwoord van de lokale server. Je declaratie is mogelijk toch ontvangen. Dubbele declaraties worden nog niet tegengehouden, dus vraag dit na voordat je opnieuw indient.',
      'De declaratie kon niet worden verstuurd. Controleer of de lokale server draait en probeer opnieuw.'), 'Indienen niet gelukt');
  } finally {
    indienen = false;
    zetDeclaratieInvoer(true);
    zetDeclaratieKnop(false);
    if (gelukt) element('declaratie-samenvatting-titel').focus();
    else declaratie.knop.focus();
  }
}

declaratie.formulier.addEventListener('submit', (event) => {
  event.preventDefault();
  if (indienen || actieveControle) return;
  wisFouten(declaratie);
  const kosten = leesKosten(declaratie.velden);
  const { fouten, gegevens } = leesGegevens();
  const alleFouten = [...(kosten.fouten ?? []), ...fouten];
  if (alleFouten.length > 0) {
    toonVeldfouten(declaratie, alleFouten);
    return;
  }
  if (!controle || JSON.stringify(controle.invoer) !== JSON.stringify(kosten.invoer)) {
    controleer(kosten.invoer);
    return;
  }
  dienIn(gegevens);
});

function naWijziging(veld, kostenGewijzigd) {
  wisVeldfout(veld);
  declaratie.fout.hidden = true;
  if (kostenGewijzigd) wisControle('Klaar om te controleren');
  else if (!element('declaratie-bevestiging').hidden) wisControle();
}

for (const veld of [declaratie.velden.kilometers, declaratie.velden.bedrag]) {
  veld.addEventListener('input', () => naWijziging(veld, true));
}
declaratie.velden.categorie.addEventListener('change', () => {
  for (const veld of [declaratie.velden.kilometers, declaratie.velden.bedrag]) wisVeldfout(veld);
  naWijziging(declaratie.velden.categorie, true);
  toonCategorie(declaratie.velden);
});
for (const veld of [declaratie.personeelsnummer, declaratie.omschrijving, declaratie.iban]) {
  veld.addEventListener('input', () => naWijziging(veld, false));
}
declaratie.bonAanwezig.addEventListener('change', () => {
  naWijziging(declaratie.bonAanwezig, false);
  toonBonUitleg();
});
element('declaratie-wissen').addEventListener('click', () => {
  if (indienen) return;
  declaratie.formulier.reset();
  wisFouten(declaratie);
  wisControle();
  toonCategorie(declaratie.velden);
  declaratie.velden.categorie.focus();
});

element('declareer-bedrag').addEventListener('click', () => {
  if (!laatsteBerekening) return;
  if (!indienen) {
    const { invoer, data } = laatsteBerekening;
    const velden = declaratie.velden;
    wisFouten(declaratie);
    wisControle();
    velden.categorie.value = invoer.categorie;
    toonCategorie(velden);
    velden.kilometers.value = invoer.kilometers ?? '';
    velden.bedrag.value = invoer.bedrag === undefined ? '' : String(invoer.bedrag).replace('.', ',');
    zetControle(invoer, data);
    declaratie.status.textContent = `Je declareert ${euro.format(data.uitTeKeren)}. Vul je gegevens in en kies Declaratie indienen.`;
  }
  toonTab(element('indienen-tab'));
  declaratie.personeelsnummer.focus();
});

function toonIngediend() {
  element('ingediend-aantal').textContent = String(ingediend.length);
  element('geen-declaraties').hidden = ingediend.length > 0;
  element('ingediend-lijst').hidden = ingediend.length === 0;
  element('ingediend-tabel').replaceChildren(...ingediend.map((item) => {
    const rij = document.createElement('tr');
    const waarden = [item.declaratieId, namen[item.categorie], item.omschrijving, euro.format(item.uitTeKeren)];
    for (const waarde of waarden) {
      const cel = document.createElement('td');
      cel.textContent = waarde;
      rij.append(cel);
    }
    rij.children[2].className = 'omschrijving';
    const statusCel = document.createElement('td');
    const label = document.createElement('span');
    label.className = `status-label ${item.status}`;
    label.textContent = statusNamen[item.status];
    statusCel.append(label);
    const tijdCel = document.createElement('td');
    tijdCel.textContent = tijd.format(item.tijdstip);
    rij.append(statusCel, tijdCel);
    return rij;
  }));
}

const tabs = [...document.querySelectorAll('[role="tab"]')];
function toonTab(tab) {
  for (const item of tabs) {
    const actief = item === tab;
    item.setAttribute('aria-selected', String(actief));
    item.tabIndex = actief ? 0 : -1;
    element(item.getAttribute('aria-controls')).hidden = !actief;
  }
  element('actiebalk').hidden = tab.id !== 'berekenen-tab';
  element('declaratie-actiebalk').hidden = tab.id !== 'indienen-tab';
}
for (const [index, tab] of tabs.entries()) {
  tab.addEventListener('click', () => toonTab(tab));
  tab.addEventListener('keydown', (event) => {
    const toetsen = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 };
    if (!Object.hasOwn(toetsen, event.key)) return;
    event.preventDefault();
    const volgende = tabs[toetsen[event.key]];
    toonTab(volgende);
    volgende.focus();
  });
}
element('bekijk-ingediend').addEventListener('click', () => {
  toonTab(element('ingediend-tab'));
  element('ingediend-panel').focus();
});
element('naar-indienen').addEventListener('click', () => {
  toonTab(element('indienen-tab'));
  declaratie.velden.categorie.focus();
});

laadRegels();
