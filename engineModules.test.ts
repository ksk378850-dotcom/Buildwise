import { describe, expect, it } from 'vitest';
import gamesJson from '../../data/games.json';
import partsJson from '../../data/parts.json';
import type { GameBenchmark, Part } from '../../types';
import { fullCompatible, passesQualityFloor } from '../compatible';
import { estimateFps, getEffectiveGpuScore } from '../fps';
import { requiredWatts } from '../psu';

const parts = partsJson as Part[];
const games = gamesJson as GameBenchmark[];

describe('psu.ts', () => {
  it('computes 1.35x safety headroom rounded up to nearest 50W using PPT + board power', () => {
    const cpu = parts.find((p) => p.id === 'cpu-r5-5600')!;
    const gpu = parts.find((p) => p.id === 'gpu-rtx-4060')!;
    expect(requiredWatts(cpu, gpu)).toBe(400);
  });

  it('omits GPU draw for iGPU-only builds', () => {
    const cpu = parts.find((p) => p.id === 'cpu-r5-5600g')!;
    expect(requiredWatts(cpu)).toBe(250);
  });
});

describe('compatible.ts quality floors & edge cases', () => {
  it('hard-rejects Tier-1 parts in any category', () => {
    const tier1Psu: Part = {
      ...parts.find((p) => p.category === 'PSU')!,
      id: 'psu-ewaste',
      quality_tier: 1,
    };
    expect(passesQualityFloor(tier1Psu)).toBe(false);
  });

  it('hard-rejects sub-500GB SSDs and low-tier DRAM-less SSDs', () => {
    const baseSsd = parts.find((p) => p.category === 'SSD')!;
    expect(
      passesQualityFloor({
        ...baseSsd,
        specs: { capacity_gb: 256, nvme: true, dram: true },
      }),
    ).toBe(false);
    expect(
      passesQualityFloor({
        ...baseSsd,
        quality_tier: 3,
        specs: { capacity_gb: 500, nvme: true, dram: false },
      }),
    ).toBe(false);
  });

  it('rejects cases with cooler clearance below 150mm', () => {
    const cpu = parts.find((p) => p.id === 'cpu-r5-5600')!;
    const mobo = parts.find((p) => p.id === 'mobo-msi-b450m')!;
    const ram = parts.find((p) => p.id === 'ram-gskill-16-d4')!;
    const gpu = parts.find((p) => p.id === 'gpu-rx-6600')!;
    const ssd = parts.find((p) => p.id === 'ssd-wd-sn580-500')!;
    const psu = parts.find((p) => p.id === 'psu-deepcool-pk550d')!;
    const tinyCase: Part = {
      ...parts.find((p) => p.id === 'case-deepcool-matrexx40')!,
      specs: {
        supported_form_factors: ['mATX', 'ITX'],
        max_gpu_length_mm: 320,
        max_cooler_height_mm: 140,
        supported_psu_form: ['ATX'],
      },
    };

    const res = fullCompatible(
      { CPU: cpu, MOBO: mobo, RAM: ram, GPU: gpu, SSD: ssd, PSU: psu, CASE: tinyCase },
      true,
    );
    expect(res.compatible).toBe(false);
  });
});

describe('fps.ts', () => {
  it('returns reference Ultra FPS for RTX 4060 (score 100) when not CPU-capped', () => {
    const cyberpunk1080 = games.find(
      (g) => g.game_name === 'Cyberpunk 2077' && g.resolution === '1080p',
    )!;
    const est = estimateFps(100, 100, cyberpunk1080, 'ultra');
    expect(est.fps).toBe(cyberpunk1080.ref_fps_ultra);
    expect(est.bottleneck).toBe('GPU');
  });

  it('derives conservative iGPU score when GPU is omitted', () => {
    const r5600g = parts.find((p) => p.id === 'cpu-r5-5600g')!;
    expect(getEffectiveGpuScore(r5600g)).toBe(Math.round(r5600g.perf_score * 0.35));
  });
});
