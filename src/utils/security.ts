import { formatINR, PRODUCTS, type Product } from '../data/products';

export const TRUSTED_INSTAGRAM_URL = 'https://www.instagram.com/soulout_clothings';
export const TRUSTED_EMAIL = 'Souloutclothings@gmail.com';
export const ALLOWED_SIZES = ['S', 'M', 'L', 'XL'] as const;
export type AllowedSize = (typeof ALLOWED_SIZES)[number];

export const CART_STORAGE_KEY = 'soul_cart_v2';
const MAX_CART_ENTRIES = 40;
const MAX_RAW_CART_BYTES = 16384;
const MAX_ITEM_QTY = 99;
const MAX_ORDER_SUMMARY_LENGTH = 1200;
const MAX_MAILTO_LENGTH = 1800;

export interface SafeCartItem {
  product: Product;
  size: AllowedSize;
  quantity: number;
}

interface SerializedCartEntry {
  id: string;
  size: AllowedSize;
  quantity: number;
}

interface SerializedCartEnvelope {
  v: 2;
  items: SerializedCartEntry[];
  sum: string;
}

// Authoritative truth map in whole INR rupees (never trust localStorage prices)
const PRODUCT_MAP: ReadonlyMap<string, Product> = new Map(PRODUCTS.map((p) => [p.id, p]));

// In-memory fallback when localStorage is unavailable or blocked
let memoryCartFallback: SerializedCartEntry[] = [];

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

export function sanitizeMultilineText(input: string, maxLength = MAX_ORDER_SUMMARY_LENGTH): string {
  const cleaned = input
    .replace(/\r\n/g, '\n')
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, '')
    .trim();
  return cleaned.slice(0, maxLength);
}

export function isAllowedSize(value: unknown): value is AllowedSize {
  return typeof value === 'string' && (ALLOWED_SIZES as readonly string[]).includes(value);
}

export function clampQuantity(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || !Number.isInteger(num)) return 1;
  return Math.min(MAX_ITEM_QTY, Math.max(1, num));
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

function hydrateEntries(rawEntries: unknown): SafeCartItem[] {
  if (!Array.isArray(rawEntries)) return [];
  const merged = new Map<string, SafeCartItem>();

  for (let i = 0; i < Math.min(rawEntries.length, MAX_CART_ENTRIES); i++) {
    const entry = rawEntries[i];
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;

    const id = sanitizeText(obj.id, 64);
    const product = PRODUCT_MAP.get(id);
    if (!product) continue;

    if (!isAllowedSize(obj.size)) continue;
    if (typeof obj.quantity !== 'number' || !Number.isInteger(obj.quantity) || obj.quantity < 1) {
      continue;
    }

    const quantity = Math.min(MAX_ITEM_QTY, obj.quantity);
    const key = `${product.id}::${obj.size}`;
    const existing = merged.get(key);
    if (existing) {
      existing.quantity = Math.min(MAX_ITEM_QTY, existing.quantity + quantity);
    } else {
      merged.set(key, {
        product,
        size: obj.size,
        quantity,
      });
    }
  }

  return Array.from(merged.values());
}

export function loadCartFromStorage(): SafeCartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) {
      return hydrateEntries(memoryCartFallback);
    }
    if (raw.length > MAX_RAW_CART_BYTES) {
      window.localStorage.removeItem(CART_STORAGE_KEY);
      return [];
    }

    const parsed = JSON.parse(raw) as Partial<SerializedCartEnvelope>;
    if (
      !parsed ||
      parsed.v !== 2 ||
      !Array.isArray(parsed.items) ||
      typeof parsed.sum !== 'string'
    ) {
      window.localStorage.removeItem(CART_STORAGE_KEY);
      return [];
    }

    const itemsPayload = JSON.stringify(parsed.items);
    const expectedSum = computeChecksum(`soul_v2:${itemsPayload}`);
    if (parsed.sum !== expectedSum) {
      window.localStorage.removeItem(CART_STORAGE_KEY);
      return [];
    }

    const hydrated = hydrateEntries(parsed.items);
    memoryCartFallback = hydrated.map((item) => ({
      id: item.product.id,
      size: item.size,
      quantity: item.quantity,
    }));
    return hydrated;
  } catch {
    return hydrateEntries(memoryCartFallback);
  }
}

export function saveCartToStorage(items: SafeCartItem[]): void {
  const safeItems: SerializedCartEntry[] = items
    .filter((i) => PRODUCT_MAP.has(i.product.id) && isAllowedSize(i.size))
    .slice(0, MAX_CART_ENTRIES)
    .map((i) => ({
      id: i.product.id,
      size: i.size,
      quantity: clampQuantity(i.quantity),
    }));

  memoryCartFallback = safeItems;

  try {
    const itemsPayload = JSON.stringify(safeItems);
    const envelope: SerializedCartEnvelope = {
      v: 2,
      items: safeItems,
      sum: computeChecksum(`soul_v2:${itemsPayload}`),
    };
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(envelope));
  } catch {
    // Gracefully stay in-memory when storage quota or private mode blocks writes
  }
}

export function computeAuthoritativeSubtotal(items: SafeCartItem[]): number {
  let total = 0;
  for (const item of items) {
    const truth = PRODUCT_MAP.get(item.product.id);
    if (!truth) continue;
    total += truth.price * clampQuantity(item.quantity);
  }
  return Math.max(0, Math.round(total));
}

export function buildSafeOrderSummary(items: SafeCartItem[]): string {
  const subtotal = computeAuthoritativeSubtotal(items);
  const lines = items
    .map((item) => {
      const truth = PRODUCT_MAP.get(item.product.id);
      if (!truth) return '';
      const qty = clampQuantity(item.quantity);
      const title = sanitizeText(truth.title, 80);
      const color = sanitizeText(truth.colorway, 40);
      const size = isAllowedSize(item.size) ? item.size : 'L';
      return `- ${title} (${color}, Size ${size}) x${qty} = ${formatINR(truth.price * qty)}`;
    })
    .filter(Boolean);

  const raw = [
    'Hi Soul Clothing, I would like to place an order:',
    '',
    ...lines,
    '',
    `Total: ${formatINR(subtotal)}`,
    '',
    'Please confirm payment and delivery details. Thank you!',
  ].join('\n');

  return sanitizeMultilineText(raw, MAX_ORDER_SUMMARY_LENGTH);
}

export function buildSafeMailtoUrl(items: SafeCartItem[]): string {
  const recipient = getTrustedEmail(TRUSTED_EMAIL);
  const subtotal = computeAuthoritativeSubtotal(items);
  const subject = sanitizeText(`Soul Clothing Order — ${formatINR(subtotal)}`, 120);
  const summary = buildSafeOrderSummary(items);

  const prefix = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=`;
  const maxBodyEncodedLen = Math.max(200, MAX_MAILTO_LENGTH - prefix.length);

  let bodyText = summary;
  let encodedBody = encodeURIComponent(bodyText);
  if (encodedBody.length > maxBodyEncodedLen) {
    while (bodyText.length > 40 && encodedBody.length > maxBodyEncodedLen - 24) {
      bodyText = bodyText.slice(0, Math.floor(bodyText.length * 0.85));
      encodedBody = encodeURIComponent(`${bodyText}\n...(truncated)`);
    }
  }

  return `${prefix}${encodedBody}`;
}

export async function copyTextSafely(rawText: string): Promise<boolean> {
  const safeText = sanitizeMultilineText(rawText, MAX_ORDER_SUMMARY_LENGTH);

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
