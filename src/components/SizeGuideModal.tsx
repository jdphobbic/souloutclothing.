import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Ruler, X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import type { AllowedSize } from '../utils/security';

export type FitCut = 'oversized' | 'standard';
export type UnitSystem = 'in' | 'cm';
export type FitPreference = 'fitted' | 'regular' | 'relaxed';

interface SizeRowCm {
  size: AllowedSize;
  chest: number; // full chest circumference in cm
  length: number; // body length from high shoulder point in cm
  shoulder: number; // shoulder seam to shoulder seam in cm
  sleeve: number; // sleeve length from shoulder seam in cm
}

const SIZE_CHART_CM: Record<FitCut, SizeRowCm[]> = {
  oversized: [
    { size: 'S', chest: 112, length: 70, shoulder: 52, sleeve: 23 },
    { size: 'M', chest: 118, length: 72.5, shoulder: 54.5, sleeve: 24 },
    { size: 'L', chest: 124, length: 75, shoulder: 57, sleeve: 25 },
    { size: 'XL', chest: 130, length: 77.5, shoulder: 59.5, sleeve: 26 },
  ],
  standard: [
    { size: 'S', chest: 100, length: 67.5, shoulder: 45.5, sleeve: 20.5 },
    { size: 'M', chest: 106, length: 70, shoulder: 47.5, sleeve: 21.5 },
    { size: 'L', chest: 112, length: 72.5, shoulder: 49.5, sleeve: 22.5 },
    { size: 'XL', chest: 118, length: 75, shoulder: 51.5, sleeve: 23.5 },
  ],
};

function formatMeasure(cm: number, unit: UnitSystem): string {
  if (unit === 'cm') {
    return `${Number(cm.toFixed(1))} cm`;
  }
  const inches = cm / 2.54;
  return `${inches.toFixed(1)}"`;
}

function formatHeight(cm: number, unit: UnitSystem): string {
  if (unit === 'cm') {
    return `${Math.round(cm)} cm`;
  }
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const rem = totalInches % 12;
  return `${feet}' ${rem}"`;
}

function formatWeight(kg: number, unit: UnitSystem): string {
  if (unit === 'cm') {
    return `${Math.round(kg)} kg`;
  }
  return `${Math.round(kg * 2.20462)} lb`;
}

interface FitRecommendation {
  size: AllowedSize;
  betweenWith: AllowedSize | null;
  note: string;
}

function calculateFitRecommendation(
  heightCm: number,
  weightKg: number,
  cut: FitCut,
  preference: FitPreference
): FitRecommendation {
  const safeH = Math.min(205, Math.max(150, heightCm));
  const safeW = Math.min(130, Math.max(42, weightKg));

  // Combined weighted body index calibrated for streetwear sizing (S=0..XL=3)
  const heightScore = (safeH - 160) / 10; // 160->0, 170->1, 180->2, 190->3
  const weightScore = (safeW - 54) / 12.5; // 54->0, 66.5->1, 79->2, 91.5->3
  let score = heightScore * 0.34 + weightScore * 0.66;

  // Oversized cuts are intentionally roomier, so slightly lower index shift prevents drowning
  if (cut === 'oversized') {
    score -= 0.18;
  }

  // Preference adjustment
  if (preference === 'fitted') {
    score -= 0.42;
  } else if (preference === 'relaxed') {
    score += 0.42;
  }

  const sizes: AllowedSize[] = ['S', 'M', 'L', 'XL'];
  const clamped = Math.min(3, Math.max(0, score));
  const roundedIdx = Math.round(clamped);
  const primary = sizes[roundedIdx];

  const distFromCenter = clamped - roundedIdx;
  let betweenWith: AllowedSize | null = null;
  if (distFromCenter > 0.28 && roundedIdx < 3) {
    betweenWith = sizes[roundedIdx + 1];
  } else if (distFromCenter < -0.28 && roundedIdx > 0) {
    betweenWith = sizes[roundedIdx - 1];
  }

  const cutLabel = cut === 'oversized' ? 'Oversized cut' : 'Standard cut';
  const note = betweenWith
    ? `Right between ${primary} and ${betweenWith} for our ${cutLabel.toLowerCase()}. Choose ${primary} for ${
        roundedIdx < sizes.indexOf(betweenWith) ? 'a cleaner shoulder line' : 'extra drape'
      }.`
    : preference === 'fitted'
      ? `Close, structured proportions tailored for our ${cutLabel.toLowerCase()}.`
      : preference === 'relaxed'
        ? `Generous shoulder drop and boxy drape tailored for our ${cutLabel.toLowerCase()}.`
        : `Balanced signature Soul Clothing silhouette in our ${cutLabel.toLowerCase()}.`;

  return { size: primary, betweenWith, note };
}

function MeasurementDiagram() {
  return (
    <svg
      viewBox="0 0 220 150"
      className="w-full max-w-[200px] h-auto text-[#111315]"
      fill="none"
      aria-label="Garment measurement guide diagram showing A Chest, B Length, C Shoulder, and D Sleeve"
    >
      {/* Flat tee outline */}
      <path
        d="M78 24 L42 38 L22 72 L46 82 L58 60 L58 134 L162 134 L162 60 L174 82 L198 72 L178 38 L142 24 C132 36, 88 36, 78 24 Z"
        fill="#f3f4f6"
        stroke="#8d949e"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Collar inner line */}
      <path d="M78 24 C88 41, 132 41, 142 24" stroke="#8d949e" strokeWidth="1.2" />

      {/* A: Chest */}
      <line x1="60" y1="74" x2="160" y2="74" stroke="#111315" strokeWidth="1.2" strokeDasharray="3 2" />
      <circle cx="110" cy="74" r="8" fill="#111315" />
      <text x="110" y="77.5" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700">
        A
      </text>

      {/* B: Length */}
      <line x1="128" y1="29" x2="128" y2="132" stroke="#111315" strokeWidth="1.2" strokeDasharray="3 2" />
      <circle cx="128" cy="108" r="8" fill="#111315" />
      <text x="128" y="111.5" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700">
        B
      </text>

      {/* C: Shoulder */}
      <line x1="44" y1="36" x2="176" y2="36" stroke="#4c5158" strokeWidth="1.1" strokeDasharray="2 2" />
      <circle cx="110" cy="48" r="8" fill="#4c5158" />
      <text x="110" y="51.5" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700">
        C
      </text>

      {/* D: Sleeve */}
      <line x1="178" y1="40" x2="195" y2="70" stroke="#111315" strokeWidth="1.2" />
      <circle cx="195" cy="46" r="8" fill="#111315" />
      <text x="195" y="49.5" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700">
        D
      </text>
    </svg>
  );
}

interface SizeGuideModalProps {
  open: boolean;
  initialCut?: FitCut;
  canApplySize?: boolean;
  onApplySize?: (size: AllowedSize) => void;
  onClose: () => void;
}

export function SizeGuideModal({
  open,
  initialCut = 'oversized',
  canApplySize = false,
  onApplySize,
  onClose,
}: SizeGuideModalProps) {
  const modalRef = useRef<HTMLDivElement | null>(null);
  const [cut, setCut] = useState<FitCut>(initialCut);
  const [unit, setUnit] = useState<UnitSystem>('in');
  const [heightCm, setHeightCm] = useState(175);
  const [weightKg, setWeightKg] = useState(72);
  const [preference, setPreference] = useState<FitPreference>('regular');

  useFocusTrap(open, modalRef, onClose);

  useEffect(() => {
    if (open) {
      setCut(initialCut);
    }
  }, [open, initialCut]);

  const recommendation = useMemo(
    () => calculateFitRecommendation(heightCm, weightKg, cut, preference),
    [heightCm, weightKg, cut, preference]
  );

  if (!open) return null;

  const rows = SIZE_CHART_CM[cut];

  return (
    <div
      className="fixed inset-0 z-[55] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Size Guide and Fit Calculator"
      aria-live="polite"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-black/45 cursor-pointer"
        aria-label="Close size guide overlay"
        tabIndex={-1}
      />

      <div
        ref={modalRef}
        tabIndex={-1}
        className="relative z-10 w-full max-w-3xl bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden animate-fade-up outline-none"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#e5e7eb] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <Ruler className="w-5 h-5 text-[#111315]" aria-hidden="true" />
            <div>
              <h2
                style={{ fontFamily: 'var(--font-display)' }}
                className="text-2xl sm:text-[26px] font-bold tracking-[0.04em] text-[#111315] leading-none"
              >
                SIZE GUIDE & FIT CALCULATOR
              </h2>
              <p className="text-[11px] text-[#6d737c] mt-1">
                Compare Oversized and Standard measurements in inches or centimetres.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-[#4c5158] hover:text-[#111315] hover:bg-[#f2f4f6] transition-colors cursor-pointer shrink-0"
            aria-label="Close size guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* Cut & Unit segmented controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Select garment cut"
              className="inline-flex items-center p-1 bg-[#eef0f3] rounded-full"
            >
              <button
                type="button"
                onClick={() => setCut('oversized')}
                aria-pressed={cut === 'oversized'}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  cut === 'oversized'
                    ? 'bg-[#111315] text-white shadow-sm'
                    : 'text-[#4c5158] hover:text-[#111315]'
                }`}
              >
                Oversized Cut
              </button>
              <button
                type="button"
                onClick={() => setCut('standard')}
                aria-pressed={cut === 'standard'}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  cut === 'standard'
                    ? 'bg-[#111315] text-white shadow-sm'
                    : 'text-[#4c5158] hover:text-[#111315]'
                }`}
              >
                Standard Cut
              </button>
            </div>

            <div
              role="group"
              aria-label="Select measurement unit"
              className="inline-flex items-center p-1 bg-[#eef0f3] rounded-full"
            >
              <button
                type="button"
                onClick={() => setUnit('in')}
                aria-pressed={unit === 'in'}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  unit === 'in'
                    ? 'bg-white text-[#111315] shadow-sm'
                    : 'text-[#6d737c] hover:text-[#111315]'
                }`}
              >
                in
              </button>
              <button
                type="button"
                onClick={() => setUnit('cm')}
                aria-pressed={unit === 'cm'}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  unit === 'cm'
                    ? 'bg-white text-[#111315] shadow-sm'
                    : 'text-[#6d737c] hover:text-[#111315]'
                }`}
              >
                cm
              </button>
            </div>
          </div>

          {/* Interactive Fit Recommendation Calculator */}
          <div className="bg-[#f8f9fa] border border-[#e5e7eb] rounded-xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-7 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="fit-height" className="font-semibold text-[#111315]">
                    Height
                  </label>
                  <span className="font-semibold text-[#111315] tabular-nums">
                    {formatHeight(heightCm, unit)}
                  </span>
                </div>
                <input
                  id="fit-height"
                  type="range"
                  min={150}
                  max={205}
                  step={1}
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="w-full accent-[#111315] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-[#8a9099] tabular-nums mt-0.5">
                  <span>{formatHeight(150, unit)}</span>
                  <span>{formatHeight(205, unit)}</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="fit-weight" className="font-semibold text-[#111315]">
                    Weight
                  </label>
                  <span className="font-semibold text-[#111315] tabular-nums">
                    {formatWeight(weightKg, unit)}
                  </span>
                </div>
                <input
                  id="fit-weight"
                  type="range"
                  min={42}
                  max={130}
                  step={1}
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full accent-[#111315] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-[#8a9099] tabular-nums mt-0.5">
                  <span>{formatWeight(42, unit)}</span>
                  <span>{formatWeight(130, unit)}</span>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#111315] mb-2">Preferred Fit</p>
                <div className="grid grid-cols-3 gap-2">
                  {(['fitted', 'regular', 'relaxed'] as const).map((pref) => {
                    const active = preference === pref;
                    const label = pref.charAt(0).toUpperCase() + pref.slice(1);
                    return (
                      <button
                        key={pref}
                        type="button"
                        onClick={() => setPreference(pref)}
                        aria-pressed={active}
                        className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#111315] text-white border-[#111315]'
                            : 'bg-white text-[#4c5158] border-[#dfe2e6] hover:border-[#111315] hover:text-[#111315]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Live recommendation output */}
            <div className="md:col-span-5 bg-white border border-[#e5e7eb] rounded-xl p-4 flex flex-col justify-between gap-3">
              <div>
                <p className="text-[11px] text-[#6d737c]">
                  Recommended Size · {cut === 'oversized' ? 'Oversized' : 'Standard'}
                </p>
                <div className="flex items-baseline gap-2.5 mt-1">
                  <span
                    style={{ fontFamily: 'var(--font-display)' }}
                    className="text-5xl font-bold text-[#111315] leading-none"
                    aria-live="polite"
                  >
                    {recommendation.size}
                  </span>
                  {recommendation.betweenWith && (
                    <span className="text-xs text-[#6d737c]">
                      / close to {recommendation.betweenWith}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#4c5158] leading-relaxed mt-2.5">
                  {recommendation.note}
                </p>
              </div>

              {canApplySize && onApplySize && (
                <button
                  type="button"
                  onClick={() => {
                    onApplySize(recommendation.size);
                    onClose();
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 bg-[#111315] hover:bg-[#262a30] text-white text-xs font-medium py-2.5 px-4 rounded-full transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Select Size {recommendation.size}</span>
                </button>
              )}
            </div>
          </div>

          {/* Measurement Table + Diagram */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 overflow-x-auto">
              <div className="flex items-baseline justify-between mb-2">
                <h3 className="text-xs font-semibold text-[#111315]">
                  {cut === 'oversized' ? 'Oversized Tee / Hoodie' : 'Standard Tee'} Measurements
                </h3>
                <span className="text-[11px] text-[#6d737c]">Values in {unit}</span>
              </div>

              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#dfe2e6] text-[#6d737c]">
                    <th className="py-2.5 pr-3 font-medium">Size</th>
                    <th className="py-2.5 px-2 font-medium">A · Chest</th>
                    <th className="py-2.5 px-2 font-medium">B · Length</th>
                    <th className="py-2.5 px-2 font-medium">C · Shoulder</th>
                    <th className="py-2.5 pl-2 font-medium text-right">D · Sleeve</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef0f2]">
                  {rows.map((row) => {
                    const isRec = row.size === recommendation.size;
                    return (
                      <tr
                        key={row.size}
                        className={
                          isRec
                            ? 'bg-[#f1f3f5] font-semibold text-[#111315]'
                            : 'text-[#4c5158] hover:bg-[#fafafa]'
                        }
                      >
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <span className="text-[#111315] font-semibold">{row.size}</span>
                          {isRec && (
                            <span className="ml-2 text-[10px] font-medium text-[#1f5132]">
                              Match
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-2 tabular-nums whitespace-nowrap">
                          {formatMeasure(row.chest, unit)}
                        </td>
                        <td className="py-3 px-2 tabular-nums whitespace-nowrap">
                          {formatMeasure(row.length, unit)}
                        </td>
                        <td className="py-3 px-2 tabular-nums whitespace-nowrap">
                          {formatMeasure(row.shoulder, unit)}
                        </td>
                        <td className="py-3 pl-2 tabular-nums text-right whitespace-nowrap">
                          {formatMeasure(row.sleeve, unit)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <p className="text-[11px] text-[#6d737c] mt-3 leading-relaxed">
                Chest is measured around the fullest width (pit-to-pit × 2). Heavyweight cotton garments may allow ±0.5&quot; (1.2 cm) tolerance.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-col items-center bg-[#fafafa] border border-[#e5e7eb] rounded-xl p-4">
              <MeasurementDiagram />
              <div className="w-full grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] text-[#4c5158] mt-3">
                <span><strong>A</strong> Chest round</span>
                <span><strong>B</strong> Body length</span>
                <span><strong>C</strong> Drop shoulder</span>
                <span><strong>D</strong> Sleeve length</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
