import { formatInr, isListingStale } from '../lib/data/retailers';
import { repo } from '../lib/repo';
import type { Category, Part } from '../lib/types';

interface PartRowProps {
  part: Part;
  isOverridden?: boolean;
  onOpenPrices: (part: Part) => void;
  onSwapPart?: (category: Category) => void;
}

function CategoryIcon({ category }: { category: Category }) {
  const paths: Record<Category, string> = {
    CPU: 'M9 3v2m6-2v2M9 19v2m6-2v2M3 9h2m-2 6h2m14-6h2m-2 6h2M7 7h10v10H7V7z',
    GPU: 'M4 7h16v10H4V7zm4 5a2 2 0 104 0 2 2 0 00-4 0zm6 0a2 2 0 104 0 2 2 0 00-4 0z',
    MOBO: 'M4 4h16v16H4V4zm3 3h4v4H7V7zm6 0h4v2h-4V7zm0 4h4v2h-4v-2zm-6 4h10v2H7v-2z',
    RAM: 'M3 8h18v8H3V8zm3 8v2m4-2v2m4-2v2m4-2v2',
    SSD: 'M4 6h16v12H4V6zm3 3h6v2H7V9zm0 4h10v2H7v-2z',
    PSU: 'M13 3L4 14h7l-1 7 9-11h-7l1-7z',
    CASE: 'M6 3h12v18H6V3zm3 4h6m-6 4h6m-3 6h.01',
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 text-emerald-400"
      aria-hidden="true"
    >
      <path d={paths[category]} />
    </svg>
  );
}

function summarizeSpecs(part: Part): string {
  const s = part.specs;
  switch (part.category) {
    case 'CPU':
      return `${s.socket ?? ''} · ${s.cores ?? '?'}C/${s.threads ?? '?'}T · ${s.measured_ppt_watts ?? 65}W PPT${s.igpu ? ' · iGPU' : ''}`;
    case 'GPU':
      return `${s.vram_gb ?? '?'}GB VRAM · ${s.board_power_watts ?? '?'}W · ${s.length_mm ?? '?'}mm`;
    case 'MOBO':
      return `${s.socket ?? ''} · ${s.form_factor ?? ''} · ${s.ram_type ?? ''} · ${s.m2_slots ?? 0}x M.2`;
    case 'RAM':
      return `${s.capacity_gb ?? '?'}GB (${s.sticks ?? '?'}x) · ${s.type ?? ''} · ${s.speed_mt ?? '?'} MT/s`;
    case 'SSD':
      return `${s.capacity_gb ?? '?'}GB · ${s.nvme ? 'NVMe' : 'SATA'} · ${s.dram ? 'DRAM Cache' : 'HMB'}`;
    case 'PSU':
      return `${s.wattage ?? '?'}W · ${s.efficiency ?? ''} · ${s.psu_form_factor ?? ''}`;
    case 'CASE':
      return `${(s.supported_form_factors ?? []).join('/')} · Max GPU ${s.max_gpu_length_mm ?? '?'}mm`;
  }
}

export function PartRow({ part, isOverridden = false, onOpenPrices, onSwapPart }: PartRowProps) {
  const bestListing = repo.getBestListingForPart(part.id);
  const stale = bestListing ? isListingStale(bestListing.last_updated) : false;

  return (
    <div className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 transition hover:border-zinc-700 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3.5">
        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950">
          <CategoryIcon category={part.category} />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-zinc-800 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-zinc-300">
              {part.category}
            </span>
            <span className="text-xs font-medium text-zinc-500">Tier {part.quality_tier}/5</span>
            {isOverridden && (
              <span className="rounded border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                Custom swap
              </span>
            )}
            {stale && (
              <span className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                Stale price (&gt;48h)
              </span>
            )}
          </div>
          <h3 className="mt-1 text-base font-bold text-zinc-100">{part.name}</h3>
          <p className="mt-0.5 text-xs text-zinc-400">{summarizeSpecs(part)}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-zinc-800 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
        <div className="text-left sm:text-right">
          <div className="text-lg font-bold text-zinc-50">{formatInr(part.price_inr)}</div>
          {bestListing && (
            <div className="text-xs text-emerald-400">
              Best: {formatInr(bestListing.price_inr)} at {bestListing.retailer}
            </div>
          )}
        </div>
        <div className="flex gap-2">
          {onSwapPart && (
            <button
              type="button"
              onClick={() => onSwapPart(part.category)}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-sky-400 hover:text-sky-300"
            >
              Swap
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenPrices(part)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-emerald-400 hover:text-emerald-300"
          >
            Compare retailers
          </button>
        </div>
      </div>
    </div>
  );
}
