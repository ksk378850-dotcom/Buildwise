import type { AutoBuildResult, Category, Goal, Part, PartialBuild } from '../types';
import { getCategoryPriceCap } from './allocate';
import { fullCompatible, partialCompatible, passesQualityFloor } from './compatible';
import { scoreBuild, totalBuildCost } from './score';

const BEAM_WIDTH = 400;
const CANDIDATE_LIMIT = 12;
const MAX_OPTIMIZER_ITERATIONS = 50;
const MIN_OPTIMIZER_GAIN = 0.5;

const DGPU_CATEGORY_ORDER: readonly Category[] = [
  'CPU',
  'MOBO',
  'RAM',
  'GPU',
  'SSD',
  'PSU',
  'CASE',
];

const IGPU_CATEGORY_ORDER: readonly Category[] = ['CPU', 'MOBO', 'RAM', 'SSD', 'PSU', 'CASE'];

function getEligiblePool(parts: readonly Part[], category: Category, igpuOnly: boolean): Part[] {
  return parts.filter((part) => {
    if (part.category !== category) return false;
    if (!part.in_stock) return false;
    if (part.quality_tier < 3) return false;
    if (!passesQualityFloor(part)) return false;
    if (igpuOnly && category === 'CPU' && part.specs.igpu !== true) return false;
    if (!igpuOnly && category === 'GPU' && part.specs.igpu === true) return false;
    return true;
  });
}

/**
 * Dynamically computes the lowest INR cost of any fully compatible, in-stock,
 * quality-floor-compliant build that includes a discrete GPU.
 *
 * @param parts - Complete catalog of parts.
 * @returns Minimum INR cost of a valid dGPU build, or Infinity if none exists.
 */
export function computeCheapestDgpuBuildCost(parts: readonly Part[]): number {
  const cpus = getEligiblePool(parts, 'CPU', false).sort((a, b) => a.price_inr - b.price_inr);
  const mobos = getEligiblePool(parts, 'MOBO', false).sort((a, b) => a.price_inr - b.price_inr);
  const rams = getEligiblePool(parts, 'RAM', false).sort((a, b) => a.price_inr - b.price_inr);
  const gpus = getEligiblePool(parts, 'GPU', false).sort((a, b) => a.price_inr - b.price_inr);
  const ssds = getEligiblePool(parts, 'SSD', false).sort((a, b) => a.price_inr - b.price_inr);
  const psus = getEligiblePool(parts, 'PSU', false).sort((a, b) => a.price_inr - b.price_inr);
  const cases = getEligiblePool(parts, 'CASE', false).sort((a, b) => a.price_inr - b.price_inr);

  let minCost = Number.POSITIVE_INFINITY;

  for (const cpu of cpus) {
    if (cpu.price_inr >= minCost) break;
    for (const mobo of mobos) {
      const c2 = cpu.price_inr + mobo.price_inr;
      if (c2 >= minCost) break;
      if (!partialCompatible({ CPU: cpu, MOBO: mobo })) continue;

      for (const ram of rams) {
        const c3 = c2 + ram.price_inr;
        if (c3 >= minCost) break;
        if (!partialCompatible({ CPU: cpu, MOBO: mobo, RAM: ram })) continue;

        for (const gpu of gpus) {
          const c4 = c3 + gpu.price_inr;
          if (c4 >= minCost) break;

          for (const ssd of ssds) {
            const c5 = c4 + ssd.price_inr;
            if (c5 >= minCost) break;
            if (!partialCompatible({ CPU: cpu, MOBO: mobo, RAM: ram, GPU: gpu, SSD: ssd })) {
              continue;
            }

            for (const psu of psus) {
              const c6 = c5 + psu.price_inr;
              if (c6 >= minCost) break;
              const p6: PartialBuild = {
                CPU: cpu,
                MOBO: mobo,
                RAM: ram,
                GPU: gpu,
                SSD: ssd,
                PSU: psu,
              };
              if (!partialCompatible(p6)) continue;

              for (const pcCase of cases) {
                const total = c6 + pcCase.price_inr;
                if (total >= minCost) break;
                const full: PartialBuild = { ...p6, CASE: pcCase };
                if (fullCompatible(full, true).compatible) {
                  minCost = total;
                }
              }
            }
          }
        }
      }
    }
  }

  return minCost;
}

function buildCandidateShortlist(
  parts: readonly Part[],
  category: Category,
  budget: number,
  goal: Goal,
  igpuOnly: boolean,
): Part[] {
  const eligible = getEligiblePool(parts, category, igpuOnly);
  const priceCap = getCategoryPriceCap(budget, goal, category, igpuOnly);

  const shortlist = eligible
    .filter((part) => part.price_inr <= priceCap)
    .sort((a, b) => b.perf_score - a.perf_score || a.price_inr - b.price_inr)
    .slice(0, CANDIDATE_LIMIT);

  if (shortlist.length === 0 && eligible.length > 0) {
    const cheapest = [...eligible].sort((a, b) => a.price_inr - b.price_inr)[0];
    return [cheapest];
  }

  return shortlist;
}

/**
 * Greedy single-part swap optimizer that spends leftover budget after beam search.
 *
 * @param initialBuild - Best build produced by beam search.
 * @param parts - Complete catalog of parts.
 * @param budget - Maximum budget in INR.
 * @param goal - Target workload ('gaming' | 'editing').
 * @param igpuOnly - Whether the build omits a discrete GPU.
 * @returns Optimized build and the number of iterations executed.
 */
export function optimizeLeftover(
  initialBuild: PartialBuild,
  parts: readonly Part[],
  budget: number,
  goal: Goal,
  igpuOnly: boolean,
): { build: PartialBuild; iterations: number } {
  const categories = igpuOnly ? IGPU_CATEGORY_ORDER : DGPU_CATEGORY_ORDER;
  const pools = new Map<Category, Part[]>(
    categories.map((cat) => [cat, getEligiblePool(parts, cat, igpuOnly)]),
  );

  let best: PartialBuild = { ...initialBuild };
  let bestScore = scoreBuild(best, goal);
  let iterations = 0;

  for (let iter = 0; iter < MAX_OPTIMIZER_ITERATIONS; iter++) {
    iterations = iter + 1;
    let improved = false;

    for (const category of categories) {
      const currentPart = best[category];
      const pool = pools.get(category) ?? [];

      for (const candidate of pool) {
        if (currentPart && candidate.id === currentPart.id) {
          continue;
        }

        const trial: PartialBuild = { ...best, [category]: candidate };
        if (totalBuildCost(trial) > budget) {
          continue;
        }

        const trialScore = scoreBuild(trial, goal);
        if (trialScore <= bestScore + MIN_OPTIMIZER_GAIN) {
          continue;
        }

        if (fullCompatible(trial, !igpuOnly).compatible) {
          best = trial;
          bestScore = trialScore;
          improved = true;
        }
      }
    }

    if (!improved) {
      break;
    }
  }

  return { build: best, iterations };
}

/**
 * Generates the single best-value, fully compatible PC build for a given INR
 * budget and workload goal using beam search (width 400) followed by a leftover
 * budget swap optimizer.
 *
 * @param budget - Target maximum budget in INR.
 * @param goal - Workload goal ('gaming' | 'editing').
 * @param parts - Complete catalog of parts.
 * @returns Complete build result, or null if no compatible build fits within budget.
 */
export function autoBuild(
  budget: number,
  goal: Goal,
  parts: readonly Part[],
): AutoBuildResult | null {
  if (!Number.isFinite(budget) || budget <= 0) {
    return null;
  }

  const cheapestDgpuBuildCost = computeCheapestDgpuBuildCost(parts);
  const isIgpuFallback = budget < cheapestDgpuBuildCost;
  const categoryOrder = isIgpuFallback ? IGPU_CATEGORY_ORDER : DGPU_CATEGORY_ORDER;

  let beam: PartialBuild[] = [{}];

  for (const category of categoryOrder) {
    const candidates = buildCandidateShortlist(parts, category, budget, goal, isIgpuFallback);
    if (candidates.length === 0) {
      return null;
    }

    const nextBeam: PartialBuild[] = [];

    for (const state of beam) {
      for (const candidate of candidates) {
        const nextState: PartialBuild = { ...state, [category]: candidate };
        if (totalBuildCost(nextState) > budget) {
          continue;
        }
        if (!partialCompatible(nextState)) {
          continue;
        }
        nextBeam.push(nextState);
      }
    }

    if (nextBeam.length === 0) {
      return null;
    }

    nextBeam.sort(
      (a, b) =>
        scoreBuild(b, goal) - scoreBuild(a, goal) || totalBuildCost(a) - totalBuildCost(b),
    );
    beam = nextBeam.slice(0, BEAM_WIDTH);
  }

  const initialBest = beam.find((candidate) => fullCompatible(candidate, !isIgpuFallback).compatible);
  if (!initialBest) {
    return null;
  }

  const { build: optimizedBuild, iterations } = optimizeLeftover(
    initialBest,
    parts,
    budget,
    goal,
    isIgpuFallback,
  );

  const finalCost = totalBuildCost(optimizedBuild);
  const compatibility = fullCompatible(optimizedBuild, !isIgpuFallback);

  return {
    build: optimizedBuild,
    totalCost: finalCost,
    budget,
    leftover: budget - finalCost,
    score: scoreBuild(optimizedBuild, goal),
    isIgpuFallback,
    cheapestDgpuBuildCost,
    compatibility,
    optimizerIterations: iterations,
  };
}
