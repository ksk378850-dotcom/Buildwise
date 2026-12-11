import { describe, expect, it } from 'vitest';
import partsJson from '../../data/parts.json';
import type { Part } from '../../types';
import { autoBuild, computeCheapestDgpuBuildCost, optimizeLeftover } from '../autoBuild';
import { fullCompatible } from '../compatible';
import { requiredWatts } from '../psu';
import { SCORING_WEIGHTS } from '../score';

const parts = partsJson as Part[];

describe('BuildWise autoBuild engine', () => {
  it('returns an iGPU-only build with no GPU part for ₹30,000 gaming', () => {
    const result = autoBuild(30_000, 'gaming', parts);

    expect(result).not.toBeNull();
    expect(result!.isIgpuFallback).toBe(true);
    expect(result!.build.GPU).toBeUndefined();
    expect(result!.build.CPU?.specs.igpu).toBe(true);
    expect(result!.totalCost).toBeLessThanOrEqual(30_000);
    expect(result!.compatibility.compatible).toBe(true);
  });

  it('returns a discrete-GPU build within budget for ₹55,000 gaming', () => {
    const result = autoBuild(55_000, 'gaming', parts);

    expect(result).not.toBeNull();
    expect(result!.isIgpuFallback).toBe(false);
    expect(result!.build.GPU).toBeDefined();
    expect(result!.totalCost).toBeLessThanOrEqual(55_000);
    expect(result!.compatibility.compatible).toBe(true);
  });

  it('applies different CPU/GPU weighting for ₹55,000 editing vs gaming', () => {
    expect(SCORING_WEIGHTS.editing.CPU).toBeGreaterThan(SCORING_WEIGHTS.gaming.CPU);
    expect(SCORING_WEIGHTS.gaming.GPU).toBeGreaterThan(SCORING_WEIGHTS.editing.GPU);

    const gaming = autoBuild(55_000, 'gaming', parts);
    const editing = autoBuild(55_000, 'editing', parts);

    expect(gaming).not.toBeNull();
    expect(editing).not.toBeNull();
    expect(editing!.totalCost).toBeLessThanOrEqual(55_000);
    expect(gaming!.build.GPU!.perf_score).toBeGreaterThan(editing!.build.GPU!.perf_score);
  });

  it('never pairs a Ryzen 5 5600 (AM4) with an LGA1700 motherboard', () => {
    const r5600 = parts.find((p) => p.id === 'cpu-r5-5600')!;
    const lga1700Mobo = parts.find((p) => p.specs.socket === 'LGA1700')!;
    const ramD4 = parts.find((p) => p.id === 'ram-gskill-16-d4')!;
    const gpu = parts.find((p) => p.id === 'gpu-rx-6600')!;
    const ssd = parts.find((p) => p.id === 'ssd-wd-sn580-500')!;
    const psu = parts.find((p) => p.id === 'psu-deepcool-pk550d')!;
    const pcCase = parts.find((p) => p.id === 'case-deepcool-matrexx40')!;

    const check = fullCompatible(
      { CPU: r5600, MOBO: lga1700Mobo, RAM: ramD4, GPU: gpu, SSD: ssd, PSU: psu, CASE: pcCase },
      true,
    );
    expect(check.compatible).toBe(false);

    for (const budget of [55_000, 65_000, 75_000]) {
      const res = autoBuild(budget, 'gaming', parts);
      if (res?.build.CPU?.id === 'cpu-r5-5600') {
        expect(res.build.MOBO?.specs.socket).toBe('AM4');
        expect(res.build.MOBO?.specs.socket).not.toBe('LGA1700');
      }
    }
  });

  it('always selects a PSU with wattage >= requiredWatts(cpu, gpu)', () => {
    const budgets = [30_000, 45_000, 55_000, 75_000, 100_000, 150_000, 200_000];

    for (const budget of budgets) {
      for (const goal of ['gaming', 'editing'] as const) {
        const res = autoBuild(budget, goal, parts);
        expect(res).not.toBeNull();

        const cpu = res!.build.CPU!;
        const gpu = res!.build.GPU;
        const psu = res!.build.PSU!;
        const needed = requiredWatts(cpu, gpu);

        expect(psu.specs.wattage).toBeGreaterThanOrEqual(needed);
      }
    }
  });

  it('leftover optimizer never exceeds budget and respects compatibility', () => {
    const budget = 65_000;
    const baseBuild = autoBuild(50_000, 'gaming', parts)!.build;

    const { build: optimized, iterations } = optimizeLeftover(
      baseBuild,
      parts,
      budget,
      'gaming',
      false,
    );

    const totalCost = Object.values(optimized).reduce((sum, p) => sum + (p?.price_inr ?? 0), 0);
    expect(totalCost).toBeLessThanOrEqual(budget);
    expect(iterations).toBeLessThanOrEqual(50);
    expect(fullCompatible(optimized, true).compatible).toBe(true);
  });

  it('dynamically computes cheapestDgpuBuildCost without a hardcoded threshold', () => {
    const cheapest = computeCheapestDgpuBuildCost(parts);
    expect(cheapest).toBeGreaterThan(30_000);
    expect(cheapest).toBeLessThan(55_000);

    const justBelow = autoBuild(cheapest - 500, 'gaming', parts);
    const exact = autoBuild(cheapest, 'gaming', parts);

    expect(justBelow?.isIgpuFallback).toBe(true);
    expect(exact?.isIgpuFallback).toBe(false);
    expect(exact?.build.GPU).toBeDefined();
  });

  it('enforces 80+ Gold PSU for 12VHPWR GPUs and emits non-blocking BIOS/DDR5-4-stick warnings', () => {
    const rtx4070 = parts.find((p) => p.id === 'gpu-rtx-4070')!;
    const bronze650 = parts.find((p) => p.id === 'psu-cm-mwe650')!;
    const gold750 = parts.find((p) => p.id === 'psu-corsair-rm750e')!;
    const r7700x = parts.find((p) => p.id === 'cpu-r7-7700x')!;
    const b650m = parts.find((p) => p.id === 'mobo-msi-b650m')!;
    const ram64x4 = parts.find((p) => p.id === 'ram-corsair-64-d5-4x')!;
    const ssd = parts.find((p) => p.id === 'ssd-kc3000-1t')!;
    const pcCase = parts.find((p) => p.id === 'case-lancool-216')!;

    const bronzeCheck = fullCompatible(
      { CPU: r7700x, MOBO: b650m, RAM: ram64x4, GPU: rtx4070, SSD: ssd, PSU: bronze650, CASE: pcCase },
      true,
    );
    expect(bronzeCheck.compatible).toBe(false);

    const goldCheck = fullCompatible(
      { CPU: r7700x, MOBO: b650m, RAM: ram64x4, GPU: rtx4070, SSD: ssd, PSU: gold750, CASE: pcCase },
      true,
    );
    expect(goldCheck.compatible).toBe(true);
    expect(goldCheck.warnings.some((w) => w.code === 'DDR5_FOUR_STICKS')).toBe(true);
  });
});
