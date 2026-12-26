import {
  BUNDLE_DISCOUNT_AMOUNT,
  BUNDLE_MIN_TEES,
  formatINR,
  isTeeCategory,
  PRODUCTS,
  type Product,
} from '../data/products';

export const TRUSTED_INSTAGRAM_URL = 'https://www.instagram.com/soulout_clothings';
export const TRUSTED_EMAIL = 'Souloutclothings@gmail.com';
export const ALLOWED_SIZES = ['S', 'M', 'L', 'XL'] as const;
export type AllowedSize = (typeof ALLOWED_SIZES)[number];
export type PaymentMethod = 'UPI' | 'COD';

export const CART_STORAGE_KEY = 'soul_cart_v2';
export const WISHLIST_STORAGE_KEY = 'soul_wishlist_v1';
export const ADDRESS_STORAGE_KEY = 'soul_address_v1';
export const ORDERS_STORAGE_KEY = 'soul_orders_v1';

const MAX_CART_ENTRIES = 40;
const MAX_WISHLIST_ENTRIES = 40;
const MAX_SAVED_ORDERS = 15;
const MAX_RAW_CART_BYTES = 16384;
const MAX_RAW_STORAGE_BYTES = 24576;
const MAX_ITEM_QTY = 99;
const MAX_ORDER_SUMMARY_LENGTH = 1500;
const MAX_MAILTO_LENGTH = 1950;

export interface SafeCartItem {
  product: Product;
  size: AllowedSize;
  quantity: number;
}

export interface CartPricing {
  subtotal: number;
  bundleDiscount: number;
  total: number;
  teeCount: number;
  teesNeededForBundle: number;
}

export interface ShippingAddress {
  name: string;
  phone: string;
  addressLine: string;
  city: string;
  pincode: string;
  paymentMethod: PaymentMethod;
}

export interface AddressValidationResult {
  valid: boolean;
  sanitized: ShippingAddress;
  errors: Partial<Record<keyof ShippingAddress, string>>;
}

export interface SavedOrderRecord {
  orderId: string;
  createdAt: string;
  itemCount: number;
  subtotal: number;
  bundleDiscount: number;
  total: number;
  paymentMethod: PaymentMethod;
  summary: string;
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

interface SerializedEnvelope<T> {
  v: 1;
  data: T;
  sum: string;
}

// Authoritative truth map in whole INR rupees (never trust localStorage prices)
const PRODUCT_MAP: ReadonlyMap<string, Product> = new Map(PRODUCTS.map((p) => [p.id, p]));

// In-memory fallbacks when localStorage is unavailable or blocked
let memoryCartFallback: SerializedCartEntry[] = [];
let memoryWishlistFallback: string[] = [];
let memoryAddressFallback: ShippingAddress | null = null;
let memoryOrdersFallback: SavedOrderRecord[] = [];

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

export function isAllowedPaymentMethod(value: unknown): value is PaymentMethod {
  return value === 'UPI' || value === 'COD';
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

export function loadWishlistFromStorage(): string[] {
  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [...memoryWishlistFallback];
    if (raw.length > MAX_RAW_CART_BYTES) {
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
    // Gracefully stay in-memory
  }
}

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits.slice(0, 10);
}

export function validateShippingAddress(raw: ShippingAddress): AddressValidationResult {
  const sanitized: ShippingAddress = {
    name: sanitizeText(raw.name, 80),
    phone: normalizeIndianPhone(sanitizeText(raw.phone, 20)),
    addressLine: sanitizeText(raw.addressLine, 200),
    city: sanitizeText(raw.city, 60),
    pincode: sanitizeText(raw.pincode, 12).replace(/\D/g, '').slice(0, 6),
    paymentMethod: isAllowedPaymentMethod(raw.paymentMethod) ? raw.paymentMethod : 'UPI',
  };

  const errors: Partial<Record<keyof ShippingAddress, string>> = {};
  if (sanitized.name.length < 2) {
    errors.name = 'Enter your full name';
  }
  if (!/^[6-9]\d{9}$/.test(sanitized.phone)) {
    errors.phone = 'Enter a valid 10-digit Indian mobile number';
  }
  if (sanitized.addressLine.length < 8) {
    errors.addressLine = 'Enter house/flat, street, and landmark';
  }
  if (sanitized.city.length < 2) {
    errors.city = 'Enter your city & state';
  }
  if (!/^[1-9]\d{5}$/.test(sanitized.pincode)) {
    errors.pincode = 'Enter a valid 6-digit pincode';
  }

  return {
    valid: Object.keys(errors).length === 0,
    sanitized,
    errors,
  };
}

export function loadAddressFromStorage(): ShippingAddress | null {
  try {
    const raw = window.localStorage.getItem(ADDRESS_STORAGE_KEY);
    if (!raw) return memoryAddressFallback;
    if (raw.length > 2048) {
      window.localStorage.removeItem(ADDRESS_STORAGE_KEY);
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<SerializedEnvelope<Partial<ShippingAddress>>>;
    if (!parsed || parsed.v !== 1 || !parsed.data || typeof parsed.sum !== 'string') {
      window.localStorage.removeItem(ADDRESS_STORAGE_KEY);
      return null;
    }
    const payload = JSON.stringify(parsed.data);
    if (parsed.sum !== computeChecksum(`soul_addr_v1:${payload}`)) {
      window.localStorage.removeItem(ADDRESS_STORAGE_KEY);
      return null;
    }
    const candidate: ShippingAddress = {
      name: sanitizeText(parsed.data.name, 80),
      phone: normalizeIndianPhone(sanitizeText(parsed.data.phone, 20)),
      addressLine: sanitizeText(parsed.data.addressLine, 200),
      city: sanitizeText(parsed.data.city, 60),
      pincode: sanitizeText(parsed.data.pincode, 12).replace(/\D/g, '').slice(0, 6),
      paymentMethod: isAllowedPaymentMethod(parsed.data.paymentMethod)
        ? parsed.data.paymentMethod
        : 'UPI',
    };
    memoryAddressFallback = candidate;
    return candidate;
  } catch {
    return memoryAddressFallback;
  }
}

export function saveAddressToStorage(address: ShippingAddress): void {
  const safe = validateShippingAddress(address).sanitized;
  memoryAddressFallback = safe;
  try {
    const payload = JSON.stringify(safe);
    const envelope: SerializedEnvelope<ShippingAddress> = {
      v: 1,
      data: safe,
      sum: computeChecksum(`soul_addr_v1:${payload}`),
    };
    window.localStorage.setItem(ADDRESS_STORAGE_KEY, JSON.stringify(envelope));
  } catch {
    // Gracefully stay in-memory
  }
}

export function generateOrderId(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  try {
    const bytes = new Uint8Array(5);
    window.crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length; i++) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
  } catch {
    for (let i = 0; i < 5; i++) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return `SL-${suffix}`;
}

export function loadOrdersFromStorage(): SavedOrderRecord[] {
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [...memoryOrdersFallback];
    if (raw.length > MAX_RAW_STORAGE_BYTES) {
      window.localStorage.removeItem(ORDERS_STORAGE_KEY);
      return [];
    }
    const parsed = JSON.parse(raw) as Partial<SerializedEnvelope<unknown>>;
    if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.data) || typeof parsed.sum !== 'string') {
      window.localStorage.removeItem(ORDERS_STORAGE_KEY);
      return [];
    }
    const payload = JSON.stringify(parsed.data);
    if (parsed.sum !== computeChecksum(`soul_orders_v1:${payload}`)) {
      window.localStorage.removeItem(ORDERS_STORAGE_KEY);
      return [];
    }
    const safe: SavedOrderRecord[] = [];
    for (const row of parsed.data.slice(0, MAX_SAVED_ORDERS)) {
      if (!row || typeof row !== 'object') continue;
      const obj = row as Record<string, unknown>;
      const orderId = sanitizeText(obj.orderId, 20);
      if (!/^SL-[A-Z0-9]{5}$/.test(orderId)) continue;
      const total = typeof obj.total === 'number' && Number.isFinite(obj.total) ? Math.max(0, Math.round(obj.total)) : 0;
      const subtotal = typeof obj.subtotal === 'number' && Number.isFinite(obj.subtotal) ? Math.max(0, Math.round(obj.subtotal)) : 0;
      const bundleDiscount =
        typeof obj.bundleDiscount === 'number' && Number.isFinite(obj.bundleDiscount)
          ? Math.max(0, Math.round(obj.bundleDiscount))
          : 0;
      const itemCount =
        typeof obj.itemCount === 'number' && Number.isInteger(obj.itemCount) && obj.itemCount >= 1
          ? Math.min(999, obj.itemCount)
          : 1;
      safe.push({
        orderId,
        createdAt: sanitizeText(obj.createdAt, 40),
        itemCount,
        subtotal,
        bundleDiscount,
        total,
        paymentMethod: isAllowedPaymentMethod(obj.paymentMethod) ? obj.paymentMethod : 'UPI',
        summary: sanitizeMultilineText(typeof obj.summary === 'string' ? obj.summary : '', 900),
      });
    }
    memoryOrdersFallback = safe;
    return safe;
  } catch {
    return [...memoryOrdersFallback];
  }
}

export function saveOrderToHistory(record: SavedOrderRecord): void {
  const existing = loadOrdersFromStorage();
  const next = [record, ...existing.filter((r) => r.orderId !== record.orderId)].slice(
    0,
    MAX_SAVED_ORDERS
  );
  memoryOrdersFallback = next;
  try {
    const payload = JSON.stringify(next);
    const envelope: SerializedEnvelope<SavedOrderRecord[]> = {
      v: 1,
      data: next,
      sum: computeChecksum(`soul_orders_v1:${payload}`),
    };
    window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(envelope));
  } catch {
    // Gracefully stay in-memory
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

export function computeCartPricing(items: SafeCartItem[]): CartPricing {
  let subtotal = 0;
  let teeCount = 0;

  for (const item of items) {
    const truth = PRODUCT_MAP.get(item.product.id);
    if (!truth) continue;
    const qty = clampQuantity(item.quantity);
    subtotal += truth.price * qty;
    if (isTeeCategory(truth.category)) {
      teeCount += qty;
    }
  }

  subtotal = Math.max(0, Math.round(subtotal));
  const bundleDiscount = teeCount >= BUNDLE_MIN_TEES ? BUNDLE_DISCOUNT_AMOUNT : 0;
  const total = Math.max(0, subtotal - bundleDiscount);
  const teesNeededForBundle = Math.max(0, BUNDLE_MIN_TEES - teeCount);

  return { subtotal, bundleDiscount, total, teeCount, teesNeededForBundle };
}

export function buildSafeOrderSummary(
  items: SafeCartItem[],
  options?: { address?: ShippingAddress; orderId?: string }
): string {
  const pricing = computeCartPricing(items);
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

  const header = options?.orderId
    ? `Hi Soul Clothing, order request (${sanitizeText(options.orderId, 20)}):`
    : 'Hi Soul Clothing, I would like to place an order:';

  const parts: string[] = [header, '', ...lines, '', `Subtotal: ${formatINR(pricing.subtotal)}`];

  if (pricing.bundleDiscount > 0) {
    parts.push(`Bundle Discount (2+ Tees): -${formatINR(pricing.bundleDiscount)}`);
  }

  parts.push(`Total: ${formatINR(pricing.total)}`);

  if (options?.address) {
    const safeAddr = validateShippingAddress(options.address).sanitized;
    parts.push(
      '',
      'Delivery Details:',
      `Name: ${safeAddr.name}`,
      `Phone: ${safeAddr.phone}`,
      `Address: ${safeAddr.addressLine}`,
      `City: ${safeAddr.city} - ${safeAddr.pincode}`,
      `Payment Preference: ${safeAddr.paymentMethod === 'COD' ? 'Cash on Delivery (COD)' : 'UPI'}`
    );
  }

  parts.push('', 'Please confirm availability and dispatch timeline. Thank you!');

  return sanitizeMultilineText(parts.join('\n'), MAX_ORDER_SUMMARY_LENGTH);
}

export function buildSafeMailtoUrl(
  items: SafeCartItem[],
  options?: { address?: ShippingAddress; orderId?: string }
): string {
  const recipient = getTrustedEmail(TRUSTED_EMAIL);
  const pricing = computeCartPricing(items);
  const subjectPrefix = options?.orderId
    ? `Soul Clothing Order ${sanitizeText(options.orderId, 20)}`
    : 'Soul Clothing Order';
  const subject = sanitizeText(`${subjectPrefix} — ${formatINR(pricing.total)}`, 120);
  const summary = buildSafeOrderSummary(items, options);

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
