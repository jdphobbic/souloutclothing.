import { formatINR, PRODUCTS, type Product } from '../data/products';

export const TRUSTED_INSTAGRAM_URL = 'https://www.instagram.com/soulout_clothings';
export const TRUSTED_EMAIL = 'Souloutclothings@gmail.com';
export const ALLOWED_SIZES = ['S', 'M', 'L', 'XL'] as const;
export type AllowedSize = (typeof ALLOWED_SIZES)[number];

export const WISHLIST_STORAGE_KEY = 'soul_wishlist_v1';

const MAX_WISHLIST_ENTRIES = 40;
const MAX_RAW_STORAGE_BYTES = 16384;
const MAX_INQUIRY_LENGTH = 800;
const MAX_MAILTO_LENGTH = 1600;

interface SerializedEnvelope<T> {
  v: 1;
  data: T;
  sum: string;
}

// Authoritative truth map in whole INR rupees
const PRODUCT_MAP: ReadonlyMap<string, Product> = new Map(PRODUCTS.map((p) => [p.id, p]));

// In-memory fallback when localStorage is unavailable or blocked
let memoryWishlistFallback: string[] = [];

export function escapeHTML(input: string): string {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeText(input: unknown, maxLength = 200): string {
  if (typeof input !== 'string') return '';
  const cleaned = input.replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, ' ');
  return cleaned.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

export function sanitizeMultilineText(input: string, maxLength = MAX_INQUIRY_LENGTH): string {
  const cleaned = input
    .replace(/\r\n/g, '\n')
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, '')
    .trim();
  return cleaned.slice(0, maxLength);
}

export function isAllowedSize(value: unknown): value is AllowedSize {
  return typeof value === 'string' && (ALLOWED_SIZES as readonly string[]).includes(value);
}

export function getTrustedInstagramUrl(candidate: string): string {
  return candidate === TRUSTED_INSTAGRAM_URL ? candidate : TRUSTED_INSTAGRAM_URL;
}

export function getTrustedEmail(candidate: string): string {
  return candidate === TRUSTED_EMAIL ? candidate : TRUSTED_EMAIL;
}

function computeChecksum(payload: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function loadWishlistFromStorage(): string[] {
  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [...memoryWishlistFallback];
    if (raw.length > MAX_RAW_STORAGE_BYTES) {
      window.localStorage.removeItem(WISHLIST_STORAGE_KEY);
      return [];
    }

    const parsed = JSON.parse(raw) as Partial<SerializedEnvelope<unknown>>;
    if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.data) || typeof parsed.sum !== 'string') {
      window.localStorage.removeItem(WISHLIST_STORAGE_KEY);
      return [];
    }
    const payload = JSON.stringify(parsed.data);
    if (parsed.sum !== computeChecksum(`soul_wish_v1:${payload}`)) {
      window.localStorage.removeItem(WISHLIST_STORAGE_KEY);
      return [];
    }

    const seen = new Set<string>();
    const safe: string[] = [];
    for (const candidate of parsed.data.slice(0, MAX_WISHLIST_ENTRIES)) {
      const id = sanitizeText(candidate, 64);
      if (PRODUCT_MAP.has(id) && !seen.has(id)) {
        seen.add(id);
        safe.push(id);
      }
    }
    memoryWishlistFallback = safe;
    return safe;
  } catch {
    return [...memoryWishlistFallback];
  }
}

export function saveWishlistToStorage(ids: string[]): void {
  const seen = new Set<string>();
  const safe: string[] = [];
  for (const id of ids) {
    if (PRODUCT_MAP.has(id) && !seen.has(id)) {
      seen.add(id);
      safe.push(id);
      if (safe.length >= MAX_WISHLIST_ENTRIES) break;
    }
  }
  memoryWishlistFallback = safe;

  try {
    const payload = JSON.stringify(safe);
    const envelope: SerializedEnvelope<string[]> = {
      v: 1,
      data: safe,
      sum: computeChecksum(`soul_wish_v1:${payload}`),
    };
    window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(envelope));
  } catch {
    // Gracefully stay in-memory when storage quota or private mode blocks writes
  }
}

export function buildSafeInquirySummary(product: Product, rawSize: string): string {
  const truth = PRODUCT_MAP.get(product.id) ?? product;
  const title = sanitizeText(truth.title, 80);
  const color = sanitizeText(truth.colorway, 40);
  const size = isAllowedSize(rawSize) ? rawSize : 'L';
  const price = formatINR(truth.price);

  const raw = [
    `Hi Soul Clothing, I'd like to inquire about:`,
    '',
    `${title} (${color}, Size ${size}) — ${price}`,
    '',
    'Please let me know when this piece is available. Thank you!',
  ].join('\n');

  return sanitizeMultilineText(raw, MAX_INQUIRY_LENGTH);
}

export function buildSafeInquiryMailtoUrl(product: Product, rawSize: string): string {
  const recipient = getTrustedEmail(TRUSTED_EMAIL);
  const truth = PRODUCT_MAP.get(product.id) ?? product;
  const title = sanitizeText(truth.title, 80);
  const size = isAllowedSize(rawSize) ? rawSize : 'L';
  const subject = sanitizeText(`Inquiry: ${title} (${size})`, 120);
  const body = buildSafeInquirySummary(truth, size);

  const prefix = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=`;
  const maxBodyLen = Math.max(150, MAX_MAILTO_LENGTH - prefix.length);
  const encodedBody = encodeURIComponent(body).slice(0, maxBodyLen);
  return `${prefix}${encodedBody}`;
}

export async function copyTextSafely(rawText: string): Promise<boolean> {
  const safeText = sanitizeMultilineText(rawText, MAX_INQUIRY_LENGTH);

  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(safeText);
      return true;
    }
  } catch {
    // Fall through to legacy textarea fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = safeText;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
