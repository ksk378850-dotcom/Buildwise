import type {
  Category,
  CompatibilityCheck,
  CompatibilityResult,
  CompatibilityWarning,
  Part,
  PartialBuild,
  PsuEfficiency,
} from '../types';
import { requiredWatts } from './psu';

const MIN_STOCK_COOLER_HEIGHT_MM = 150;
const BRONZE_OR_BETTER: ReadonlySet<PsuEfficiency> = new Set([
  '80+ Bronze',
  '80+ Gold',
  '80+ Platinum',
]);
const GOLD_OR_BETTER: ReadonlySet<PsuEfficiency> = new Set(['80+ Gold', '80+ Platinum']);

/**
 * Enforces hard minimum-quality floors so unsafe or low-endurance hardware
 * (Tier 1 e-waste, sub-Bronze PSUs, sub-500GB or low-tier DRAM-less SSDs,
 * sub-Tier-3 cases) can never enter a recommended build.
 *
 * @param part - Candidate component to evaluate.
 * @returns True if the part meets all quality-floor requirements.
 */
export function passesQualityFloor(part: Part): boolean {
  if (part.quality_tier === 1) {
    return false;
  }

  switch (part.category) {
    case 'PSU':
      return (
        part.quality_tier >= 4 &&
        part.specs.efficiency !== undefined &&
        BRONZE_OR_BETTER.has(part.specs.efficiency)
      );
    case 'SSD':
      return (
        (part.specs.capacity_gb ?? 0) >= 500 &&
        (part.specs.dram === true || part.quality_tier >= 4)
      );
    case 'CASE':
      return part.quality_tier >= 3;
    default:
      return true;
  }
}

/**
 * Evaluates all compatibility rules applicable to the categories currently
 * populated in a partial build. Used during beam search to prune invalid
 * intermediate states early without waiting for all categories to be filled.
 *
 * Conservative choice: if a required spec field for an active check is missing,
 * the check fails rather than silently passing.
 *
 * @param build - Partial build containing a subset of categories.
 * @returns True if no compatibility or quality-floor violation exists so far.
 */
export function partialCompatible(build: PartialBuild): boolean {
  for (const part of Object.values(build)) {
    if (part !== undefined && !passesQualityFloor(part)) {
      return false;
    }
  }

  const { CPU: cpu, MOBO: mobo, RAM: ram, GPU: gpu, SSD: ssd, PSU: psu, CASE: pcCase } = build;

  if (cpu && mobo) {
    if (!cpu.specs.socket || !mobo.specs.socket || mobo.specs.socket !== cpu.specs.socket) {
      return false;
    }
    if (cpu.specs.ram_type && mobo.specs.ram_type && cpu.specs.ram_type !== mobo.specs.ram_type) {
      return false;
    }
  }

  if (ram && mobo) {
    if (!ram.specs.type || !mobo.specs.ram_type || ram.specs.type !== mobo.specs.ram_type) {
      return false;
    }
  }

  if (pcCase && mobo) {
    const supported = pcCase.specs.supported_form_factors;
    if (!mobo.specs.form_factor || !supported || !supported.includes(mobo.specs.form_factor)) {
      return false;
    }
  }

  if (pcCase && gpu) {
    const maxLen = pcCase.specs.max_gpu_length_mm;
    const gpuLen = gpu.specs.length_mm;
    if (maxLen === undefined || gpuLen === undefined || maxLen < gpuLen) {
      return false;
    }
  }

  if (pcCase) {
    const maxCooler = pcCase.specs.max_cooler_height_mm;
    if (maxCooler === undefined || maxCooler < MIN_STOCK_COOLER_HEIGHT_MM) {
      return false;
    }
  }

  if (pcCase && psu) {
    const supportedPsu = pcCase.specs.supported_psu_form;
    if (
      !psu.specs.psu_form_factor ||
      !supportedPsu ||
      !supportedPsu.includes(psu.specs.psu_form_factor)
    ) {
      return false;
    }
  }

  if (psu && cpu) {
    const watts = psu.specs.wattage;
    if (watts === undefined || watts < requiredWatts(cpu, gpu)) {
      return false;
    }
  }

  if (mobo && ssd && ssd.specs.nvme === true) {
    if ((mobo.specs.m2_slots ?? 0) < 1) {
      return false;
    }
  }

  if (gpu && psu && gpu.specs.needs_12vhpwr === true) {
    if (!psu.specs.efficiency || !GOLD_OR_BETTER.has(psu.specs.efficiency)) {
      return false;
    }
  }

  return true;
}

/**
 * Runs every compatibility rule, quality-floor check, and non-blocking warning
 * against a completed build and returns structured pass/fail diagnostics.
 *
 * @param build - Completed build (with or without GPU depending on `requireGpu`).
 * @param requireGpu - True for standard discrete-GPU builds; false for iGPU-only builds.
 * @returns Full compatibility verdict, per-rule check list, warnings, and errors.
 */
export function fullCompatible(build: PartialBuild, requireGpu = true): CompatibilityResult {
  const checks: CompatibilityCheck[] = [];
  const warnings: CompatibilityWarning[] = [];
  const errors: string[] = [];

  const requiredCategories: Category[] = requireGpu
    ? ['CPU', 'MOBO', 'RAM', 'GPU', 'SSD', 'PSU', 'CASE']
    : ['CPU', 'MOBO', 'RAM', 'SSD', 'PSU', 'CASE'];

  const missing = requiredCategories.filter((cat) => build[cat] === undefined);
  if (missing.length > 0) {
    errors.push(`Missing required categories: ${missing.join(', ')}`);
  }

  for (const cat of requiredCategories) {
    const part = build[cat];
    if (part && !passesQualityFloor(part)) {
      errors.push(`${part.name} fails minimum quality floor for ${cat}`);
    }
  }

  const { CPU: cpu, MOBO: mobo, RAM: ram, GPU: gpu, SSD: ssd, PSU: psu, CASE: pcCase } = build;

  if (!requireGpu && cpu && cpu.specs.igpu !== true) {
    errors.push(`iGPU build requires a CPU with integrated graphics (${cpu.name} has no iGPU)`);
  }

  if (cpu && mobo) {
    const passed = Boolean(
      cpu.specs.socket && mobo.specs.socket && mobo.specs.socket === cpu.specs.socket,
    );
    checks.push({
      rule: 'CPU & Motherboard Socket',
      passed,
      detail: passed
        ? `Both use ${cpu.specs.socket}`
        : `Socket mismatch: ${cpu.specs.socket ?? 'unknown'} vs ${mobo.specs.socket ?? 'unknown'}`,
    });
    if (!passed) {
      errors.push(`CPU socket (${cpu.specs.socket}) does not match motherboard (${mobo.specs.socket})`);
    }
  }

  if (ram && mobo) {
    const passed = Boolean(
      ram.specs.type && mobo.specs.ram_type && ram.specs.type === mobo.specs.ram_type,
    );
    checks.push({
      rule: 'RAM & Motherboard Type',
      passed,
      detail: passed
        ? `Both use ${ram.specs.type}`
        : `Memory mismatch: ${ram.specs.type ?? 'unknown'} vs ${mobo.specs.ram_type ?? 'unknown'}`,
    });
    if (!passed) {
      errors.push(`RAM type (${ram.specs.type}) does not match motherboard (${mobo.specs.ram_type})`);
    }
  }

  if (pcCase && mobo) {
    const supported = pcCase.specs.supported_form_factors ?? [];
    const passed = Boolean(mobo.specs.form_factor && supported.includes(mobo.specs.form_factor));
    checks.push({
      rule: 'Case & Motherboard Form Factor',
      passed,
      detail: passed
        ? `Case supports ${mobo.specs.form_factor}`
        : `Case supports ${supported.join('/') || 'none'}, motherboard is ${mobo.specs.form_factor ?? 'unknown'}`,
    });
    if (!passed) {
      errors.push(`Case does not support ${mobo.specs.form_factor} motherboard`);
    }
  }

  if (pcCase && gpu) {
    const maxLen = pcCase.specs.max_gpu_length_mm ?? 0;
    const gpuLen = gpu.specs.length_mm ?? Number.POSITIVE_INFINITY;
    const passed = maxLen >= gpuLen;
    checks.push({
      rule: 'GPU Clearance',
      passed,
      detail: passed
        ? `${gpuLen}mm GPU fits in ${maxLen}mm case clearance`
        : `${gpuLen}mm GPU exceeds ${maxLen}mm case limit`,
    });
    if (!passed) {
      errors.push(`GPU length (${gpuLen}mm) exceeds case max (${maxLen}mm)`);
    }
  }

  if (pcCase) {
    const maxCooler = pcCase.specs.max_cooler_height_mm ?? 0;
    const passed = maxCooler >= MIN_STOCK_COOLER_HEIGHT_MM;
    checks.push({
      rule: 'CPU Cooler Clearance',
      passed,
      detail: passed
        ? `${maxCooler}mm clearance (>= ${MIN_STOCK_COOLER_HEIGHT_MM}mm required)`
        : `${maxCooler}mm clearance is below ${MIN_STOCK_COOLER_HEIGHT_MM}mm minimum`,
    });
    if (!passed) {
      errors.push(`Case cooler height (${maxCooler}mm) is below ${MIN_STOCK_COOLER_HEIGHT_MM}mm`);
    }
  }

  if (pcCase && psu) {
    const supportedPsu = pcCase.specs.supported_psu_form ?? [];
    const passed = Boolean(
      psu.specs.psu_form_factor && supportedPsu.includes(psu.specs.psu_form_factor),
    );
    checks.push({
      rule: 'Case & PSU Form Factor',
      passed,
      detail: passed
        ? `Case supports ${psu.specs.psu_form_factor} PSU`
        : `Case does not support ${psu.specs.psu_form_factor ?? 'unknown'} PSU`,
    });
    if (!passed) {
      errors.push(`Case does not support ${psu.specs.psu_form_factor} PSU`);
    }
  }

  if (psu && cpu) {
    const needed = requiredWatts(cpu, gpu);
    const actual = psu.specs.wattage ?? 0;
    const passed = actual >= needed;
    checks.push({
      rule: 'PSU Wattage Headroom',
      passed,
      detail: passed
        ? `${actual}W PSU meets ${needed}W requirement`
        : `${actual}W PSU is below ${needed}W requirement`,
    });
    if (!passed) {
      errors.push(`PSU wattage (${actual}W) is below required ${needed}W`);
    }
  }

  if (mobo && ssd && ssd.specs.nvme === true) {
    const slots = mobo.specs.m2_slots ?? 0;
    const passed = slots >= 1;
    checks.push({
      rule: 'NVMe M.2 Slot',
      passed,
      detail: passed
        ? `Motherboard has ${slots} M.2 slot${slots > 1 ? 's' : ''}`
        : 'Motherboard has no M.2 slots for NVMe SSD',
    });
    if (!passed) {
      errors.push('Motherboard lacks an M.2 slot for the selected NVMe SSD');
    }
  }

  if (gpu && psu && gpu.specs.needs_12vhpwr === true) {
    const passed = Boolean(psu.specs.efficiency && GOLD_OR_BETTER.has(psu.specs.efficiency));
    checks.push({
      rule: '12VHPWR PSU Quality',
      passed,
      detail: passed
        ? `${psu.specs.efficiency} PSU meets 12VHPWR Gold+ requirement`
        : `${psu.specs.efficiency ?? 'Unknown'} PSU does not meet 80+ Gold minimum for 12VHPWR GPU`,
    });
    if (!passed) {
      errors.push('12VHPWR GPU requires an 80+ Gold or Platinum PSU');
    }
  }

  if (mobo?.specs.bios_note) {
    warnings.push({
      code: 'BIOS_NOTE',
      message: mobo.specs.bios_note,
    });
  }

  if (ram && ram.specs.type === 'DDR5' && (ram.specs.sticks ?? 0) > 2) {
    warnings.push({
      code: 'DDR5_FOUR_STICKS',
      message: `${ram.specs.sticks}-stick DDR5 kit may run at reduced speed`,
    });
  }

  return {
    compatible: errors.length === 0,
    checks,
    warnings,
    errors,
  };
}
