// Jedino mjesto gdje se podaci čitaju i validiraju. Neispravni podaci ruše build.
import siteJson from './site.json';
import unitsJson from './units.json';
import faqJson from './faq.json';
import galleryJson from './gallery.json';
import qualityJson from './quality.json';
import biogradJson from './biograd.json';
import locationJson from './location.json';
import constructionJson from './construction.json';
import drawingsJson from './drawings.json';
import { biogradSchema, constructionSchema, drawingsSchema, faqSchema, gallerySchema, locationSchema, qualitySchema, siteSchema, unitsSchema } from './schema';

export const site = siteSchema.parse(siteJson);
export const units = unitsSchema.parse(unitsJson);
export const faq = faqSchema.parse(faqJson);
export const gallery = gallerySchema.parse(galleryJson);

export const quality = qualitySchema.parse(qualityJson);
export const biograd = biogradSchema.parse(biogradJson);
export const location = locationSchema.parse(locationJson);
export const drawings = drawingsSchema.parse(drawingsJson);
export const construction = constructionSchema.parse(constructionJson);

export const buildingBUnits = units.filter((u) => u.building === 'B');
export const buildingAUnits = units.filter((u) => u.building === 'A');
