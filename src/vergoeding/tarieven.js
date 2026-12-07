// Vergoedingsregels voor declaraties van medewerkers van de fictieve verzekeraar Veilig Verzekerd.
// Alle bedragen in euro's.

export const CATEGORIEEN = ['kilometers', 'ov', 'maaltijd', 'hotel', 'opleiding'];

// Kilometervergoeding: per gereden kilometer, maximaal 150 km per declaratie.
export const KM_TARIEF = 0.23;
export const MAX_KM_PER_DECLARATIE = 150;

export const GOEDKEURING_MANAGER_BOVEN = 250;

// Maximaal uit te keren bedrag per declaratie, per categorie. null = geen maximum.
export const MAXIMUM_PER_CATEGORIE = {
  ov: null,
  maaltijd: 30,
  hotel: 250,
  opleiding: 2500,
};

// Zonder bon wordt een declaratie tot en met dit bedrag direct ingediend.
export const BON_VERPLICHT_BOVEN = 50;
