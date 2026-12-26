import type { GarmentSvgKind } from '../data/products';

interface GarmentPreviewProps {
  kind: GarmentSvgKind;
  title: string;
}

export function GarmentPreview({ kind, title }: GarmentPreviewProps) {
  const isHoodie = kind === 'hoodie-chalk' || kind === 'hoodie-charcoal';

  const palette = {
    'classic-tee-black': {
      body: '#181a1d',
      shade: '#0f1114',
      highlight: '#2a2e34',
      rib: '#111316',
      ink: '#f5f6f7',
      subInk: 'rgba(245,246,247,0.68)',
    },
    'heavy-tee-sage': {
      body: '#7d8c7a',
      shade: '#637160',
      highlight: '#95a392',
      rib: '#647261',
      ink: '#f4f3ef',
      subInk: 'rgba(244,243,239,0.75)',
    },
    'hoodie-chalk': {
      body: '#edeae4',
      shade: '#d8d3c9',
      highlight: '#f7f5f0',
      rib: '#dcd7ce',
      ink: '#1a1d21',
      subInk: 'rgba(26,29,33,0.6)',
    },
    'hoodie-charcoal': {
      body: '#2a2d32',
      shade: '#1c1e22',
      highlight: '#3c4047',
      rib: '#1f2226',
      ink: '#e8e5df',
      subInk: 'rgba(232,229,223,0.64)',
    },
  }[kind];

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-b from-[#f3f4f6] to-[#e9ebee] p-5">
      <svg
        viewBox="0 0 260 320"
        className="w-full h-full max-h-[280px] drop-shadow-[0_14px_20px_rgba(17,19,21,0.12)]"
        role="img"
        aria-label={title}
      >
        <defs>
          <linearGradient id={`grad-${kind}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={palette.shade} />
            <stop offset="28%" stopColor={palette.body} />
            <stop offset="56%" stopColor={palette.highlight} />
            <stop offset="85%" stopColor={palette.body} />
            <stop offset="100%" stopColor={palette.shade} />
          </linearGradient>
          <linearGradient id={`fold-${kind}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.08)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.14)" />
          </linearGradient>
        </defs>

        {!isHoodie ? (
          <g>
            {/* Subtle hanger shoulder */}
            <path
              d="M126 30 C126 20, 134 20, 134 28 C134 34, 130 35, 130 40"
              fill="none"
              stroke="#3a3f46"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M90 54 L130 38 L170 54 Z"
              fill="#1b1e22"
            />
            <text
              x="130"
              y="52"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="6.5"
              fontWeight="700"
              letterSpacing="1.2"
              fontFamily="Barlow Condensed, sans-serif"
            >
              SOULOUT
            </text>

            {/* Boxy Tee Silhouette */}
            <path
              d="M92 56 L46 78 L18 136 L58 156 L72 126 L70 284 L190 284 L188 126 L202 156 L242 136 L214 78 L168 56 C154 70, 106 70, 92 56 Z"
              fill={`url(#grad-${kind})`}
              stroke="rgba(0,0,0,0.08)"
              strokeWidth="1"
            />
            {/* Sleeve seam lines */}
            <path
              d="M72 126 L90 66 M188 126 L170 66"
              stroke="rgba(0,0,0,0.14)"
              strokeWidth="1.2"
              fill="none"
            />
            {/* Drape folds */}
            <path
              d="M98 118 Q94 200 100 280 M162 118 Q166 200 160 280"
              stroke="rgba(0,0,0,0.09)"
              strokeWidth="2"
              fill="none"
            />
            {/* Ribbed Crewneck */}
            <path
              d="M92 56 C106 74, 154 74, 168 56 C156 86, 104 86, 92 56 Z"
              fill={palette.rib}
            />
            {/* Cuff & Hem Stitching */}
            <path d="M18 136 L58 156" stroke="rgba(0,0,0,0.22)" strokeWidth="3" />
            <path d="M242 136 L202 156" stroke="rgba(0,0,0,0.22)" strokeWidth="3" />
            <line x1="70" y1="274" x2="190" y2="274" stroke="rgba(0,0,0,0.18)" strokeWidth="2" />

            {/* Minimalist Streetwear Graphic */}
            {kind === 'classic-tee-black' ? (
              <g transform="translate(130 148)">
                <text
                  textAnchor="middle"
                  fill={palette.ink}
                  fontSize="26"
                  fontWeight="700"
                  letterSpacing="3"
                  fontFamily="Barlow Condensed, sans-serif"
                >
                  SOUL
                </text>
                <text
                  y="16"
                  textAnchor="middle"
                  fill={palette.subInk}
                  fontSize="8"
                  fontWeight="600"
                  letterSpacing="3.4"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  CLOTHING
                </text>
                <line x1="-22" y1="26" x2="22" y2="26" stroke={palette.subInk} strokeWidth="1" />
              </g>
            ) : (
              <g transform="translate(130 154)">
                <circle
                  r="34"
                  fill="none"
                  stroke={palette.ink}
                  strokeWidth="1.4"
                  opacity="0.82"
                />
                <text
                  y="-2"
                  textAnchor="middle"
                  fill={palette.ink}
                  fontSize="20"
                  fontWeight="700"
                  letterSpacing="2"
                  fontFamily="Barlow Condensed, sans-serif"
                >
                  ZENITH
                </text>
                <text
                  y="12"
                  textAnchor="middle"
                  fill={palette.subInk}
                  fontSize="6.5"
                  fontWeight="600"
                  letterSpacing="1.8"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  WEAR YOUR SOUL
                </text>
              </g>
            )}
          </g>
        ) : (
          <g>
            {/* Heavyweight Hoodie Silhouette */}
            {/* Back Hood */}
            <path
              d="M84 74 C82 26, 178 26, 176 74 Z"
              fill={palette.shade}
              stroke="rgba(0,0,0,0.08)"
              strokeWidth="1"
            />
            {/* Inner hood recess */}
            <path
              d="M98 76 C100 42, 160 42, 162 76 C146 92, 114 92, 98 76 Z"
              fill={kind === 'hoodie-chalk' ? '#bfb9ae' : '#111316'}
            />
            {/* Torso & Sleeves */}
            <path
              d="M86 72 L42 96 L20 226 L56 230 L74 140 L72 280 L188 280 L186 140 L204 230 L240 226 L218 96 L174 72 C154 92, 106 92, 86 72 Z"
              fill={`url(#grad-${kind})`}
              stroke="rgba(0,0,0,0.08)"
              strokeWidth="1"
            />
            {/* Ribbed Cuffs & Waistband */}
            <rect x="72" y="264" width="116" height="18" rx="3" fill={palette.rib} />
            <path d="M20 224 L56 228 L54 242 L22 238 Z" fill={palette.rib} />
            <path d="M240 224 L204 228 L206 242 L238 238 Z" fill={palette.rib} />
            {/* Kangaroo Pocket */}
            <path
              d="M92 206 L168 206 L174 252 L86 252 Z"
              fill={`url(#fold-${kind})`}
              stroke="rgba(0,0,0,0.14)"
              strokeWidth="1"
            />
            {/* Minimal Chest Mark */}
            <text
              x="130"
              y="148"
              textAnchor="middle"
              fill={palette.ink}
              fontSize="21"
              fontWeight="700"
              letterSpacing="3"
              fontFamily="Barlow Condensed, sans-serif"
            >
              {kind === 'hoodie-chalk' ? 'SOULOUT' : 'SHADOW'}
            </text>
            <text
              x="130"
              y="162"
              textAnchor="middle"
              fill={palette.subInk}
              fontSize="6.5"
              fontWeight="600"
              letterSpacing="2.2"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              420 GSM FLEECE
            </text>
            {/* Subtle hem woven tag */}
            <rect x="166" y="268" width="14" height="8" rx="1" fill="#111315" />
          </g>
        )}
      </svg>
    </div>
  );
}
