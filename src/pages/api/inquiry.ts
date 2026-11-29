// Jedina stranica koja radi na zahtjev (sve ostalo je statično).
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { SITE_URL } from '../../config';
import { handleInquiry, type InquiryEnv } from '../../lib/inquiry/handler';

export const prerender = false;

export const ALL: APIRoute = ({ request }) => {
  const e = env as unknown as Partial<InquiryEnv>;
  return handleInquiry(request, { ...e, SITE_URL: e.SITE_URL ?? SITE_URL });
};
