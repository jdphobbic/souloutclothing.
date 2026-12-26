import { useEffect, useRef, useState } from 'react';
import { Ruler, ShoppingBag, X } from 'lucide-react';
import { formatINR, type Product } from '../data/products';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { ALLOWED_SIZES, type AllowedSize } from '../utils/security';
import { GarmentPreview } from './GarmentPreview';
import { SizeGuideModal } from './SizeGuideModal';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, size: AllowedSize) => void;
}

export function ProductModal({ product, onClose, onAddToCart }: ProductModalProps) {
  const modalRef = useRef<HTMLDivElement | null>(null);
  const [selectedSize, setSelectedSize] = useState<AllowedSize>('L');
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  useFocusTrap(Boolean(product) && !sizeGuideOpen, modalRef, onClose);

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes.includes('L') ? 'L' : product.sizes[0]);
      setSizeGuideOpen(false);
    }
  }, [product]);

  if (!product) return null;

  const formattedPrice = formatINR(product.price);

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
        className="relative z-10 w-full max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 sm:grid-cols-2 animate-fade-up max-h-[92vh] outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-20 p-2 rounded-full bg-white/95 text-[#111315] hover:bg-white shadow-sm border border-[#e5e7eb] cursor-pointer"
          aria-label="Close product quick-view"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="sm:contents overflow-y-auto max-h-[calc(92vh-76px)] sm:max-h-none">
          <div className="aspect-[3/4] sm:aspect-auto sm:min-h-[430px] bg-[#f1f3f5] overflow-hidden ring-1 ring-inset ring-black/5">
            {product.image ? (
              <img
                src={product.image}
                width={product.imageWidth}
                height={product.imageHeight}
                decoding="async"
                alt={`${product.title} — ${product.colorway}`}
                className="w-full h-full object-cover"
              />
            ) : product.svgKind ? (
              <GarmentPreview kind={product.svgKind} title={product.title} />
            ) : null}
          </div>

          <div className="p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[#6d737c] flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/15 inline-block shrink-0"
                    style={{ backgroundColor: product.swatchHex }}
                    aria-hidden="true"
                  />
                  <span>
                    {product.category} · {product.colorway}
                  </span>
                </p>
                {product.label && (
                  <span className="text-[11px] font-semibold tracking-[0.04em] text-[#111315]">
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
              <p className="text-lg font-bold text-[#111315] tabular-nums mt-2">
                {formattedPrice}
              </p>

              <p className="text-sm text-[#4c5158] leading-relaxed mt-4">
                {product.description}
              </p>

              <p className="text-xs text-[#6d737c] mt-3 tabular-nums">
                Fabric weight: {product.fabricWeightGsm} GSM · {product.fabricNote.replace(/^\d+\s*GSM\s*/i, '')}
              </p>

              <fieldset className="mt-5">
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
            </div>

            <button
              type="button"
              onClick={() => {
                onAddToCart(product, selectedSize);
                onClose();
              }}
              className="hidden sm:inline-flex w-full items-center justify-center gap-2 bg-[#111315] hover:bg-[#262a30] text-white text-sm font-medium py-3.5 px-5 rounded-full transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add to Cart — {formattedPrice}</span>
            </button>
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
