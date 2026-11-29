import { z } from 'zod';
import { areaBreakdown } from '../lib/areas';

const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Očekivan format GGGG-MM');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Očekivan format GGGG-MM-DD');

export const UNIT_STATUSES = ['slobodno', 'rezervirano', 'prodano'] as const;
export const SIDES = ['zapad', 'istok'] as const;
export const GALLERY_TYPES = ['stvarna fotografija', 'vizualizacija', 'Wikimedia Commons'] as const;

export const siteSchema = z.object({
  company: z.object({
    name: z.string().min(1),
    oib: z.string().regex(/^\d{11}$/, 'OIB ima 11 znamenki'),
    address: z.string().min(1),
  }),
  contact: z.object({
    email: z.email(),
    phone: z.string().regex(/^\+\d[\d ]{7,}$/),
    whatsapp: z.string().regex(/^\d{8,15}$/, 'Samo znamenke, bez + i razmaka'),
  }),
  buildingB: z.object({
    address: z.string().min(1),
    moveIn: yearMonth,
    energyClass: z.string().min(1),
  }),
  pricing: z.object({
    pricePerM2: z.number().positive(),
    earlyDiscountPerM2: z.number().nonnegative(),
    discountDeadline: isoDate,
    discountDeadlineConfirmed: z.boolean(),
  }),
  plot: z.object({
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    confirmed: z.boolean(),
  }),
  buildingA: z.object({
    address: z.string().min(1),
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
  }),
});

const room = z.object({
  code: z.string().regex(/^S[1-6]\.\d+$/).optional(),
  name: z.string().min(1),
  area: z.number().positive(),
});

// Vanjski dio stana (terasa, balkon) kako ga vodi projekt: površina i koeficijent (0,5 natkriveno, 0,25 nenatkriveno).
const outdoorPart = z.object({
  code: z.string().regex(/^S[1-6]\.\d+$/),
  name: z.string().min(1),
  area: z.number().positive(),
  coefficient: z.number().positive().max(1),
});

const round2 = (n: number) => Math.round(n * 100) / 100;

export const unitSchema = z
  .object({
    id: z.string().regex(/^[AB]-S[1-6]$/),
    building: z.enum(['A', 'B']),
    unit: z.string().regex(/^S[1-6]$/),
    floor: z.union([z.literal(0), z.literal(1), z.literal(2)]),
    floorLabel: z.enum(['Prizemlje', '1. kat', '2. kat']),
    side: z.enum(SIDES),
    /** Prodajna površina (m²) koja se koristi za cijenu. */
    area: z.number().positive(),
    /** Ukupno neto unutarnja površina prema projektu (zbroj prostorija). */
    netArea: z.number().positive().optional(),
    status: z.enum(UNIT_STATUSES),
    extraWC: z.boolean(),
    garden: z.number().positive().nullable(),
    rooms: z.array(room).min(1),
    outdoor: z.array(outdoorPart).default([]),
    description: z.string().min(1).nullable(),
    floorPlan: z
      .string()
      .regex(/^\/img\/[a-z0-9-]+\.webp$/)
      .nullable(),
  })
  .refine((u) => u.id === `${u.building}-${u.unit}`, { message: 'id mora biti <zgrada>-<stan>' })
  .refine((u) => u.floor === 0 || u.garden === null, {
    message: 'Vrt imaju samo stanovi u prizemlju',
  })
  .refine((u) => u.building !== 'B' || (u.extraWC && u.description !== null && u.floorPlan !== null), {
    message: 'Zgrada B: dodatni WC, opis i tlocrt su obavezni',
  })
  .refine((u) => u.building !== 'B' || (u.netArea !== undefined && u.outdoor.length > 0), {
    message: 'Zgrada B: neto površina i vanjski dijelovi (terasa/balkon) su obavezni',
  })
  .refine((u) => u.netArea === undefined || round2(u.rooms.reduce((s, r) => s + r.area, 0)) === u.netArea, {
    message: 'netArea mora biti zbroj površina prostorija',
  })
  .refine((u) => u.building !== 'B' || areaBreakdown(u).shareParkingSurroundings >= 0, {
    message: 'Udio u parkingu i okolišu (prodajna − projektni zbroj) ne smije biti negativan',
  });

export const unitsSchema = z.array(unitSchema).superRefine((units, ctx) => {
  const ids = new Set<string>();
  for (const u of units) {
    if (ids.has(u.id)) ctx.addIssue({ code: 'custom', message: `Dupli stan ${u.id}` });
    ids.add(u.id);
  }
  for (const b of ['A', 'B']) {
    if (units.filter((u) => u.building === b).length !== 6) {
      ctx.addIssue({ code: 'custom', message: `Zgrada ${b} mora imati točno 6 stanova` });
    }
  }
});

export const faqSchema = z
  .array(
    z.object({
      question: z.string().min(1),
      keywords: z.array(z.string().min(1)).min(1),
      answer: z.string().min(1),
    }),
  )
  .min(1);

export const gallerySchema = z.array(
  z
    .object({
      file: z.string().regex(/^\/img\/[a-z0-9-]+\.(webp|jpg|png)$/),
      caption: z.string().min(1),
      type: z.enum(GALLERY_TYPES),
      credit: z.string().min(1).optional(),
      license: z.string().min(1).optional(),
    })
    .refine((g) => g.type !== 'Wikimedia Commons' || (g.credit && g.license), {
      message: 'Wikimedia slike moraju imati credit i license',
    }),
);

export type Site = z.infer<typeof siteSchema>;
export type Unit = z.infer<typeof unitSchema>;
export type UnitStatus = (typeof UNIT_STATUSES)[number];
export type FaqItem = z.infer<typeof faqSchema>[number];
export type GalleryItem = z.infer<typeof gallerySchema>[number];

const assetPath = z.string().regex(/^\/img\/[a-z0-9-]+\.(webp|jpg|png)$/);

export const drawingsSchema = z
  .array(z.object({ file: z.string().regex(/^\/img\/[a-z0-9-]+\.webp$/), alt: z.string().min(1), caption: z.string().min(1), title: z.string().min(1) }))
  .min(1);
export type Drawing = z.infer<typeof drawingsSchema>[number];

export const qualitySchema = z.array(z.object({ icon: z.string().min(1), title: z.string().min(1), text: z.string().min(1) })).length(9);

export const biogradSchema = z.object({
  cards: z.array(z.object({ title: z.string().min(1), text: z.string().min(1) })).length(4),
  wide: z.object({ file: assetPath, alt: z.string().min(1) }),
  photos: z.array(z.object({ file: assetPath, alt: z.string().min(1), caption: z.string().min(1) })).min(1),
});

const timeRow = z.object({ place: z.string().min(1), time: z.string().min(1) });
export const locationSchema = z.object({
  nearby: z.array(z.object({ name: z.string().min(1), note: z.string().min(1), file: assetPath, alt: z.string().min(1) })).min(1),
  mapPlaces: z.array(z.object({ name: z.string().min(1), lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180) })),
  travel: z.object({ car: z.array(timeRow).min(1), airports: z.array(timeRow).min(1), note: z.string().min(1) }),
});

export const constructionSchema = z.object({
  dateLabel: z.string().min(1),
  dateIso: yearMonth,
  photos: z.array(z.object({ file: assetPath, alt: z.string().min(1), caption: z.string().min(1) })).min(1),
});

export type Quality = z.infer<typeof qualitySchema>;
