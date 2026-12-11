import { create } from 'zustand';
import type { Category, Goal, Part, Preset } from './types';

interface BuildUiState {
  budget: number;
  goal: Goal;
  preset: Preset;
  activeDrawerPart: Part | null;
  swapCategory: Category | null;
  overrides: Partial<Record<Category, string>>;
  setBudget: (budget: number) => void;
  setGoal: (goal: Goal) => void;
  setPreset: (preset: Preset) => void;
  openPriceDrawer: (part: Part) => void;
  closePriceDrawer: () => void;
  openSwapDrawer: (category: Category) => void;
  closeSwapDrawer: () => void;
  setOverride: (category: Category, partId: string) => void;
  clearOverrides: () => void;
}

export const useBuildStore = create<BuildUiState>((set) => ({
  budget: 50_000,
  goal: 'gaming',
  preset: 'high',
  activeDrawerPart: null,
  swapCategory: null,
  overrides: {},
  setBudget: (budget) => set({ budget }),
  setGoal: (goal) => set({ goal }),
  setPreset: (preset) => set({ preset }),
  openPriceDrawer: (part) => set({ activeDrawerPart: part }),
  closePriceDrawer: () => set({ activeDrawerPart: null }),
  openSwapDrawer: (category) => set({ swapCategory: category }),
  closeSwapDrawer: () => set({ swapCategory: null }),
  setOverride: (category, partId) =>
    set((state) => ({
      overrides: { ...state.overrides, [category]: partId },
      swapCategory: null,
    })),
  clearOverrides: () => set({ overrides: {}, swapCategory: null }),
}));
