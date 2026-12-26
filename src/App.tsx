import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  Clock,
  ExternalLink,
  Heart,
  Instagram,
  Mail,
  MessageCircle,
  Ruler,
  Search,
  Shirt,
  X,
} from 'lucide-react';
import {
  BRAND_INFO,
  CATEGORIES,
  formatINR,
  PRODUCTS,
  SORT_OPTIONS,
  type Product,
  type ProductCategory,
  type SortOption,
} from './data/products';
import { HeroPhotoShowcase } from './components/HeroPhotoShowcase';
import { Navbar } from './components/Navbar';
import { ProductModal } from './components/ProductModal';
import { SizeGuideModal } from './components/SizeGuideModal';
import {
  ALLOWED_SIZES,
  getTrustedEmail,
  getTrustedInstagramUrl,
  loadWishlistFromStorage,
  sanitizeText,
  saveWishlistToStorage,
  type AllowedSize,
} from './utils/security';

const SHOWCASE_HIGHLIGHTS = [
  {
    icon: Clock,
    title: 'Online Orders Soon',
    detail: 'Catalog preview mode',
  },
  {
    icon: MessageCircle,
    title: 'DM Inquiries',
    detail: BRAND_INFO.instagramHandle,
  },
  {
    icon: Shirt,
    title: 'Heavyweight Cotton',
    detail: '220–420 GSM studio cuts',
  },
  {
    icon: Ruler,
    title: 'Sizes S – XL',
    detail: 'Oversized & standard fits',
  },
];

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('All');
  const [selectedSizeFilter, setSelectedSizeFilter] = useState<AllowedSize | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [savedOnly, setSavedOnly] = useState(false);

  const [wishlistIds, setWishlistIds] = useState<string[]>(loadWishlistFromStorage);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  const instagramHref = getTrustedInstagramUrl(BRAND_INFO.instagramUrl);
  const trustedEmail = getTrustedEmail(BRAND_INFO.email);

  useEffect(() => {
    saveWishlistToStorage(wishlistIds);
  }, [wishlistIds]);

  const wishlistSet = useMemo(() => new Set(wishlistIds), [wishlistIds]);

  const filteredProducts = useMemo(() => {
    const normalizedQuery = sanitizeText(searchQuery, 80).toLowerCase();

    const matches = PRODUCTS.filter((p) => {
      if (savedOnly && !wishlistSet.has(p.id)) return false;
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      const matchesSize =
        selectedSizeFilter === 'All' || p.sizes.includes(selectedSizeFilter);
      if (!matchesCat || !matchesSize) return false;
      if (!normalizedQuery) return true;
      const haystack =
        `${p.title} ${p.colorway} ${p.category} ${p.fabricNote} ${p.description}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });

    if (sortBy === 'price-asc') {
      return [...matches].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...matches].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'newest') {
      return [...matches].sort((a, b) => b.releaseOrder - a.releaseOrder);
    }
    return matches;
  }, [selectedCategory, selectedSizeFilter, searchQuery, sortBy, savedOnly, wishlistSet]);

  const showToast = (message: string) => {
    const id = Date.now();
    setToast({ id, message });
    window.setTimeout(() => {
      setToast((curr) => (curr && curr.id === id ? null : curr));
    }, 2600);
  };

  const handleToggleWishlist = (productId: string) => {
    const product = PRODUCTS.find((p) => p.id === productId);
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      if (product) {
        showToast(exists ? `Removed ${product.title} from saved` : `Saved ${product.title}`);
      }
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const handleToggleSavedFromNav = () => {
    setSavedOnly((prev) => !prev);
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleResetFilters = () => {
    setSelectedCategory('All');
    setSelectedSizeFilter('All');
    setSearchQuery('');
    setSortBy('featured');
    setSavedOnly(false);
  };

  const handleExploreClick = () => {
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleBackToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9fa] text-[#111315]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:bg-[#111315] focus:text-white focus:px-4 focus:py-2 focus:rounded-full focus:text-xs focus:font-medium"
      >
        Skip to collection
      </a>

      {/* Section 1: Pure DOM + Real Studio Photography Hero (No 3D / No WebGL) */}
      <HeroPhotoShowcase onExploreClick={handleExploreClick} />

      {/* Sticky Minimal Navbar */}
      <Navbar
        savedCount={wishlistIds.length}
        savedActive={savedOnly}
        onToggleSaved={handleToggleSavedFromNav}
      />

      {/* Section 2: Showcase Highlights & Product Catalog */}
      <main id="main-content" className="flex-1">
        <section
          aria-label="Collection highlights"
          className="bg-white border-b border-[#e5e7eb]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {SHOWCASE_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-center gap-3 min-w-0">
                  <Icon
                    className="w-4 h-4 text-[#111315] shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111315] truncate">{item.title}</p>
                    <p className="text-[11px] text-[#6d737c] truncate">{item.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section id="shop" className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-14 sm:pb-20">
          <div className="flex flex-col gap-5 pb-6 border-b border-[#e5e7eb]">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs text-[#6d737c]">
                  Drop 01 · Online orders opening soon · Prices ₹450 – ₹699
                </p>
                <h2
                  style={{ fontFamily: 'var(--font-display)' }}
                  className="text-3xl sm:text-4xl font-bold tracking-[0.03em] text-[#111315] mt-1"
                >
                  EXPLORE THE COLLECTION
                </h2>
              </div>

              {/* Search & Sort Controls */}
              <div className="flex flex-col min-[420px]:flex-row items-stretch min-[420px]:items-center gap-2.5 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-60">
                  <Search
                    className="w-3.5 h-3.5 text-[#6d737c] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tees, hoodies, colors…"
                    aria-label="Search products"
                    maxLength={80}
                    className="w-full pl-9 pr-8 py-2 text-xs bg-white border border-[#dfe2e6] rounded-full text-[#111315] placeholder:text-[#8a9099] focus:outline-none focus:border-[#111315] transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6d737c] hover:text-[#111315] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <label className="sr-only" htmlFor="sort-products">
                  Sort products
                </label>
                <select
                  id="sort-products"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="px-3.5 py-2 text-xs font-medium bg-white border border-[#dfe2e6] rounded-full text-[#111315] focus:outline-none focus:border-[#111315] cursor-pointer shrink-0"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Category, Saved, Size Filter & Size Guide */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <div
                  role="tablist"
                  aria-label="Filter collection by category"
                  className="flex items-center gap-1 p-1 bg-[#eef0f3] rounded-full overflow-x-auto max-w-full"
                >
                  {CATEGORIES.map((category) => {
                    const active = !savedOnly && selectedCategory === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setSavedOnly(false);
                          setSelectedCategory(category);
                        }}
                        className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#111315] text-white shadow-sm'
                            : 'text-[#4c5158] hover:text-[#111315]'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>

                <div
                  role="group"
                  aria-label="Filter collection by available size"
                  className="inline-flex items-center gap-0.5 p-1 bg-[#eef0f3] rounded-full overflow-x-auto max-w-full"
                >
                  <span className="text-[11px] font-medium text-[#6d737c] pl-2.5 pr-1 whitespace-nowrap shrink-0">
                    Size
                  </span>
                  <button
                    type="button"
                    aria-pressed={selectedSizeFilter === 'All'}
                    onClick={() => setSelectedSizeFilter('All')}
                    className={`px-2.5 py-1.5 rounded-full text-xs font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                      selectedSizeFilter === 'All'
                        ? 'bg-[#111315] text-white shadow-sm'
                        : 'text-[#4c5158] hover:text-[#111315]'
                    }`}
                  >
                    All
                  </button>
                  {ALLOWED_SIZES.map((size) => {
                    const active = selectedSizeFilter === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        aria-pressed={active}
                        aria-label={`Filter by size ${size}`}
                        onClick={() =>
                          setSelectedSizeFilter((curr) => (curr === size ? 'All' : size))
                        }
                        className={`min-w-[30px] px-2.5 py-1.5 rounded-full text-xs font-semibold transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#111315] text-white shadow-sm'
                            : 'text-[#4c5158] hover:text-[#111315]'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  aria-pressed={savedOnly}
                  onClick={() => setSavedOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    savedOnly
                      ? 'bg-[#111315] text-white border-[#111315]'
                      : 'bg-white text-[#4c5158] border-[#dfe2e6] hover:border-[#111315] hover:text-[#111315]'
                  }`}
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      savedOnly
                        ? 'fill-white'
                        : wishlistIds.length > 0
                          ? 'fill-[#111315] text-[#111315]'
                          : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span>Saved ({wishlistIds.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4c5158] hover:text-[#111315] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Size Guide</span>
                </button>
              </div>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="mt-10 py-14 text-center bg-white border border-[#e5e7eb] rounded-xl px-4">
              <p className="text-sm font-semibold text-[#111315]">
                {savedOnly && wishlistIds.length === 0
                  ? 'You have not saved any pieces yet'
                  : searchQuery
                    ? `No pieces found for “${sanitizeText(searchQuery, 40)}”`
                    : `No pieces match ${selectedCategory} in size ${selectedSizeFilter}`}
              </p>
              <p className="text-xs text-[#6d737c] mt-1">
                {savedOnly && wishlistIds.length === 0
                  ? 'Tap the heart icon on any piece to keep it here for later.'
                  : 'Try clearing your filters or searching another colorway.'}
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 px-5 py-2 rounded-full bg-[#111315] text-white text-xs font-medium hover:bg-[#262a30] transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div
              key={`${selectedCategory}-${selectedSizeFilter}-${sortBy}-${savedOnly}`}
              className="mt-8 grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6"
            >
              {filteredProducts.map((product, index) => {
                const isSaved = wishlistSet.has(product.id);
                const priceLabel = formatINR(product.price);
                return (
                  <article
                    key={product.id}
                    style={{ animationDelay: `${Math.min(index * 45, 220)}ms` }}
                    className="group animate-fade-up flex flex-col bg-white rounded-xl overflow-hidden border border-[#e5e7eb] hover:border-[#c8cdd5] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(17,19,21,0.06)]"
                  >
                    <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#e2e5ea] ring-1 ring-inset ring-black/5">
                      <button
                        type="button"
                        onClick={() => setActiveProduct(product)}
                        className="block w-full h-full cursor-pointer text-left"
                        aria-label={`View details for ${product.title}`}
                      >
                        <img
                          src={product.image}
                          width={product.imageWidth}
                          height={product.imageHeight}
                          loading="lazy"
                          decoding="async"
                          alt={`${product.title} — ${product.colorway}`}
                          className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleWishlist(product.id)}
                        aria-pressed={isSaved}
                        aria-label={
                          isSaved
                            ? `Remove ${product.title} from saved`
                            : `Save ${product.title}`
                        }
                        className="absolute top-2.5 right-2.5 p-2 rounded-full bg-white/90 hover:bg-white border border-black/5 text-[#111315] shadow-sm transition-colors cursor-pointer"
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#111315] text-[#111315]' : ''}`}
                          aria-hidden="true"
                        />
                      </button>

                      <span className="hidden lg:inline-flex items-center justify-center absolute bottom-3 left-3 right-3 py-2 rounded-full bg-white/95 border border-[#e5e7eb] text-[#111315] text-[11px] font-semibold tracking-[0.02em] opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 pointer-events-none">
                        Quick View
                      </span>
                    </div>

                    <div className="p-3.5 sm:p-4 flex flex-col flex-1 justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] text-[#6d737c] flex items-center gap-1.5 min-w-0 truncate">
                            <span
                              className="w-2 h-2 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: product.swatchHex }}
                              aria-hidden="true"
                            />
                            <span className="truncate">
                              {product.category} · {product.colorway}
                            </span>
                          </p>
                          {product.label && (
                            <span className="text-[10px] font-semibold text-[#111315] shrink-0">
                              {product.label}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveProduct(product)}
                          className="mt-1.5 text-left w-full cursor-pointer"
                        >
                          <h3 className="text-sm sm:text-[15px] font-semibold text-[#111315] leading-snug line-clamp-2 group-hover:underline decoration-1 underline-offset-2">
                            {product.title}
                          </h3>
                        </button>
                      </div>

                      <div className="pt-2.5 border-t border-[#f0f2f4] flex items-center justify-between gap-2">
                        <span className="text-sm sm:text-[15px] font-bold text-[#111315] tabular-nums">
                          {priceLabel}
                        </span>

                        <button
                          type="button"
                          onClick={() => setActiveProduct(product)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#111315] hover:bg-[#2a2e35] text-white transition-colors duration-200 cursor-pointer whitespace-nowrap"
                          aria-label={`View and inquire about ${product.title} (${priceLabel})`}
                        >
                          <span>Inquire</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Studio Rack Lookbook Band */}
        <section id="lookbook" className="bg-white border-y border-[#e5e7eb] py-12 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 group overflow-hidden rounded-xl bg-[#f1f3f5] border border-[#e5e7eb]">
              <img
                src={BRAND_INFO.rackImage}
                width={BRAND_INFO.rackWidth}
                height={BRAND_INFO.rackHeight}
                loading="lazy"
                decoding="async"
                alt="Soul Clothing graphic tees hanging on the studio rack"
                className="w-full h-auto object-cover grayscale-[22%] contrast-[1.04] transition-all duration-300 group-hover:grayscale-0 group-hover:contrast-100 group-hover:scale-[1.015]"
              />
            </div>

            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs text-[#6d737c]">Studio Rack · Online Orders Coming Soon</p>
              <blockquote
                style={{ fontFamily: 'var(--font-display)' }}
                className="text-3xl sm:text-4xl font-bold tracking-[0.025em] leading-[1.02] text-[#111315] text-balance"
              >
                “Cut heavyweight. Printed loud. Built to outlast trends.”
              </blockquote>
              <p className="text-sm sm:text-[15px] text-[#4c5158] leading-relaxed">
                Small-batch graphic tees and brushed fleece engineered with boxy
                drop-shoulder proportions, mineral washes, and dense prints.
                Online ordering isn&apos;t open just yet—follow or message us on
                Instagram for drop alerts and direct inquiries.
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <a
                  href={instagramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Follow Soul Clothing on Instagram (${BRAND_INFO.instagramHandle}), opens in new tab`}
                  className="group inline-flex items-center gap-2 bg-[#111315] hover:bg-[#262a30] text-white text-sm font-medium px-5 py-2.5 rounded-full transition-colors whitespace-nowrap"
                >
                  <Instagram className="w-4 h-4" aria-hidden="true" />
                  <span>{BRAND_INFO.instagramHandle}</span>
                  <ArrowUpRight
                    className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </a>
                <a
                  href={`mailto:${trustedEmail}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Email Soul Clothing at ${trustedEmail}, opens in new tab`}
                  className="group inline-flex items-center gap-2 border border-[#d6dae0] bg-white hover:bg-[#f4f5f7] text-[#111315] text-sm font-medium px-5 py-2.5 rounded-full transition-colors whitespace-nowrap"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>Email Us</span>
                  <ExternalLink
                    className="w-3.5 h-3.5 opacity-60 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Section 3: Minimal Light-Theme Footer */}
      <footer id="footer" className="bg-[#f8f9fa] pt-12 pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-8 pb-8 border-b border-[#e5e7eb]">
          <div>
            <p
              style={{ fontFamily: 'var(--font-display)' }}
              className="text-2xl font-bold tracking-[0.07em] text-[#111315]"
            >
              {BRAND_INFO.name}
            </p>
            <p className="text-sm text-[#6d737c] mt-1">{BRAND_INFO.tagline}</p>
          </div>

          <button
            type="button"
            onClick={handleBackToTop}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111315] hover:text-[#4c5158] border border-[#dfe2e6] bg-white hover:bg-[#f2f4f6] px-4 py-2 rounded-full transition-colors cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to top</span>
          </button>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6d737c]">
          <p>© {new Date().getFullYear()} Soul Clothing. All rights reserved.</p>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setSizeGuideOpen(true)}
              className="inline-flex items-center gap-1.5 text-[#4c5158] hover:text-[#111315] hover:underline underline-offset-4 cursor-pointer"
            >
              <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Size Guide</span>
            </button>
            <span aria-hidden="true" className="text-[#cfd4da]">|</span>
            <a
              href={instagramHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Visit ${BRAND_INFO.instagramHandle} on Instagram, opens in new tab`}
              className="inline-flex items-center gap-1.5 text-[#111315] hover:underline underline-offset-4"
            >
              <Instagram className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{BRAND_INFO.instagramHandle}</span>
              <ExternalLink className="w-3 h-3 opacity-60" aria-hidden="true" />
            </a>
            <span aria-hidden="true" className="text-[#cfd4da]">|</span>
            <a
              href={`mailto:${trustedEmail}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Send email to ${trustedEmail}, opens in new tab`}
              className="inline-flex items-center gap-1.5 text-[#4c5158] hover:text-[#111315] hover:underline underline-offset-4"
            >
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{trustedEmail}</span>
              <ExternalLink className="w-3 h-3 opacity-60" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>

      <ProductModal
        product={activeProduct}
        wishlisted={activeProduct ? wishlistSet.has(activeProduct.id) : false}
        onToggleWishlist={handleToggleWishlist}
        onClose={() => setActiveProduct(null)}
      />

      <SizeGuideModal
        open={sizeGuideOpen}
        initialCut={selectedCategory === 'T-Shirts' ? 'standard' : 'oversized'}
        onClose={() => setSizeGuideOpen(false)}
      />

      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#111315] text-white text-xs font-medium px-4 pt-2.5 pb-3 rounded-xl shadow-lg overflow-hidden flex items-center gap-2 animate-fade-up whitespace-nowrap"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-3.5 h-3.5 text-[#7bd397] shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12l5 5L20 7" className="animate-draw-check" />
          </svg>
          <span>{toast.message}</span>
          <span
            aria-hidden="true"
            className="absolute bottom-0 inset-x-0 h-[2px] bg-[#7bd397] animate-toast-progress"
          />
        </div>
      )}
    </div>
  );
}
