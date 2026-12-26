import { useRef, useState, type TouchEvent } from 'react';
import { Check, ExternalLink, Instagram, Mail, Minus, Plus, Trash2, X } from 'lucide-react';
import { BRAND_INFO, formatINR, FREE_SHIPPING_THRESHOLD } from '../data/products';
import { useFocusTrap } from '../hooks/useFocusTrap';
import {
  buildSafeMailtoUrl,
  buildSafeOrderSummary,
  computeAuthoritativeSubtotal,
  copyTextSafely,
  getTrustedInstagramUrl,
  type AllowedSize,
  type SafeCartItem,
} from '../utils/security';
import { GarmentPreview } from './GarmentPreview';

export type CartItem = SafeCartItem;

interface CartDrawerProps {
  open: boolean;
  items: SafeCartItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, size: AllowedSize, delta: number) => void;
  onRemoveItem: (productId: string, size: AllowedSize) => void;
  onClearCart: () => void;
}

function EmptyTeeIllustration() {
  return (
    <svg
      viewBox="0 0 120 120"
      className="w-24 h-24 text-[#cfd4da] mb-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M56 18 C56 12, 64 12, 64 18 C64 22, 60 23, 60 27" />
      <path d="M40 36 L60 27 L80 36" />
      <path
        d="M42 36 L22 46 L10 68 L28 76 L34 62 L34 102 L86 102 L86 62 L92 76 L110 68 L98 46 L78 36 C71 45, 49 45, 42 36 Z"
        fill="#f3f4f6"
      />
      <line x1="34" y1="94" x2="86" y2="94" strokeDasharray="3 3" />
    </svg>
  );
}

interface SwipeableCartRowProps {
  item: SafeCartItem;
  onUpdateQty: (productId: string, size: AllowedSize, delta: number) => void;
  onRemoveItem: (productId: string, size: AllowedSize) => void;
}

function SwipeableCartRow({ item, onUpdateQty, onRemoveItem }: SwipeableCartRowProps) {
  const startXRef = useRef<number | null>(null);
  const [offsetX, setOffsetX] = useState(0);

  const handleTouchStart = (e: TouchEvent<HTMLLIElement>) => {
    startXRef.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: TouchEvent<HTMLLIElement>) => {
    if (startXRef.current === null) return;
    const dx = e.touches[0].clientX - startXRef.current;
    if (dx < 0) {
      setOffsetX(Math.max(-92, dx));
    } else {
      setOffsetX(0);
    }
  };

  const handleTouchEnd = () => {
    if (offsetX < -68) {
      onRemoveItem(item.product.id, item.size);
    }
    setOffsetX(0);
    startXRef.current = null;
  };

  return (
    <li
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative overflow-hidden rounded-lg"
    >
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 w-24 bg-[#b91c1c] text-white flex items-center justify-center text-xs font-medium rounded-r-lg"
      >
        Remove
      </div>

      <div
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: startXRef.current === null ? 'transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none',
        }}
        className="relative bg-white hover:bg-[#fafafa] transition-colors py-4 px-2 -mx-2 flex gap-3.5 items-start"
      >
        <div className="w-[74px] h-[94px] rounded-lg overflow-hidden bg-[#f2f4f6] ring-1 ring-inset ring-black/5 shrink-0">
          {item.product.image ? (
            <img
              src={item.product.image}
              width={item.product.imageWidth}
              height={item.product.imageHeight}
              loading="lazy"
              decoding="async"
              alt={item.product.title}
              className="w-full h-full object-cover"
            />
          ) : item.product.svgKind ? (
            <GarmentPreview kind={item.product.svgKind} title={item.product.title} />
          ) : null}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#111315] leading-snug truncate">
              {item.product.title}
            </h3>
            <button
              type="button"
              onClick={() => onRemoveItem(item.product.id, item.size)}
              className="text-[#8a9099] hover:text-[#111315] p-1 transition-colors cursor-pointer"
              aria-label={`Remove ${item.product.title} size ${item.size}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-[#6d737c] mt-0.5 flex items-center gap-1.5">
            <span
              className="w-2 h-2 rounded-full border border-black/15 inline-block shrink-0"
              style={{ backgroundColor: item.product.swatchHex }}
              aria-hidden="true"
            />
            <span>
              {item.product.colorway} · Size {item.size}
            </span>
          </p>

          <div className="mt-3 flex items-center justify-between">
            <div className="inline-flex items-center border border-[#dfe2e6] rounded-full bg-white">
              <button
                type="button"
                onClick={() => onUpdateQty(item.product.id, item.size, -1)}
                className="p-1.5 text-[#4c5158] hover:text-[#111315] active:scale-90 transition-transform cursor-pointer"
                aria-label={`Decrease quantity of ${item.product.title}`}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span
                key={item.quantity}
                className="px-2.5 text-xs font-semibold tabular-nums text-[#111315] animate-cart-bump inline-block"
              >
                {item.quantity}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQty(item.product.id, item.size, 1)}
                disabled={item.quantity >= 99}
                className="p-1.5 text-[#4c5158] hover:text-[#111315] active:scale-90 disabled:opacity-40 transition-transform cursor-pointer"
                aria-label={`Increase quantity of ${item.product.title}`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <span className="text-sm font-semibold text-[#111315] tabular-nums">
              {formatINR(item.product.price * item.quantity)}
            </span>
          </div>
        </div>
      </div>
    </li>
  );
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const drawerRef = useRef<HTMLElement | null>(null);
  const [copiedOrder, setCopiedOrder] = useState(false);

  useFocusTrap(open, drawerRef, onClose);

  if (!open) return null;

  const subtotal = computeAuthoritativeSubtotal(items);
  const totalCount = items.reduce((acc, i) => acc + i.quantity, 0);
  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const shipProgressPct = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  const instagramHref = getTrustedInstagramUrl(BRAND_INFO.instagramUrl);
  const mailtoHref = buildSafeMailtoUrl(items);

  const handleInstagramCheckout = async () => {
    const summary = buildSafeOrderSummary(items);
    const copied = await copyTextSafely(summary);
    if (copied) {
      setCopiedOrder(true);
      window.setTimeout(() => setCopiedOrder(false), 4500);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
      aria-live="polite"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-black/35 cursor-pointer"
        aria-label="Close shopping bag overlay"
        tabIndex={-1}
      />

      <aside
        ref={drawerRef}
        tabIndex={-1}
        className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl animate-slide-in-right outline-none"
      >
        <div className="px-5 py-4 border-b border-[#e8eaed] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h2
              style={{ fontFamily: 'var(--font-display)' }}
              className="text-2xl font-bold tracking-[0.04em] text-[#111315]"
            >
              YOUR BAG
            </h2>
            <span className="text-xs text-[#6d737c] tabular-nums">
              ({totalCount} {totalCount === 1 ? 'item' : 'items'})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-[#4c5158] hover:text-[#111315] hover:bg-[#f2f4f6] transition-colors cursor-pointer"
            aria-label="Close shopping bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping hairline progress (₹1,999 threshold) */}
        {items.length > 0 && (
          <div className="px-5 py-3 border-b border-[#f0f2f4] bg-[#fafafa]">
            <div className="flex items-center justify-between text-xs mb-1.5">
              {remainingForFreeShip > 0 ? (
                <span className="text-[#4c5158]">
                  Add{' '}
                  <strong className="font-semibold text-[#111315] tabular-nums">
                    {formatINR(remainingForFreeShip)}
                  </strong>{' '}
                  more for free shipping
                </span>
              ) : (
                <span className="text-[#1f5132] font-medium">
                  Free shipping unlocked
                </span>
              )}
              <span className="text-[11px] text-[#6d737c] tabular-nums">
                {formatINR(subtotal)} / {formatINR(FREE_SHIPPING_THRESHOLD)}
              </span>
            </div>
            <div className="h-[2px] w-full bg-[#e2e5e9] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  remainingForFreeShip === 0 ? 'bg-[#1f5132]' : 'bg-[#111315]'
                }`}
                style={{ width: `${shipProgressPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-2">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <EmptyTeeIllustration />
              <p className="text-base font-semibold text-[#111315]">Your bag is empty</p>
              <p className="text-sm text-[#6d737c] mt-1 max-w-[240px]">
                Add pieces from the Soul Clothing drop to check out via Instagram or email.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 px-6 py-2.5 rounded-full bg-[#111315] text-white text-xs font-medium hover:bg-[#262a30] transition-colors cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#eef0f2]">
              {items.map((item) => (
                <SwipeableCartRow
                  key={`${item.product.id}-${item.size}`}
                  item={item}
                  onUpdateQty={onUpdateQty}
                  onRemoveItem={onRemoveItem}
                />
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#e8eaed] p-5 bg-[#fafafa] space-y-3 shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#4c5158]">Subtotal</span>
              <span className="text-lg font-bold text-[#111315] tabular-nums">
                {formatINR(subtotal)}
              </span>
            </div>
            <p className="text-xs text-[#6d737c]">
              Swipe left on mobile items to remove. Final delivery confirmed via Instagram DM or email.
            </p>

            <a
              href={instagramHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleInstagramCheckout}
              aria-label={`Checkout via Instagram (${BRAND_INFO.instagramHandle}), copies order summary in INR and opens in new tab`}
              className="group w-full inline-flex items-center justify-center gap-2 bg-[#111315] hover:bg-[#262a30] text-white text-sm font-medium py-3 px-4 rounded-full transition-colors whitespace-nowrap"
            >
              <Instagram className="w-4 h-4" aria-hidden="true" />
              <span>Checkout via Instagram</span>
              <ExternalLink
                className="w-3.5 h-3.5 opacity-75 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>

            <a
              href={mailtoHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Checkout via email to ${BRAND_INFO.email}, opens in mail client or new tab`}
              className="group w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-[#f2f4f6] text-[#111315] border border-[#d6dae0] text-sm font-medium py-3 px-4 rounded-full transition-colors whitespace-nowrap"
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
              <span>Checkout via Email</span>
              <ExternalLink
                className="w-3.5 h-3.5 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>

            {copiedOrder && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center gap-2 text-xs text-[#1f5132] bg-[#edf6ef] border border-[#cfe5d4] rounded-lg px-3 py-2"
              >
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Order summary copied — paste it in your DM to {BRAND_INFO.instagramHandle}.</span>
              </div>
            )}

            <button
              type="button"
              onClick={onClearCart}
              className="w-full text-xs text-[#6d737c] hover:text-[#111315] py-1 transition-colors cursor-pointer"
            >
              Clear bag
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
