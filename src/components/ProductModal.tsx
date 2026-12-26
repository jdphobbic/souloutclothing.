import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Heart, Ruler, ShoppingBag, Sparkles, X } from 'lucide-react';
import {
  BUNDLE_DISCOUNT_AMOUNT,
  formatINR,
  isTeeCategory,
  type Product,
} from '../data/products';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { ALLOWED_SIZES, type AllowedSize } from '../utils/security';
import { SizeGuideModal } from './SizeGuideModal';

interface ProductModalProps {
  product: Product | null;
  wishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onClose: () => void;
  onAddToCart: (product: Product, size: AllowedSize) => void;
}

export function ProductModal({
  product,
  wishlisted,
  onToggleWishlist,
  onClose,
  onAddToCart,
}: ProductModalProps) {
  const modalRef = useRef<HTMLDivElement | null>(null);
  const [selectedSize, setSelectedSize] = useState<AllowedSize>('L');
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [careOpen, setCareOpen] = useState(true);

  useFocusTrap(Boolean(product) && !sizeGuideOpen, modalRef, onClose);

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes.includes('L') ? 'L' : product.sizes[0]);
      setSizeGuideOpen(false);
      setCareOpen(true);
    }
  }, [product]);

  if (!product) return null;

  const formattedPrice = formatINR(product.price);
  const eligibleForBundle = isTeeCategory(product.category);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={product.title}
      aria-live="polite"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-black/40 cursor-pointer"
        aria-label="Close product quick-view overlay"
        tabIndex={-1}
      />

      <div
        ref={modalRef}
        tabIndex={-1}
        className="relative z-10 w-full max-w-3xl bg-white rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 sm:grid-cols-2 animate-fade-up max-h-[92vh] outline-none"
      >
        <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleWishlist(product.id)}
            aria-pressed={wishlisted}
            aria-label={
              wishlisted ? `Remove ${product.title} from saved` : `Save ${product.title}`
            }
            className="p-2 rounded-full bg-white/95 text-[#111315] hover:bg-white shadow-sm border border-[#e5e7eb] cursor-pointer transition-colors"
          >
            <Heart
              className={`w-4 h-4 ${wishlisted ? 'fill-[#111315] text-[#111315]' : ''}`}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white/95 text-[#111315] hover:bg-white shadow-sm border border-[#e5e7eb] cursor-pointer"
            aria-label="Close product quick-view"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="sm:contents overflow-y-auto max-h-[calc(92vh-76px)] sm:max-h-none">
          <div className="aspect-[3/4] sm:aspect-auto sm:min-h-[480px] bg-[#e2e5ea] overflow-hidden ring-1 ring-inset ring-black/5">
            <img
              src={product.image}
              width={product.imageWidth}
              height={product.imageHeight}
              decoding="async"
              alt={`${product.title} — ${product.colorway}`}
              className="w-full h-full object-cover object-center"
            />
          </div>

          <div className="p-5 sm:p-6 flex flex-col justify-between gap-5 sm:overflow-y-auto sm:max-h-[92vh]">
            <div>
              <div className="flex items-center justify-between gap-2 pr-16 sm:pr-14">
                <p className="text-xs text-[#6d737c] flex items-center gap-1.5 min-w-0 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/15 inline-block shrink-0"
                    style={{ backgroundColor: product.swatchHex }}
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {product.category} · {product.colorway}
                  </span>
                </p>
                {product.label && (
                  <span className="text-[11px] font-semibold tracking-[0.04em] text-[#111315] shrink-0">
                    {product.label}
                  </span>
                )}
              </div>

              <h2
                style={{ fontFamily: 'var(--font-display)' }}
                className="text-3xl font-bold tracking-[0.02em] text-[#111315] mt-1.5 leading-tight"
              >
                {product.title}
              </h2>
              <p className="text-lg font-bold text-[#111315] tabular-nums mt-1.5">
                {formattedPrice}
              </p>

              {eligibleForBundle && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#1f5132]">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Buy any 2 tees &amp; save {formatINR(BUNDLE_DISCOUNT_AMOUNT)} automatically</span>
                </p>
              )}

              <p className="text-sm text-[#4c5158] leading-relaxed mt-3.5">
                {product.description}
              </p>

              <p className="text-xs text-[#6d737c] mt-3 tabular-nums">
                Fabric weight: {product.fabricWeightGsm} GSM ·{' '}
                {product.fabricNote.replace(/^\d+\s*GSM\s*/i, '')}
              </p>

              <fieldset className="mt-4">
                <div className="flex items-center justify-between mb-2">
                  <legend className="text-xs font-semibold text-[#111315]">
                    Select Size
                  </legend>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#4c5158] hover:text-[#111315] underline underline-offset-4 cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Size Guide</span>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  {ALLOWED_SIZES.filter((s) => product.sizes.includes(s)).map((size) => {
                    const active = size === selectedSize;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`px-4 h-10 rounded-full text-xs font-semibold transition-all duration-150 cursor-pointer border ${
                          active
                            ? 'bg-[#111315] text-white border-[#111315]'
                            : 'bg-white text-[#111315] border-[#dfe2e6] hover:border-[#111315]'
                        }`}
                        aria-pressed={active}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Fabric Care & Wash Instructions */}
              <div className="mt-5 border-t border-[#e5e7eb] pt-3">
                <button
                  type="button"
                  onClick={() => setCareOpen((open) => !open)}
                  aria-expanded={careOpen}
                  className="w-full flex items-center justify-between text-xs font-semibold text-[#111315] cursor-pointer py-1"
                >
                  <span>Fabric Care &amp; Wash Instructions</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#6d737c] transition-transform duration-200 ${
                      careOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {careOpen && (
                  <ul className="mt-2 space-y-1.5 text-xs text-[#4c5158] leading-relaxed list-disc pl-4">
                    {product.careInstructions.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  onAddToCart(product, selectedSize);
                  onClose();
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-[#111315] hover:bg-[#262a30] text-white text-sm font-medium py-3.5 px-5 rounded-full transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Cart — {formattedPrice}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="sm:hidden sticky bottom-0 inset-x-0 bg-white border-t border-[#e5e7eb] px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-[#6d737c]">Size {selectedSize}</p>
            <p className="text-sm font-bold text-[#111315] tabular-nums">{formattedPrice}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              onAddToCart(product, selectedSize);
              onClose();
            }}
            className="flex-1 inline-flex items-center justify-center gap-2 bg-[#111315] active:scale-[0.98] text-white text-sm font-medium py-3 px-4 rounded-full transition-transform cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Add to Cart</span>
          </button>
        </div>
      </div>

      <SizeGuideModal
        open={sizeGuideOpen}
        initialCut={product.category === 'T-Shirts' ? 'standard' : 'oversized'}
        canApplySize
        onApplySize={(size) => {
          if (product.sizes.includes(size)) {
            setSelectedSize(size);
          }
        }}
        onClose={() => setSizeGuideOpen(false)}
      />
    </div>
  );
}
