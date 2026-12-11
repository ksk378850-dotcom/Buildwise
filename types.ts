export type Category = 'CPU' | 'GPU' | 'MOBO' | 'RAM' | 'SSD' | 'PSU' | 'CASE';
export type Goal = 'gaming' | 'editing';
export type Preset = 'low' | 'medium' | 'high' | 'ultra';

export type Retailer =
  | 'Vedant'
  | 'MDComputers'
  | 'PrimeABGB'
  | 'EliteHubs'
  | 'Amazon'
  | 'Flipkart'
  | 'Offline';

export type PsuEfficiency = '80+ Bronze' | '80+ Gold' | '80+ Platinum';
export type FormFactor = 'ATX' | 'mATX' | 'ITX';
export type PsuFormFactor = 'ATX' | 'SFX';
export type RamType = 'DDR4' | 'DDR5';

export interface PartSpecs {
  // CPU
  socket?: string;
  cores?: number;
  threads?: number;
  measured_ppt_watts?: number;
  igpu?: boolean;
  ram_type?: RamType;
  // GPU
  board_power_watts?: number;
  length_mm?: number;
  slot_width?: number;
  vram_gb?: number;
  needs_12vhpwr?: boolean;
  // MOBO
  form_factor?: FormFactor;
  m2_slots?: number;
  pcie_gen?: number;
  bios_note?: string;
  // RAM
  type?: RamType;
  capacity_gb?: number;
  sticks?: number;
  speed_mt?: number;
  // SSD
  nvme?: boolean;
  dram?: boolean;
  // PSU
  wattage?: number;
  efficiency?: PsuEfficiency;
  psu_form_factor?: PsuFormFactor;
  // CASE
  supported_form_factors?: FormFactor[];
  max_gpu_length_mm?: number;
  max_cooler_height_mm?: number;
  supported_psu_form?: PsuFormFactor[];
}

export interface Part {
  id: string;
  category: Category;
  name: string;
  brand: string;
  perf_score: number;
  price_inr: number;
  quality_tier: 1 | 2 | 3 | 4 | 5;
  in_stock: boolean;
  release_year: number;
  specs: PartSpecs;
}

export interface Listing {
  part_id: string;
  retailer: Retailer;
  price_inr: number;
  in_stock: boolean;
  url: string;
  last_updated: string;
}

export interface GameBenchmark {
  game_name: string;
  resolution: '1080p' | '1440p';
  ref_gpu_score: number;
  ref_fps_ultra: number;
  mult_low: number;
  mult_medium: number;
  mult_high: number;
  ref_cpu_score: number;
  cpu_cap_fps: number;
}

export type PartialBuild = Partial<Record<Category, Part>>;

export interface CompatibilityCheck {
  rule: string;
  passed: boolean;
  detail: string;
}

export interface CompatibilityWarning {
  code: 'BIOS_NOTE' | 'DDR5_FOUR_STICKS';
  message: string;
}

export interface CompatibilityResult {
  compatible: boolean;
  checks: CompatibilityCheck[];
  warnings: CompatibilityWarning[];
  errors: string[];
}

export interface FpsEstimate {
  fps: number;
  bottleneck: 'GPU' | 'CPU';
  confident: boolean;
}

export interface AutoBuildResult {
  build: PartialBuild;
  totalCost: number;
  budget: number;
  leftover: number;
  score: number;
  isIgpuFallback: boolean;
  cheapestDgpuBuildCost: number;
  compatibility: CompatibilityResult;
  optimizerIterations: number;
}
