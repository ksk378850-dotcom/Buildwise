import type { Category, Goal, Part, PartialBuild } from '../types';

/**
 * Build evaluation weights by workload goal.
 * Intentionally distinct from candidate-seeding budget allocation in allocate.ts.
 */
export const SCORING_WEIGHTS: Readonly<Record<Goal, Readonly<Record<Category, number>>>> = {
  gaming: {
    GPU: 0.45,
    CPU: 0.22,
    RAM: 0.08,
    SSD: 0.09,
    MOBO: 0.05,
    PSU: 0.06,
    CASE: 0.05,
  },
  editing: {
    CPU: 0.34,
    GPU: 0.22,
    RAM: 0.16,
    SSD: 0.14,
    MOBO: 0.05,
    PSU: 0.05,
    CASE: 0.04,
  },
};

/**
 * Computes the weighted performance score of a partial or complete build as
 * `Σ weight[cat] * part.perf_score` over all populated categories.
 *
 * @param build - Partial or complete map of selected parts by category.
 * @param goal - Target workload ('gaming' | 'editing').
 * @returns Composite numeric score (higher is better).
 */
export function scoreBuild(build: PartialBuild, goal: Goal): number {
  const weights = SCORING_WEIGHTS[goal];
  let total = 0;

  for (const [category, part] of Object.entries(build) as Array<[Category, Part | undefined]>) {
    if (part !== undefined) {
      total += weights[category] * part.perf_score;
    }
  }

  return total;
}

/**
 * Computes the sum of reference INR prices for all populated parts in a build.
 *
 * @param build - Partial or complete map of selected parts by category.
 * @returns Total build cost in INR.
 */
export function totalBuildCost(build: PartialBuild): number {
  let total = 0;
  for (const part of Object.values(build)) {
    if (part !== undefined) {
      total += part.price_inr;
    }
  }
  return total;
}
