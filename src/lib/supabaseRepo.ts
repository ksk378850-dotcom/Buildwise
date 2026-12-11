import type { Listing, Part } from './types';

interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export function getSupabaseConfig(): SupabaseConfig | null {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!url || !anonKey) return null;
  return { url: url.replace(/\/$/, ''), anonKey };
}

/**
 * Fetches live parts and retailer listings from Supabase REST API without
 * blocking first paint. Returns null if env vars are unset or the request fails.
 */
export async function fetchLiveCatalog(): Promise<{ parts: Part[]; listings: Listing[] } | null> {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  const headers: HeadersInit = {
    apikey: cfg.anonKey,
    Authorization: `Bearer ${cfg.anonKey}`,
  };

  try {
    const [partsRes, listingsRes] = await Promise.all([
      fetch(`${cfg.url}/rest/v1/parts?select=*&in_stock=eq.true`, { headers }),
      fetch(`${cfg.url}/rest/v1/listings?select=*&order=price_inr.asc`, { headers }),
    ]);

    if (!partsRes.ok || !listingsRes.ok) return null;

    const [parts, listings] = (await Promise.all([partsRes.json(), listingsRes.json()])) as [
      Part[],
      Listing[],
    ];

    if (parts.length === 0) return null;
    return { parts, listings };
  } catch {
    return null;
  }
}
