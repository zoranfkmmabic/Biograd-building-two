// Jedino mjesto gdje se podaci čitaju i validiraju. Neispravni podaci ruše build.
import siteJson from './site.json';
import unitsJson from './units.json';
import faqJson from './faq.json';
import galleryJson from './gallery.json';
import { faqSchema, gallerySchema, siteSchema, unitsSchema } from './schema';

export const site = siteSchema.parse(siteJson);
export const units = unitsSchema.parse(unitsJson);
export const faq = faqSchema.parse(faqJson);
export const gallery = gallerySchema.parse(galleryJson);

export const buildingBUnits = units.filter((u) => u.building === 'B');
export const buildingAUnits = units.filter((u) => u.building === 'A');
