import { useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BuildCard } from '../components/BuildCard';
import { CompatibilityBadges } from '../components/CompatibilityBadges';
import { FpsMatrix } from '../components/FpsMatrix';
import { PartRow } from '../components/PartRow';
import { PriceDrawer } from '../components/PriceDrawer';
import { SwapDrawer } from '../components/SwapDrawer';
import { formatInr } from '../lib/data/retailers';
import { autoBuild } from '../lib/engine/autoBuild';
import { fullCompatible } from '../lib/engine/compatible';
import { scoreBuild, totalBuildCost } from '../lib/engine/score';
import { repo } from '../lib/repo';
import { useBuildStore } from '../lib/store';
import type { AutoBuildResult, Category, Goal, PartialBuild } from '../lib/types';

const PART_DISPLAY_ORDER: readonly Category[] = ['CPU', 'GPU', 'MOBO', 'RAM', 'SSD', 'PSU', 'CASE'];

function parseRouteParams(
  slug: string | undefined,
  searchParams: URLSearchParams,
): { budget: number; goal: Goal } {
  if (slug) {
    const match = /^(\d+)-(gaming|editing)$/i.exec(slug);
    if (match) {
      return {
        budget: Number(match[1]),
        goal: match[2].toLowerCase() as Goal,
      };
    }
  }

  const rawBudget = Number(searchParams.get('budget'));
  const rawGoal = searchParams.get('goal');
  return {
    budget: Number.isFinite(rawBudget) && rawBudget > 0 ? Math.round(rawBudget) : 50_000,
    goal: rawGoal === 'editing' ? 'editing' : 'gaming',
  };
}

export function Build() {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { budget, goal } = parseRouteParams(slug, searchParams);
  const {
    activeDrawerPart,
    swapCategory,
    overrides,
    openPriceDrawer,
    closePriceDrawer,
    openSwapDrawer,
    closeSwapDrawer,
    setOverride,
    clearOverrides,
    setBudget,
    setGoal,
  } = useBuildStore();

  useEffect(() => {
    setBudget(budget);
    setGoal(goal);
    clearOverrides();
    if (typeof document !== 'undefined') {
      const label = goal === 'gaming' ? 'Gaming' : 'Editing';
      document.title = `${formatInr(budget)} ${label} PC Build India (2025) — Parts List & FPS`;
    }
  }, [budget, goal, setBudget, setGoal, clearOverrides]);

  const parts = useMemo(() => repo.getParts(), []);
  const games = useMemo(() => repo.getGames(), []);
  const baseResult = useMemo(() => autoBuild(budget, goal, parts), [budget, goal, parts]);

  const result: AutoBuildResult | null = useMemo(() => {
    if (!baseResult) return null;
    const overrideEntries = Object.entries(overrides) as Array<[Category, string | undefined]>;
    if (overrideEntries.length === 0) return baseResult;

    const mergedBuild: PartialBuild = { ...baseResult.build };
    for (const [cat, partId] of overrideEntries) {
      if (!partId) continue;
      const found = parts.find((p) => p.id === partId && p.category === cat);
      if (found) mergedBuild[cat] = found;
    }

    const totalCost = totalBuildCost(mergedBuild);
    return {
      ...baseResult,
      build: mergedBuild,
      totalCost,
      leftover: budget - totalCost,
      score: scoreBuild(mergedBuild, goal),
      compatibility: fullCompatible(mergedBuild, !baseResult.isIgpuFallback),
    };
  }, [baseResult, overrides, parts, budget, goal]);

  const hasOverrides = Object.keys(overrides).length > 0;

  const switchGoal = (nextGoal: Goal) => {
    if (slug) {
      navigate(`/builds/${budget}-${nextGoal}`);
    } else {
      navigate(`/builds?budget=${budget}&goal=${nextGoal}`);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="text-sm font-semibold text-zinc-400 transition hover:text-emerald-300"
        >
          &larr; Change budget
        </Link>

        <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-1">
          {(['gaming', 'editing'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => switchGoal(g)}
              className={`rounded-md px-3 py-1 text-xs font-bold capitalize transition ${
                goal === g ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {!result ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center">
          <h1 className="text-xl font-bold text-red-200">
            No safe build fits inside {formatInr(budget)}
          </h1>
          <p className="mt-2 text-sm text-zinc-300">
            BuildWise refuses to recommend Tier-1 power supplies or unreliable drives. Try a budget
            of at least ₹30,000.
          </p>
          <Link
            to="/builds?budget=30000&goal=gaming"
            className="mt-4 inline-block rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-zinc-950 hover:bg-emerald-400"
          >
            View ₹30,000 Starter Build
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <BuildCard result={result} goal={goal} />

          <section aria-label="Selected parts" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-zinc-100">Parts List</h2>
              {hasOverrides && (
                <button
                  type="button"
                  onClick={clearOverrides}
                  className="text-xs font-semibold text-sky-400 hover:text-sky-300"
                >
                  Reset to recommended
                </button>
              )}
            </div>
            {PART_DISPLAY_ORDER.map((category) => {
              const part = result.build[category];
              if (!part) return null;
              return (
                <PartRow
                  key={part.id}
                  part={part}
                  isOverridden={overrides[category] !== undefined}
                  onOpenPrices={openPriceDrawer}
                  onSwapPart={openSwapDrawer}
                />
              );
            })}
          </section>

          <CompatibilityBadges compatibility={result.compatibility} />

          {result.build.CPU && (
            <FpsMatrix cpu={result.build.CPU} gpu={result.build.GPU} games={games} />
          )}
        </div>
      )}

      <PriceDrawer part={activeDrawerPart} onClose={closePriceDrawer} />
      {result && (
        <SwapDrawer
          category={swapCategory}
          currentBuild={result.build}
          requireGpu={!result.isIgpuFallback}
          allParts={parts}
          onSelect={setOverride}
          onClose={closeSwapDrawer}
        />
      )}
    </main>
  );
}
