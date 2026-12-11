import { useEffect } from 'react';
import { formatInr } from '../lib/data/retailers';
import { fullCompatible, passesQualityFloor } from '../lib/engine/compatible';
import type { Category, Part, PartialBuild } from '../lib/types';

interface SwapDrawerProps {
  category: Category | null;
  currentBuild: PartialBuild;
  requireGpu: boolean;
  allParts: readonly Part[];
  onSelect: (category: Category, partId: string) => void;
  onClose: () => void;
}

export function SwapDrawer({
  category,
  currentBuild,
  requireGpu,
  allParts,
  onSelect,
  onClose,
}: SwapDrawerProps) {
  useEffect(() => {
    if (!category) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [category, onClose]);

  if (!category) return null;

  const currentPart = currentBuild[category];
  const candidates = allParts
    .filter((p) => p.category === category && p.in_stock && passesQualityFloor(p))
    .map((part) => {
      const trial: PartialBuild = { ...currentBuild, [category]: part };
      const compat = fullCompatible(trial, requireGpu);
      const delta = currentPart ? part.price_inr - currentPart.price_inr : part.price_inr;
      return { part, compat, delta };
    })
    .sort((a, b) => {
      if (a.compat.compatible !== b.compat.compatible) {
        return a.compat.compatible ? -1 : 1;
      }
      return b.part.perf_score - a.part.perf_score;
    });

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Swap ${category}`}
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-zinc-800 bg-zinc-950 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Customize Build
            </span>
            <h2 className="mt-1 text-lg font-bold text-zinc-50">Swap {category}</h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Compatible alternatives are listed first with live price delta.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-700 px-2.5 py-1 text-xs font-semibold text-zinc-300 hover:border-zinc-500 hover:text-white"
          >
            Close
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
          {candidates.map(({ part, compat, delta }) => {
            const isCurrent = currentPart?.id === part.id;
            const deltaLabel =
              delta === 0
                ? 'Same price'
                : delta > 0
                  ? `+${formatInr(delta)}`
                  : `-${formatInr(Math.abs(delta))}`;

            return (
              <button
                key={part.id}
                type="button"
                disabled={!compat.compatible || isCurrent}
                onClick={() => onSelect(category, part.id)}
                className={`w-full rounded-xl border p-3.5 text-left transition ${
                  isCurrent
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : compat.compatible
                      ? 'border-zinc-800 bg-zinc-900/80 hover:border-emerald-400'
                      : 'cursor-not-allowed border-zinc-900 bg-zinc-950/60 opacity-55'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-zinc-100">{part.name}</div>
                    <div className="mt-0.5 text-xs text-zinc-400">
                      Score {part.perf_score} · Tier {part.quality_tier}/5
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-zinc-50">{formatInr(part.price_inr)}</div>
                    <div
                      className={`text-xs font-semibold ${
                        delta > 0 ? 'text-amber-300' : delta < 0 ? 'text-emerald-400' : 'text-zinc-500'
                      }`}
                    >
                      {isCurrent ? 'Selected' : deltaLabel}
                    </div>
                  </div>
                </div>
                {!compat.compatible && compat.errors[0] && (
                  <p className="mt-2 text-[11px] text-red-400">{compat.errors[0]}</p>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
