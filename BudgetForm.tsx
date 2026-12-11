import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatInr } from '../lib/data/retailers';
import { useBuildStore } from '../lib/store';
import type { Goal } from '../lib/types';

const QUICK_PICKS: readonly { label: string; value: number }[] = [
  { label: '₹35k', value: 35_000 },
  { label: '₹50k', value: 50_000 },
  { label: '₹75k', value: 75_000 },
  { label: '₹1L', value: 100_000 },
  { label: '₹1.5L', value: 150_000 },
  { label: '₹2L', value: 200_000 },
];

const GOALS: readonly { value: Goal; label: string; subtitle: string }[] = [
  { value: 'gaming', label: 'Gaming', subtitle: 'Prioritizes GPU frames & smooth 1080p/1440p' },
  { value: 'editing', label: 'Editing', subtitle: 'Prioritizes CPU cores, RAM capacity & fast NVMe' },
];

export function BudgetForm() {
  const navigate = useNavigate();
  const { budget, goal, setBudget, setGoal } = useBuildStore();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const sanitized = Math.max(25_000, Math.min(500_000, Math.round(budget || 50_000)));
    setBudget(sanitized);
    navigate(`/builds?budget=${sanitized}&goal=${goal}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/90 p-5 shadow-2xl sm:p-7"
    >
      <label
        htmlFor="budget-input"
        className="block text-xs font-semibold uppercase tracking-wider text-zinc-400"
      >
        Your PC Budget (INR)
      </label>

      <div className="mt-2 flex items-center rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 focus-within:border-emerald-400 focus-within:ring-1 focus-within:ring-emerald-400">
        <span className="mr-2 text-2xl font-bold text-zinc-400">₹</span>
        <input
          id="budget-input"
          type="number"
          inputMode="numeric"
          min={25000}
          max={500000}
          step={1000}
          value={budget}
          onChange={(e) => setBudget(Number(e.target.value))}
          className="w-full bg-transparent text-2xl font-bold tracking-tight text-zinc-50 outline-none sm:text-3xl"
          aria-label="PC budget in Indian Rupees"
        />
        <span className="ml-3 hidden whitespace-nowrap text-sm font-medium text-zinc-400 sm:inline">
          {formatInr(budget || 0)}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Quick budget presets">
        {QUICK_PICKS.map((chip) => {
          const active = budget === chip.value;
          return (
            <button
              key={chip.value}
              type="button"
              onClick={() => setBudget(chip.value)}
              className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${
                active
                  ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                  : 'border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-zinc-500 hover:text-zinc-100'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Primary Goal
        </span>
        <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Build goal">
          {GOALS.map((option) => {
            const active = goal === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setGoal(option.value)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  active
                    ? 'border-emerald-400 bg-emerald-500/10 text-zinc-50'
                    : 'border-zinc-800 bg-zinc-950/80 text-zinc-300 hover:border-zinc-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-bold">{option.label}</span>
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      active ? 'bg-emerald-400' : 'bg-zinc-700'
                    }`}
                  />
                </div>
                <p className="mt-1 text-xs text-zinc-400">{option.subtitle}</p>
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="submit"
        className="mt-6 w-full rounded-xl bg-emerald-500 px-5 py-3.5 text-base font-bold text-zinc-950 transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-300"
      >
        Build my PC
      </button>
    </form>
  );
}
