import type { FpsEstimate, GameBenchmark, Part, Preset } from '../types';

/**
 * Conservative scaling factor for estimating integrated GPU performance from
 * the CPU's `perf_score` when no discrete GPU is installed.
 */
const IGPU_PERF_FRACTION = 0.35;

/**
 * Derives the effective GPU score for FPS estimation. Uses the discrete GPU's
 * `perf_score` when present, or a conservative fixed fraction (`0.35`) of the
 * CPU's `perf_score` for iGPU-only builds.
 *
 * @param cpu - Selected CPU part.
 * @param gpu - Optional discrete GPU part.
 * @returns Effective GPU performance score on the RTX 4060 = 100 scale.
 */
export function getEffectiveGpuScore(cpu: Part, gpu?: Part): number {
  if (gpu !== undefined) {
    return gpu.perf_score;
  }
  return Math.max(1, Math.round(cpu.perf_score * IGPU_PERF_FRACTION));
}

/**
 * Estimates average FPS, primary bottleneck (GPU vs CPU), and bottleneck
 * confidence for a single game benchmark row and graphics preset.
 *
 * @param gpuScore - Effective GPU performance score (RTX 4060 = 100).
 * @param cpuScore - CPU performance score.
 * @param b - Benchmark row for a specific game and resolution.
 * @param preset - Graphics preset ('low' | 'medium' | 'high' | 'ultra').
 * @returns Rounded FPS estimate, bottleneck component, and confidence flag.
 */
export function estimateFps(
  gpuScore: number,
  cpuScore: number,
  b: GameBenchmark,
  preset: Preset,
): FpsEstimate {
  const mult = {
    low: b.mult_low,
    medium: b.mult_medium,
    high: b.mult_high,
    ultra: 1,
  }[preset];

  const gpuFps = b.ref_fps_ultra * Math.pow(gpuScore / b.ref_gpu_score, 0.82) * mult;
  const cpuFps = b.cpu_cap_fps * (cpuScore / b.ref_cpu_score);

  return {
    fps: Math.round(Math.min(gpuFps, cpuFps)),
    bottleneck: gpuFps <= cpuFps ? 'GPU' : 'CPU',
    confident: Math.abs(gpuFps - cpuFps) > cpuFps * 0.15,
  };
}
