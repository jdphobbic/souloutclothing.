import { useEffect, useRef, useState, type FormEvent, type TouchEvent } from 'react';
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Instagram,
  Mail,
  Minus,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  BRAND_INFO,
  BUNDLE_DISCOUNT_AMOUNT,
  formatINR,
  FREE_SHIPPING_THRESHOLD,
} from '../data/products';
import { useFocusTrap } from '../hooks/useFocusTrap';
import {
  buildSafeMailtoUrl,
  buildSafeOrderSummary,
  computeCartPricing,
  copyTextSafely,
  generateOrderId,
  getTrustedInstagramUrl,
  loadAddressFromStorage,
  saveAddressToStorage,
  saveOrderToHistory,
  validateShippingAddress,
  type AllowedSize,
  type PaymentMethod,
  type SafeCartItem,
  type ShippingAddress,
} from '../utils/security';

export type CartItem = SafeCartItem;

interface CartDrawerProps {
  open: boolean;
  items: SafeCartItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, size: AllowedSize, delta: number) => void;
  onRemoveItem: (productId: string, size: AllowedSize) => void;
  onClearCart: () => void;
}

const DEFAULT_ADDRESS: ShippingAddress = {
  name: '',
  phone: '',
  addressLine: '',
  city: '',
  pincode: '',
  paymentMethod: 'UPI',
};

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
          transition:
            startXRef.current === null ? 'transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none',
        }}
        className="relative bg-white hover:bg-[#fafafa] transition-colors py-4 px-2 -mx-2 flex gap-3.5 items-start"
      >
        <div className="w-[74px] h-[98px] rounded-lg overflow-hidden bg-[#e2e5ea] ring-1 ring-inset ring-black/5 shrink-0">
          <img
            src={item.product.image}
            width={item.product.imageWidth}
            height={item.product.imageHeight}
            loading="lazy"
            decoding="async"
            alt={item.product.title}
            className="w-full h-full object-cover"
          />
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
  const [step, setStep] = useState<'bag' | 'checkout' | 'ready'>('bag');
  const [address, setAddress] = useState<ShippingAddress>(
    () => loadAddressFromStorage() ?? DEFAULT_ADDRESS
  );
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof ShippingAddress, string>>>(
    {}
  );
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);
  const [copiedOrder, setCopiedOrder] = useState(false);

  useFocusTrap(open, drawerRef, onClose);

  useEffect(() => {
    if (!open) return;
    if (items.length === 0) {
      setStep('bag');
      setConfirmedOrderId(null);
    }
  }, [open, items.length]);

  if (!open) return null;

  const pricing = computeCartPricing(items);
  const totalCount = items.reduce((acc, i) => acc + i.quantity, 0);
  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - pricing.total);
  const shipProgressPct = Math.min(100, (pricing.total / FREE_SHIPPING_THRESHOLD) * 100);

  const instagramHref = getTrustedInstagramUrl(BRAND_INFO.instagramUrl);
  const activeOrderOptions =
    step === 'ready' && confirmedOrderId
      ? { address, orderId: confirmedOrderId }
      : step === 'checkout'
        ? { address }
        : undefined;
  const mailtoHref = buildSafeMailtoUrl(items, activeOrderOptions);

  const updateField = <K extends keyof ShippingAddress>(key: K, value: ShippingAddress[K]) => {
    setAddress((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleCheckoutSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = validateShippingAddress(address);
    setAddress(result.sanitized);

    if (!result.valid) {
      setFieldErrors(result.errors);
      return;
    }

    const orderId = generateOrderId();
    const summary = buildSafeOrderSummary(items, { address: result.sanitized, orderId });
    saveAddressToStorage(result.sanitized);
    saveOrderToHistory({
      orderId,
      createdAt: new Date().toISOString(),
      itemCount: totalCount,
      subtotal: pricing.subtotal,
      bundleDiscount: pricing.bundleDiscount,
      total: pricing.total,
      paymentMethod: result.sanitized.paymentMethod,
      summary,
    });
    setConfirmedOrderId(orderId);
    setFieldErrors({});
    setStep('ready');
  };

  const handleCopyInstagramOrder = async () => {
    const summary = buildSafeOrderSummary(items, activeOrderOptions);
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
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#e8eaed] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            {step !== 'bag' && (
              <button
                type="button"
                onClick={() => setStep(step === 'ready' ? 'checkout' : 'bag')}
                className="p-1.5 -ml-1.5 rounded-full text-[#4c5158] hover:text-[#111315] hover:bg-[#f2f4f6] transition-colors cursor-pointer"
                aria-label="Back to previous step"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2
              style={{ fontFamily: 'var(--font-display)' }}
              className="text-2xl font-bold tracking-[0.04em] text-[#111315]"
            >
              {step === 'bag'
                ? 'YOUR BAG'
                : step === 'checkout'
                  ? 'DELIVERY DETAILS'
                  : 'ORDER READY'}
            </h2>
            {step === 'bag' && (
              <span className="text-xs text-[#6d737c] tabular-nums">
                ({totalCount} {totalCount === 1 ? 'item' : 'items'})
              </span>
            )}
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

        {/* Shipping + Combo Bundle progress strip */}
        {items.length > 0 && step === 'bag' && (
          <div className="px-5 py-3 border-b border-[#f0f2f4] bg-[#fafafa] space-y-2.5 shrink-0">
            <div>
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
                  <span className="text-[#1f5132] font-medium">Free shipping unlocked</span>
                )}
                <span className="text-[11px] text-[#6d737c] tabular-nums">
                  {formatINR(pricing.total)} / {formatINR(FREE_SHIPPING_THRESHOLD)}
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

            <div className="flex items-center justify-between text-xs">
              {pricing.bundleDiscount > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-[#1f5132] font-medium">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Combo applied — saving {formatINR(pricing.bundleDiscount)} on 2+ tees
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[#4c5158]">
                  <Sparkles className="w-3.5 h-3.5 text-[#6d737c] shrink-0" aria-hidden="true" />
                  <span>
                    {pricing.teesNeededForBundle === 1
                      ? `Add 1 more tee to save ${formatINR(BUNDLE_DISCOUNT_AMOUNT)}`
                      : `Buy any 2 tees & save ${formatINR(BUNDLE_DISCOUNT_AMOUNT)}`}
                  </span>
                </span>
              )}
            </div>
          </div>
        )}

        {/* Body */}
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
          ) : step === 'bag' ? (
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
          ) : step === 'checkout' ? (
            <form id="soul-checkout-form" onSubmit={handleCheckoutSubmit} className="py-4 space-y-3.5">
              <p className="text-xs text-[#6d737c] leading-relaxed">
                Enter your shipping details below so your order summary is formatted and ready to
                send via Instagram DM or email. Stored privately on this device.
              </p>

              <div>
                <label htmlFor="ship-name" className="block text-xs font-semibold text-[#111315] mb-1">
                  Full Name
                </label>
                <input
                  id="ship-name"
                  type="text"
                  autoComplete="name"
                  maxLength={80}
                  value={address.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#d6dae0] rounded-lg bg-white text-[#111315] focus:outline-none focus:border-[#111315]"
                />
                {fieldErrors.name && (
                  <p className="text-[11px] text-[#b91c1c] mt-1">{fieldErrors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="ship-phone" className="block text-xs font-semibold text-[#111315] mb-1">
                  Mobile Number (India)
                </label>
                <input
                  id="ship-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={14}
                  value={address.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#d6dae0] rounded-lg bg-white text-[#111315] tabular-nums focus:outline-none focus:border-[#111315]"
                />
                {fieldErrors.phone && (
                  <p className="text-[11px] text-[#b91c1c] mt-1">{fieldErrors.phone}</p>
                )}
              </div>

              <div>
                <label htmlFor="ship-address" className="block text-xs font-semibold text-[#111315] mb-1">
                  Full Address
                </label>
                <textarea
                  id="ship-address"
                  rows={2}
                  autoComplete="street-address"
                  maxLength={200}
                  value={address.addressLine}
                  onChange={(e) => updateField('addressLine', e.target.value)}
                  placeholder="House / Flat no., Street, Area, Landmark"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#d6dae0] rounded-lg bg-white text-[#111315] resize-none focus:outline-none focus:border-[#111315]"
                />
                {fieldErrors.addressLine && (
                  <p className="text-[11px] text-[#b91c1c] mt-1">{fieldErrors.addressLine}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ship-city" className="block text-xs font-semibold text-[#111315] mb-1">
                    City &amp; State
                  </label>
                  <input
                    id="ship-city"
                    type="text"
                    autoComplete="address-level2"
                    maxLength={60}
                    value={address.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    placeholder="Bengaluru, KA"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#d6dae0] rounded-lg bg-white text-[#111315] focus:outline-none focus:border-[#111315]"
                  />
                  {fieldErrors.city && (
                    <p className="text-[11px] text-[#b91c1c] mt-1">{fieldErrors.city}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="ship-pincode" className="block text-xs font-semibold text-[#111315] mb-1">
                    Pincode
                  </label>
                  <input
                    id="ship-pincode"
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={6}
                    value={address.pincode}
                    onChange={(e) => updateField('pincode', e.target.value)}
                    placeholder="560001"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#d6dae0] rounded-lg bg-white text-[#111315] tabular-nums focus:outline-none focus:border-[#111315]"
                  />
                  {fieldErrors.pincode && (
                    <p className="text-[11px] text-[#b91c1c] mt-1">{fieldErrors.pincode}</p>
                  )}
                </div>
              </div>

              <fieldset className="pt-1">
                <legend className="text-xs font-semibold text-[#111315] mb-2">
                  Payment Preference
                </legend>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { value: 'UPI', label: 'UPI / GPay / PhonePe' },
                      { value: 'COD', label: 'Cash on Delivery' },
                    ] as Array<{ value: PaymentMethod; label: string }>
                  ).map((opt) => {
                    const active = address.paymentMethod === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateField('paymentMethod', opt.value)}
                        aria-pressed={active}
                        className={`px-3 py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#111315] text-white border-[#111315]'
                            : 'bg-white text-[#4c5158] border-[#d6dae0] hover:border-[#111315]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </form>
          ) : (
            <div className="py-5 space-y-4">
              <div className="rounded-xl bg-[#edf6ef] border border-[#cfe5d4] p-4">
                <div className="flex items-center gap-2 text-[#1f5132] font-semibold text-sm">
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Order Summary Ready</span>
                </div>
                {confirmedOrderId && (
                  <p className="text-xs text-[#285a3a] mt-1 tabular-nums">
                    Reference ID: <strong>{confirmedOrderId}</strong>
                  </p>
                )}
                <p className="text-xs text-[#285a3a] mt-1.5 leading-relaxed">
                  Send it via Instagram DM or email to confirm stock and dispatch. Saved locally in
                  this browser.
                </p>
              </div>

              <div className="rounded-xl border border-[#e5e7eb] bg-[#fafafa] p-4 space-y-1.5 text-xs text-[#4c5158]">
                <p className="font-semibold text-[#111315]">Shipping to</p>
                <p className="text-[#111315]">{address.name}</p>
                <p className="tabular-nums">{address.phone}</p>
                <p>{address.addressLine}</p>
                <p className="tabular-nums">
                  {address.city} — {address.pincode}
                </p>
                <p className="pt-1 text-[#111315] font-medium">
                  Payment: {address.paymentMethod === 'COD' ? 'Cash on Delivery (COD)' : 'UPI'}
                </p>
              </div>

              <div className="rounded-xl border border-[#e5e7eb] p-4 text-xs text-[#4c5158] whitespace-pre-wrap leading-relaxed">
                {buildSafeOrderSummary(items, activeOrderOptions)}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-[#e8eaed] p-5 bg-[#fafafa] space-y-3 shrink-0">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#4c5158]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatINR(pricing.subtotal)}</span>
              </div>
              {pricing.bundleDiscount > 0 && (
                <div className="flex items-center justify-between text-xs text-[#1f5132] font-medium">
                  <span>Combo bundle (2+ tees)</span>
                  <span className="tabular-nums">−{formatINR(pricing.bundleDiscount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between pt-1.5 border-t border-[#e5e7eb]">
                <span className="text-sm font-medium text-[#111315]">Total</span>
                <span className="text-lg font-bold text-[#111315] tabular-nums">
                  {formatINR(pricing.total)}
                </span>
              </div>
            </div>

            {step === 'bag' ? (
              <>
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="w-full inline-flex items-center justify-center bg-[#111315] hover:bg-[#262a30] text-white text-sm font-medium py-3 px-4 rounded-full transition-colors cursor-pointer"
                >
                  Enter Delivery Address
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={instagramHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleCopyInstagramOrder}
                    aria-label={`Quick order via Instagram (${BRAND_INFO.instagramHandle}), copies summary and opens in new tab`}
                    className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-[#f2f4f6] text-[#111315] border border-[#d6dae0] text-xs font-medium py-2.5 px-3 rounded-full transition-colors whitespace-nowrap"
                  >
                    <Instagram className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Instagram DM</span>
                  </a>
                  <a
                    href={mailtoHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Quick order via email to ${BRAND_INFO.email}, opens in new tab`}
                    className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-[#f2f4f6] text-[#111315] border border-[#d6dae0] text-xs font-medium py-2.5 px-3 rounded-full transition-colors whitespace-nowrap"
                  >
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Email Order</span>
                  </a>
                </div>
                {copiedOrder && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex items-center gap-2 text-xs text-[#1f5132] bg-[#edf6ef] border border-[#cfe5d4] rounded-lg px-3 py-2"
                  >
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Order summary copied — paste in your DM to {BRAND_INFO.instagramHandle}.</span>
                  </div>
                )}
              </>
            ) : step === 'checkout' ? (
              <button
                type="submit"
                form="soul-checkout-form"
                className="w-full inline-flex items-center justify-center bg-[#111315] hover:bg-[#262a30] text-white text-sm font-medium py-3 px-4 rounded-full transition-colors cursor-pointer"
              >
                Prepare Order Summary — {formatINR(pricing.total)}
              </button>
            ) : (
              <>
                <a
                  href={instagramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleCopyInstagramOrder}
                  aria-label={`Copy order and open Instagram (${BRAND_INFO.instagramHandle}) in new tab`}
                  className="group w-full inline-flex items-center justify-center gap-2 bg-[#111315] hover:bg-[#262a30] text-white text-sm font-medium py-3 px-4 rounded-full transition-colors whitespace-nowrap"
                >
                  <Instagram className="w-4 h-4" aria-hidden="true" />
                  <span>Copy &amp; Open Instagram DM</span>
                  <ExternalLink
                    className="w-3.5 h-3.5 opacity-75 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </a>
                <a
                  href={mailtoHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Send order via email to ${BRAND_INFO.email}, opens in new tab`}
                  className="group w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-[#f2f4f6] text-[#111315] border border-[#d6dae0] text-sm font-medium py-3 px-4 rounded-full transition-colors whitespace-nowrap"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>Send Order via Email</span>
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
                    <span>Copied with address &amp; Order ID — paste in your Instagram DM.</span>
                  </div>
                )}
              </>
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
