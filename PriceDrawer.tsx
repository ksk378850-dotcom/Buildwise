import { useEffect } from 'react';
import { formatInr, formatRelativeTime, isListingStale } from '../lib/data/retailers';
import { repo } from '../lib/repo';
import type { Part } from '../lib/types';

interface PriceDrawerProps {
  part: Part | null;
  onClose: () => void;
}

export function PriceDrawer({ part, onClose }: PriceDrawerProps) {
  useEffect(() => {
    if (!part) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [part, onClose]);

  if (!part) return null;

  const listings = repo.getListingsForPart(part.id);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Retailer prices for ${part.name}`}
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-zinc-800 bg-zinc-950 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              {part.category} · Indian Retailer Prices
            </span>
            <h2 className="mt-1 text-lg font-bold text-zinc-50">{part.name}</h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Reference median: {formatInr(part.price_inr)}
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
          {listings.map((listing) => {
            const stale = isListingStale(listing.last_updated);
            return (
              <div
                key={`${listing.part_id}-${listing.retailer}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/80 p-3.5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-zinc-100">{listing.retailer}</span>
                    {!listing.in_stock && (
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-zinc-400">
                        Out of stock
                      </span>
                    )}
                    {stale && (
                      <span className="rounded border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        Stale (&gt;48h)
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-zinc-400">
                    Updated {formatRelativeTime(listing.last_updated)}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-base font-bold text-zinc-50">
                    {formatInr(listing.price_inr)}
                  </div>
                  <a
                    href={listing.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block text-xs font-semibold text-emerald-400 underline-offset-2 hover:underline"
                  >
                    Verify at retailer
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-4 border-t border-zinc-800 pt-3 text-[11px] text-zinc-500">
          Prices reflect seed snapshots in INR and may vary with GST invoices, bank offers, or local stock. Always verify live pricing before ordering.
        </p>
      </div>
    </div>
  );
}
