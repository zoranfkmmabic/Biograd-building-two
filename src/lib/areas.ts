/** Samo polja koja treba za razradu (bez uvoza iz schema.ts, da nema kružnog tipa). */
export interface AreaInput {
  area: number;
  netArea?: number | undefined;
  rooms: { area: number }[];
  outdoor: { code: string; name: string; area: number; coefficient: number }[];
}

const toCents = (n: number): number => Math.round(n * 100);

/**
 * Površina × koeficijent u centima (m² × 100), zaokruženo na cijeli cent po pravilu
 * "na parnu" (kao u projektu: 1,285 -> 1,28, 4,255 -> 4,26). Računa se cjelobrojno
 * (cm² × stoti dio koeficijenta), pa nema pogrešaka s pomičnim zarezom.
 */
function weightedCents(area: number, coefficient: number): number {
  const scaled = toCents(area) * toCents(coefficient); // 1/10000 m²
  const whole = Math.floor(scaled / 100);
  const rest = scaled - whole * 100;
  if (rest > 50) return whole + 1;
  if (rest < 50) return whole;
  return whole % 2 === 0 ? whole : whole + 1;
}

export interface AreaBreakdown {
  /** Neto unutra (zbroj prostorija), m². */
  netArea: number;
  /** Vanjski dijelovi s ponderiranom površinom (površina × koeficijent), m². */
  outdoor: { code: string; name: string; area: number; coefficient: number; weighted: number }[];
  /** Σ vanjska površina × koeficijent, m². */
  weightedOutdoor: number;
  /** Neto unutra + ponderirani vanjski prostori (projektni zbroj), m². */
  projectSum: number;
  /** Udio stana u parkingu i okolišu = prodajna površina − projektni zbroj, m². */
  shareParkingSurroundings: number;
  /** Prodajna površina, m². */
  area: number;
}

/** Razrada prodajne površine: neto unutra + vanjski po koeficijentu + udio u parkingu i okolišu. */
export function areaBreakdown(u: AreaInput): AreaBreakdown {
  const netCents = u.netArea !== undefined ? toCents(u.netArea) : u.rooms.reduce((s, r) => s + toCents(r.area), 0);
  const outdoor = u.outdoor.map((o) => ({ ...o, weighted: weightedCents(o.area, o.coefficient) / 100 }));
  const weightedCentsSum = u.outdoor.reduce((s, o) => s + weightedCents(o.area, o.coefficient), 0);
  const projectCents = netCents + weightedCentsSum;
  return {
    netArea: netCents / 100,
    outdoor,
    weightedOutdoor: weightedCentsSum / 100,
    projectSum: projectCents / 100,
    shareParkingSurroundings: (toCents(u.area) - projectCents) / 100,
    area: u.area,
  };
}
