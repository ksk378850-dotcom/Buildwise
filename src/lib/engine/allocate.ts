import type { Category, Goal } from '../types';

/**
 * Budget allocation ratios used ONLY to seed per-category candidate shortlists.
 * Intentionally distinct from scoring weights in score.ts.
 */
export const BUDGET_ALLOCATION: Readonly<Record<Goal, Readonly<Record<Category, number>>>> = {
  gaming: {
    GPU: 0.38,
    CPU: 0.22,
    MOBO: 0.12,
    RAM: 0.08,
    SSD: 0.08,
    PSU: 0.07,
    CASE: 0.05,
  },
  editing: {
    GPU: 0.25,
    CPU: 0.32,
    MOBO: 0.11,
    RAM: 0.13,
    SSD: 0.10,
    PSU: 0.05,
    CASE: 0.04,
  },
};

/**
 * Returns the effective budget allocation share for each category.
 *
 * When `igpuOnly` is true (ultra-budget fallback), the GPU share is zeroed and
 * the remaining six category ratios are re-normalized so they sum to 1.0,
 * preventing low-share categories (such as CASE/PSU) from being starved out of
 * the 1.7x candidate cap.
 *
 * @param goal - Target workload ('gaming' | 'editing').
 * @param igpuOnly - Whether the build omits a discrete GPU.
 * @returns Normalized allocation map across all categories.
 */
export function getAllocation(goal: Goal, igpuOnly: boolean): Record<Category, number> {
  const base = BUDGET_ALLOCATION[goal];
  if (!igpuOnly) {
    return { ...base };
  }

  const remainingShare = 1 - base.GPU;
  return {
    CPU: base.CPU / remainingShare,
    GPU: 0,
    MOBO: base.MOBO / remainingShare,
    RAM: base.RAM / remainingShare,
    SSD: base.SSD / remainingShare,
    PSU: base.PSU / remainingShare,
    CASE: base.CASE / remainingShare,
  };
}

/**
 * Computes the maximum candidate price allowed when seeding the beam-search
 * shortlist for a given category (`budget * alloc[category] * 1.7`).
 *
 * @param budget - Total user budget in INR.
 * @param goal - Target workload ('gaming' | 'editing').
 * @param category - Component category being seeded.
 * @param igpuOnly - Whether the build omits a discrete GPU.
 * @returns Maximum INR price for initial candidate inclusion.
 */
export function getCategoryPriceCap(
  budget: number,
  goal: Goal,
  category: Category,
  igpuOnly: boolean,
): number {
  const alloc = getAllocation(goal, igpuOnly);
  return budget * alloc[category] * 1.7;
}
