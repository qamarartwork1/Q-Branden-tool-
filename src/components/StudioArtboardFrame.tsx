import type { ReactNode } from 'react';
import type { CanvasZoom, ProofMode } from '../types/card';
import { buildArtboardFilter } from '../utils/printPipeline';

interface StudioArtboardFrameProps {
  showRulers: boolean;
  zoom: CanvasZoom;
  brightness: number;
  contrast: number;
  saturation: number;
  proofMode: ProofMode;
  dimensionLabel: string;
  children: ReactNode;
}

const PROOF_BADGES: Record<ProofMode, { label: string; className: string } | null> = {
  rgb: null,
  cmyk_soft: {
    label: 'بروفة مطبعة CMYK (FOGRA39)',
    className: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  grayscale: {
    label: 'معاينة أبيض وأسود / ختم حراري',
    className: 'bg-slate-800 text-white border-slate-600',
  },
  ink_warning: {
    label: 'وضع فحص التباين وكثافة الحبر',
    className: 'bg-rose-100 text-rose-900 border-rose-300',
  },
};

export function StudioArtboardFrame({
  showRulers,
  zoom,
  brightness,
  contrast,
  saturation,
  proofMode,
  dimensionLabel,
  children,
}: StudioArtboardFrameProps) {
  const filterStr = buildArtboardFilter(brightness, contrast, saturation, proofMode);
  const scale = zoom / 100;
  const ticks = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const proofBadge = PROOF_BADGES[proofMode];

  return (
    <div className="relative w-full overflow-x-auto rounded-2xl border border-slate-200/90 bg-slate-100/85 p-3 sm:p-5">
      {proofBadge && (
        <div className="no-print mb-2.5 flex items-center justify-center">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-bold ${proofBadge.className}`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {proofBadge.label}
          </span>
        </div>
      )}

      {showRulers && (
        <div
          aria-hidden="true"
          className="pointer-events-none mb-2 flex h-5 items-end justify-between rounded bg-white/90 px-2 font-mono text-[9px] font-bold text-slate-500 ring-1 ring-slate-200"
          dir="ltr"
        >
          {ticks.map((t) => (
            <div key={t} className="flex flex-col items-center">
              <span>{t}%</span>
              <span className="h-1.5 w-px bg-slate-400" />
            </div>
          ))}
        </div>
      )}

      <div className="relative flex min-h-[160px] items-center justify-center">
        {showRulers && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 rounded-xl opacity-35"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(11,58,120,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(11,58,120,0.45) 1px, transparent 1px)',
              backgroundSize: '33.33% 33.33%',
            }}
          />
        )}

        <div
          className="w-full origin-top transition-transform duration-200"
          style={{
            transform: scale === 1 ? undefined : `scale(${scale})`,
            filter: filterStr,
          }}
        >
          {children}
        </div>
      </div>

      {(showRulers || proofMode !== 'rgb') && (
        <div
          className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[10px] font-semibold text-slate-500"
          dir="ltr"
        >
          <span>{dimensionLabel}</span>
          <span>
            ZOOM {zoom}% · PROOF {proofMode.toUpperCase()} · {brightness}/{contrast}/{saturation}
          </span>
        </div>
      )}
    </div>
  );
}
