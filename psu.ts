import type { Part } from '../types';

const PLATFORM_BASE_WATTS = 80;
const SAFETY_HEADROOM_MULTIPLIER = 1.35;
const WATTAGE_ROUND_STEP = 50;
const FALLBACK_CPU_PPT_WATTS = 65;

/**
 * Calculates the minimum recommended PSU wattage for a CPU and optional GPU.
 *
 * Uses measured package power (`measured_ppt_watts`) and GPU board power
 * (`board_power_watts`) rather than marketing TDP, adds an 80W platform
 * allowance (motherboard, RAM, SSD, fans), applies a 1.35x transient/efficiency
 * safety factor, and rounds up to the nearest 50W increment.
 *
 * @param cpu - Selected CPU part.
 * @param gpu - Optional discrete GPU part (omitted for iGPU builds).
 * @returns Minimum required PSU wattage in watts, rounded up to a multiple of 50.
 */
export function requiredWatts(cpu: Part, gpu?: Part): number {
  const cpuDraw = cpu.specs.measured_ppt_watts ?? FALLBACK_CPU_PPT_WATTS;
  const gpuDraw = gpu?.specs.board_power_watts ?? 0;
  const draw = cpuDraw + gpuDraw + PLATFORM_BASE_WATTS;
  return Math.ceil((draw * SAFETY_HEADROOM_MULTIPLIER) / WATTAGE_ROUND_STEP) * WATTAGE_ROUND_STEP;
}
