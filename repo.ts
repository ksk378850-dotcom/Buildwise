import gamesJson from './data/games.json';
import partsJson from './data/parts.json';
import { SEED_LISTINGS } from './data/retailers';
import type { GameBenchmark, Listing, Part } from './types';

export interface BuildWiseRepo {
  getParts(): readonly Part[];
  getGames(): readonly GameBenchmark[];
  getListingsForPart(partId: string): Listing[];
  getBestListingForPart(partId: string): Listing | null;
}

class JsonRepo implements BuildWiseRepo {
  private readonly parts: readonly Part[] = partsJson as Part[];
  private readonly games: readonly GameBenchmark[] = gamesJson as GameBenchmark[];
  private readonly listingsByPart: Map<string, Listing[]>;

  constructor() {
    this.listingsByPart = new Map<string, Listing[]>();
    for (const listing of SEED_LISTINGS) {
      const existing = this.listingsByPart.get(listing.part_id) ?? [];
      existing.push(listing);
      this.listingsByPart.set(listing.part_id, existing);
    }
    for (const list of this.listingsByPart.values()) {
      list.sort((a, b) => {
        if (a.in_stock !== b.in_stock) return a.in_stock ? -1 : 1;
        return a.price_inr - b.price_inr;
      });
    }
  }

  getParts(): readonly Part[] {
    return this.parts;
  }

  getGames(): readonly GameBenchmark[] {
    return this.games;
  }

  getListingsForPart(partId: string): Listing[] {
    return [...(this.listingsByPart.get(partId) ?? [])];
  }

  getBestListingForPart(partId: string): Listing | null {
    const listings = this.listingsByPart.get(partId);
    if (!listings || listings.length === 0) return null;
    return listings.find((l) => l.in_stock) ?? listings[0];
  }
}

/*
 * Optional Supabase Adapter Stub (Pluggable — Zero API Keys Needed in v1)
 *
 * import { createClient, type SupabaseClient } from '@supabase/supabase-js';
 *
 * export class SupabaseRepo {
 *   private client: SupabaseClient;
 *
 *   constructor(url: string, anonKey: string) {
 *     this.client = createClient(url, anonKey);
 *   }
 *
 *   async fetchParts(): Promise<Part[]> {
 *     const { data, error } = await this.client.from('parts').select('*').eq('in_stock', true);
 *     if (error) throw error;
 *     return (data ?? []) as Part[];
 *   }
 *
 *   async fetchListings(partId: string): Promise<Listing[]> {
 *     const { data, error } = await this.client
 *       .from('listings')
 *       .select('*')
 *       .eq('part_id', partId)
 *       .order('price_inr', { ascending: true });
 *     if (error) throw error;
 *     return (data ?? []) as Listing[];
 *   }
 * }
 */

export const repo: BuildWiseRepo = new JsonRepo();
