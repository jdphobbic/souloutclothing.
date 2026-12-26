import { useState } from 'react';
import { ExternalLink, Heart, Menu, X } from 'lucide-react';
import { BRAND_INFO } from '../data/products';
import { getTrustedInstagramUrl } from '../utils/security';

interface NavbarProps {
  savedCount: number;
  savedActive: boolean;
  onToggleSaved: () => void;
}

export function Navbar({ savedCount, savedActive, onToggleSaved }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const instagramHref = getTrustedInstagramUrl(BRAND_INFO.instagramUrl);

  const navLinks = [
    { label: 'Collection', href: '#shop' },
    { label: 'Lookbook', href: '#lookbook' },
    { label: 'Contact', href: '#footer' },
  ];

  return (
    <header className="sticky top-0 z-40 h-[60px] bg-white/95 backdrop-blur-md border-b border-[#e5e7eb]">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
        <a
          href="#hero"
          style={{ fontFamily: 'var(--font-display)' }}
          className="text-xl sm:text-2xl font-bold tracking-[0.07em] text-[#111315] whitespace-nowrap shrink-0"
        >
          {BRAND_INFO.name}
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4c5158]"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="hover:text-[#111315] transition-colors whitespace-nowrap shrink-0"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSaved}
            aria-pressed={savedActive}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border ${
              savedActive
                ? 'bg-[#111315] text-white border-[#111315]'
                : 'bg-white text-[#111315] border-[#dfe2e6] hover:border-[#111315]'
            }`}
            aria-label={`View saved pieces (${savedCount})`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                savedActive ? 'fill-white' : savedCount > 0 ? 'fill-[#111315]' : ''
              }`}
              aria-hidden="true"
            />
            <span className="tabular-nums" aria-live="polite" aria-atomic="true">
              {savedCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="md:hidden p-2 rounded-full text-[#111315] hover:bg-[#f1f3f5] transition-colors cursor-pointer"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-white border-b border-[#e5e7eb] px-4 py-3 flex flex-col gap-1 shadow-sm"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className="py-2.5 px-2 text-sm font-medium text-[#111315] hover:bg-[#f4f5f7] rounded-lg transition-colors"
            >
              {link.label}
            </a>
          ))}
          <a
            href={instagramHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMenuOpen(false)}
            aria-label={`Visit Soul Clothing on Instagram (${BRAND_INFO.instagramHandle}), opens in new tab`}
            className="py-2.5 px-2 text-sm text-[#4c5158] hover:text-[#111315] transition-colors inline-flex items-center gap-1.5"
          >
            <span>Instagram ({BRAND_INFO.instagramHandle})</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </nav>
      )}
    </header>
  );
}
