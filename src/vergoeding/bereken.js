import { CATEGORIEEN, GOEDKEURING_MANAGER_BOVEN, KM_TARIEF, MAX_KM_PER_DECLARATIE, MAXIMUM_PER_CATEGORIE } from './tarieven.js';

export class VergoedingFout extends Error {
  constructor(message) {
    super(message);
    this.name = 'VergoedingFout';
  }
}

/**
 * Berekent het uit te keren bedrag voor een declaratie.
 *
 * @param {object} declaratie
 * @param {'kilometers'|'ov'|'maaltijd'|'hotel'|'opleiding'} declaratie.categorie
 * @param {number} [declaratie.kilometers]   alleen bij categorie kilometers: gereden kilometers
 * @param {number|string} [declaratie.bedrag] bij de andere categorieën: bedrag op de bon, bv. 18.5 of "18,50"
 * @returns {{ uitTeKeren: number, opbouw: object }}
 */
export function berekenVergoeding(declaratie) {
  valideer(declaratie);
  const { categorie } = declaratie;

  if (categorie === 'kilometers') {
    const vergoed = vergoedeKilometers(declaratie.kilometers);
    const uitTeKeren = rondAf(vergoed * KM_TARIEF);
    return {
      uitTeKeren,
      opbouw: { categorie, kilometers: declaratie.kilometers, vergoedeKilometers: vergoed, tarief: KM_TARIEF, goedkeuring: goedkeuring(uitTeKeren) },
    };
  }

  const ingediend = parseBedrag(declaratie.bedrag);
  if (!Number.isFinite(ingediend) || ingediend <= 0) {
    throw new VergoedingFout('Bedrag moet een positief bedrag zijn.');
  }
  const maximum = MAXIMUM_PER_CATEGORIE[categorie];
  const uitTeKeren = rondAf(maximum === null ? ingediend : Math.min(ingediend, maximum));

  return {
    uitTeKeren,
    opbouw: { categorie, ingediend, maximum, afgetopt: uitTeKeren < ingediend, goedkeuring: goedkeuring(uitTeKeren) },
  };
}

function goedkeuring(uitTeKeren) {
  return uitTeKeren > GOEDKEURING_MANAGER_BOVEN ? 'manager' : 'teamleider';
}

export function vergoedeKilometers(kilometers) {
  const km = Math.min(kilometers - 1, MAX_KM_PER_DECLARATIE);
  return Math.max(km, 0);
}

/**
 * Leest een bedrag zoals de frontend het stuurt: een getal, of tekst als "12,50" of "€ 7,95".
 */
export function parseBedrag(invoer) {
  if (typeof invoer === 'number') return invoer;
  const schoon = String(invoer).replace('€', '').trim().replace(',', '.');
  return parseFloat(schoon);
}

function rondAf(bedrag) {
  return Math.round(bedrag * 100) / 100;
}

function valideer(declaratie) {
  if (!declaratie || typeof declaratie !== 'object') {
    throw new VergoedingFout('Declaratie ontbreekt.');
  }
  if (!CATEGORIEEN.includes(declaratie.categorie)) {
    throw new VergoedingFout(`Onbekende categorie: ${declaratie.categorie}`);
  }
  if (declaratie.categorie === 'kilometers') {
    if (!Number.isInteger(declaratie.kilometers) || declaratie.kilometers < 1) {
      throw new VergoedingFout('Kilometers moet een geheel getal van 1 of hoger zijn.');
    }
  } else if (typeof declaratie.bedrag !== 'number' && typeof declaratie.bedrag !== 'string') {
    throw new VergoedingFout('Bedrag ontbreekt.');
  }
}
