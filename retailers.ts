import type { Listing, Part, Retailer } from '../types';
import partsJson from './parts.json';

const RETAILERS: readonly Retailer[] = [
  'Vedant',
  'MDComputers',
  'PrimeABGB',
  'EliteHubs',
  'Amazon',
  'Flipkart',
  'Offline',
];

const RETAILER_SEARCH_URLS: Readonly<Record<Retailer, (query: string) => string>> = {
  Vedant: (q) => `https://www.vedantcomputers.com/index.php?route=product/search&search=${q}`,
  MDComputers: (q) => `https://mdcomputers.in/index.php?route=product/search&search=${q}`,
  PrimeABGB: (q) => `https://www.primeabgb.com/?post_type=product&s=${q}`,
  EliteHubs: (q) => `https://elitehubs.com/search?q=${q}`,
  Amazon: (q) => `https://www.amazon.in/s?k=${q}`,
  Flipkart: (q) => `https://www.flipkart.com/search?q=${q}`,
  Offline: (q) => `https://www.google.com/maps/search/${encodeURIComponent(`PC hardware shop near me ${q}`)}`,
};

function deterministicUnit(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 10_000) / 10_000;
}

function buildSeedListings(parts: readonly Part[]): Listing[] {
  const referenceMs = Date.parse('2025-02-15T12:00:00.000Z');
  const listings: Listing[] = [];

  for (const part of parts) {
    const query = encodeURIComponent(part.name);

    for (const retailer of RETAILERS) {
      const u = deterministicUnit(`${part.id}:${retailer}`);
      const spread = retailer === 'Offline' ? -0.02 + u * 0.05 : -0.03 + u * 0.09;
      const rawPrice = part.price_inr * (1 + spread);
      const roundedPrice = Math.max(500, Math.round(rawPrice / 50) * 50);

      const ageHours = u > 0.8 ? 52 + Math.round((u - 0.8) * 220) : 2 + Math.round(u * 40);
      const lastUpdated = new Date(referenceMs - ageHours * 3_600_000).toISOString();

      listings.push({
        part_id: part.id,
        retailer,
        price_inr: roundedPrice,
        in_stock: part.in_stock && u > 0.08,
        url: RETAILER_SEARCH_URLS[retailer](query),
        last_updated: lastUpdated,
      });
    }
  }

  return listings;
}

export const SEED_LISTINGS: readonly Listing[] = buildSeedListings(partsJson as Part[]);

export const STALE_PRICE_THRESHOLD_HOURS = 48;

export function isListingStale(lastUpdatedIso: string, nowMs = Date.now()): boolean {
  const updatedMs = Date.parse(lastUpdatedIso);
  if (Number.isNaN(updatedMs)) return true;
  return nowMs - updatedMs > STALE_PRICE_THRESHOLD_HOURS * 3_600_000;
}

export function formatRelativeTime(lastUpdatedIso: string, nowMs = Date.now()): string {
  const updatedMs = Date.parse(lastUpdatedIso);
  if (Number.isNaN(updatedMs)) return 'Unknown';
  const diffHours = Math.max(1, Math.round((nowMs - updatedMs) / 3_600_000));
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.round(diffHours / 24);
  return `${diffDays}d ago`;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}
