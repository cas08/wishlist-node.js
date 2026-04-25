import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../config/env.js';
import { HttpError } from '../lib/httpError.js';
import { enrichOutputSchema, type EnrichOutput } from '../schemas/enrich.schema.js';

const FETCH_TIMEOUT_MS = 5000;
const MAX_BYTES = 512 * 1024;
const USER_AGENT =
  'Mozilla/5.0 (compatible; WishlistEnrichBot/1.0; +https://github.com/)';

function assertPublicUrl(raw: string): URL {
  // check на url
  const url = new URL(raw);

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new HttpError(400, 'Only http(s) URLs are allowed');
  }

  const host = url.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '0.0.0.0' || // сі інтерфейси
    host === '::1' || // IPv6
    host === '[::1]'
  ) {
    throw new HttpError(400, 'URL points to a non-public host');
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = ipv4.slice(1).map(Number) as [number, number, number, number];
    const isPrivate =
      a === 10 || // 10.0.0.0/8 - приватна
      a === 127 || // 127.0.0.0/8 - loopback
      (a === 172 && b >= 16 && b <= 31) || // 172.16.0.0/12 — приватна
      (a === 192 && b === 168) || // 192.168.0.0/16 - приватна (домашня мережа)
      (a === 169 && b === 254) || // 169.254.0.0/16 - link-local + AWS metadata
      a === 0; // 0.0.0.0/8 - нульова мережа
    if (isPrivate) throw new HttpError(400, 'URL points to a private IP');
  }

  if (host.startsWith('[') && (host.startsWith('[fc') || host.startsWith('[fd') || host.startsWith('[fe8'))) {
    throw new HttpError(400, 'URL points to a private IPv6 range');
  }

  return url;
}

async function fetchHtml(url: URL): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml',
      },
    });
  } catch (err) {
    clearTimeout(timer);
    const msg = err instanceof Error ? err.message : 'fetch failed';
    throw new HttpError(502, `Failed to fetch URL: ${msg}`);
  }
  clearTimeout(timer);

  if (!response.ok) {
    throw new HttpError(502, `Upstream returned ${response.status}`);
  }
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('html')) {
    throw new HttpError(415, `Expected HTML, got ${contentType || 'unknown'}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new HttpError(502, 'Empty response body');

  const decoder = new TextDecoder('utf-8', { fatal: false });
  let html = '';
  let bytes = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > MAX_BYTES) {
      await reader.cancel();
      break;
    }
    html += decoder.decode(value, { stream: true });
    if (html.includes('</head>')) {
      await reader.cancel();
      break;
    }
  }
  html += decoder.decode();
  return html;
}

interface PageMetadata {
  title: string | null;
  description: string | null;
  image: string | null;
  priceAmount: string | null;
  priceCurrency: string | null;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function extractMeta(html: string, names: string[]): string | null {
  const head = html.split('</head>')[0] ?? html;
  for (const name of names) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const patterns = [
      new RegExp(
        `<meta[^>]+(?:property|name)\\s*=\\s*["']${escaped}["'][^>]*content\\s*=\\s*["']([^"']+)["']`,
        'i',
      ),
      new RegExp(
        `<meta[^>]+content\\s*=\\s*["']([^"']+)["'][^>]*(?:property|name)\\s*=\\s*["']${escaped}["']`,
        'i',
      ),
    ];
    for (const re of patterns) {
      const match = head.match(re);
      if (match?.[1]) return decodeEntities(match[1].trim());
    }
  }
  return null;
}

function parseMetadata(html: string): PageMetadata {
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const rawTitle = titleMatch?.[1] ? decodeEntities(titleMatch[1].trim()) : null;

  return {
    title: extractMeta(html, ['og:title', 'twitter:title']) ?? rawTitle,
    description: extractMeta(html, [
      'og:description',
      'twitter:description',
      'description',
    ]),
    image: extractMeta(html, ['og:image', 'twitter:image']),
    priceAmount: extractMeta(html, [
      'og:price:amount',
      'product:price:amount',
      'twitter:data1',
    ]),
    priceCurrency: extractMeta(html, [
      'og:price:currency',
      'product:price:currency',
    ]),
  };
}

function resolveImageUrl(base: URL, image: string | null): string | null {
  if (!image) return null;
  try {
    return new URL(image, base).toString();
  } catch {
    return null;
  }
}

let cachedClient: GoogleGenAI | null = null;
function client(): GoogleGenAI {
  if (!env.GEMINI_API_KEY) {
    throw new HttpError(503, 'Enrichment is not configured (GEMINI_API_KEY missing)');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }
  return cachedClient;
}

const responseSchema = {
  type: Type.OBJECT,
  required: ['title', 'description', 'priceCents', 'currency', 'imageUrl'],
  properties: {
    title: { type: Type.STRING },
    description: { type: Type.STRING, nullable: true },
    priceCents: { type: Type.INTEGER, nullable: true },
    currency: { type: Type.STRING, nullable: true },
    imageUrl: { type: Type.STRING, nullable: true },
  },
};

function isOverloadedError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('UNAVAILABLE') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('"code":503') ||
    msg.includes('"code":429') ||
    msg.includes('overloaded') ||
    msg.includes('high demand')
  );
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function normalizeWithGemini(
  pageUrl: string,
  meta: PageMetadata,
): Promise<EnrichOutput> {
  const ai = client();
  const prompt = [
    'You are helping a user add a product/item to their wishlist.',
    'Given the raw page metadata below, return a clean, concise JSON object.',
    '',
    'Rules:',
    '- title: remove store names, promo text, SKU codes, marketing fluff. Keep the real product name in the original language, <= 120 chars.',
    '- description: one short sentence (<= 200 chars) describing the item. If no useful info, null.',
    '- priceCents: integer price in minor units (e.g. USD 19.99 -> 1999). null if unknown.',
    '- currency: 3-letter ISO 4217 uppercase (e.g. USD, EUR, UAH). null if unknown.',
    '- imageUrl: keep the provided imageUrl if it is an absolute URL, otherwise null.',
    '',
    `pageUrl: ${pageUrl}`,
    `rawTitle: ${meta.title ?? ''}`,
    `rawDescription: ${meta.description ?? ''}`,
    `rawPriceAmount: ${meta.priceAmount ?? ''}`,
    `rawPriceCurrency: ${meta.priceCurrency ?? ''}`,
    `rawImageUrl: ${meta.image ?? ''}`,
  ].join('\n');

  const backoffs = [300, 900];
  let lastErr: unknown;
  for (let attempt = 0; attempt <= backoffs.length; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: env.GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema,
          temperature: 0.2,
        },
      });
      const text = response.text;
      if (!text) throw new Error('empty response');
      const raw = JSON.parse(text);
      const parsed = enrichOutputSchema.safeParse(raw);
      if (!parsed.success) throw new Error('AI response failed validation');
      return parsed.data;
    } catch (err) {
      lastErr = err;
      if (attempt < backoffs.length && isOverloadedError(err)) {
        await sleep(backoffs[attempt]!);
        continue;
      }
      break;
    }
  }
  throw lastErr ?? new Error('Gemini request failed');
}

const CURRENCY_SYMBOL_MAP: Record<string, string> = {
  $: 'USD',
  '€': 'EUR',
  '£': 'GBP',
  '₴': 'UAH',
  '¥': 'JPY',
  '₽': 'RUB',
  '₹': 'INR',
  '₺': 'TRY',
  zł: 'PLN',
};

function detectCurrency(rawCurrency: string | null, rawAmount: string | null): string | null {
  if (rawCurrency) {
    const up = rawCurrency.trim().toUpperCase();
    if (/^[A-Z]{3}$/.test(up)) return up;
  }
  if (rawAmount) {
    for (const [sym, code] of Object.entries(CURRENCY_SYMBOL_MAP)) {
      if (rawAmount.includes(sym)) return code;
    }
  }
  return null;
}

function parsePriceCents(raw: string | null): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^\d.,]/g, '').replace(/\s/g, '');
  if (!cleaned) return null;
  let normalized = cleaned;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  if (lastComma !== -1 && lastDot === -1) {
    normalized = cleaned.replace(/,/g, '.');
  } else if (lastComma !== -1 && lastDot !== -1 && lastComma > lastDot) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else {
    normalized = cleaned.replace(/,/g, '');
  }
  const n = Number.parseFloat(normalized);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

function fallbackFromMetadata(meta: PageMetadata): EnrichOutput {
  const title = (meta.title ?? 'Untitled').slice(0, 200).trim();
  const description = meta.description ? meta.description.slice(0, 2000).trim() : null;
  return {
    title: title || 'Untitled',
    description,
    priceCents: parsePriceCents(meta.priceAmount),
    currency: detectCurrency(meta.priceCurrency, meta.priceAmount),
    imageUrl: meta.image,
  };
}

export async function enrichFromUrl(rawUrl: string): Promise<EnrichOutput> {
  const url = assertPublicUrl(rawUrl);
  const html = await fetchHtml(url);
  const meta = parseMetadata(html);
  meta.image = resolveImageUrl(url, meta.image);

  if (!meta.title && !meta.description && !meta.image) {
    throw new HttpError(
      422,
      'Could not extract metadata from the page. Enter details manually.',
    );
  }

  if (!env.GEMINI_API_KEY) {
    return { ...fallbackFromMetadata(meta), source: 'fallback' };
  }

  try {
    const ai = await normalizeWithGemini(url.toString(), meta);
    return { ...ai, source: 'ai' };
  } catch (err) {
    if (isOverloadedError(err)) {
      console.warn('[enrich] Gemini overloaded, falling back to raw metadata');
      return { ...fallbackFromMetadata(meta), source: 'fallback' };
    }
    const msg = err instanceof Error ? err.message : 'Gemini request failed';
    throw new HttpError(502, `AI enrichment failed: ${msg}`);
  }
}
