import { useState } from 'react';
import { formatInr } from '../lib/data/retailers';
import { requiredWatts } from '../lib/engine/psu';
import type { AutoBuildResult, Category, Goal } from '../lib/types';

interface BuildCardProps {
  result: AutoBuildResult;
  goal: Goal;
}

const DISPLAY_ORDER: readonly Category[] = ['CPU', 'GPU', 'MOBO', 'RAM', 'SSD', 'PSU', 'CASE'];

function buildRedditText(result: AutoBuildResult, goal: Goal): string {
  const goalLabel = goal === 'gaming' ? 'Gaming' : 'Editing';
  const lines = [
    `**BuildWise ${formatInr(result.budget)} ${goalLabel} PC Build (India)**`,
    '',
    '| Category | Part | Ref Price (INR) |',
    '| :--- | :--- | ---: |',
  ];

  for (const cat of DISPLAY_ORDER) {
    const part = result.build[cat];
    if (part) {
      lines.push(`| ${cat} | ${part.name} | ${formatInr(part.price_inr)} |`);
    }
  }

  lines.push(`| **Total** | | **${formatInr(result.totalCost)}** |`);
  lines.push('');
  lines.push(`Leftover: ${formatInr(result.leftover)} | Compatibility: Verified`);
  return lines.join('\n');
}

export function BuildCard({ result, goal }: BuildCardProps) {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  const pct = Math.min(100, Math.round((result.totalCost / result.budget) * 100));
  const neededWatts = result.build.CPU
    ? requiredWatts(result.build.CPU, result.build.GPU)
    : 0;

  const handleCopyUrl = async () => {
    if (typeof window === 'undefined' || !navigator.clipboard) return;
    await navigator.clipboard.writeText(window.location.href);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleCopyReddit = async () => {
    if (typeof window === 'undefined' || !navigator.clipboard) return;
    await navigator.clipboard.writeText(buildRedditText(result, goal));
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  return (
    <header className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <span className="inline-block rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
            {goal === 'gaming' ? 'Gaming Build' : 'Editing Build'}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-50 sm:text-3xl">
            {formatInr(result.totalCost)}{' '}
            <span className="text-lg font-medium text-zinc-400">
              / {formatInr(result.budget)} budget
            </span>
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Leftover: <strong className="text-emerald-300">{formatInr(result.leftover)}</strong> ·
            Estimated PSU requirement: <strong className="text-zinc-200">{neededWatts}W</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopyUrl}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-emerald-400 hover:text-emerald-300"
          >
            {copiedUrl ? 'Link Copied' : 'Share URL'}
          </button>
          <button
            type="button"
            onClick={handleCopyReddit}
            className="rounded-lg bg-zinc-100 px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-white"
          >
            {copiedText ? 'Copied for Reddit' : 'Copy as text'}
          </button>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex justify-between text-xs text-zinc-400">
          <span>Budget utilization</span>
          <span className="font-mono font-semibold text-zinc-200">{pct}%</span>
        </div>
        <div
          className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {result.isIgpuFallback && (
        <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-100">
          <strong className="font-bold text-amber-300">Integrated Graphics Mode:</strong> The
          lowest-cost safe discrete-GPU build currently starts at{' '}
          <strong className="text-amber-200">{formatInr(result.cheapestDgpuBuildCost)}</strong>{' '}
          (without cutting corners on PSU or SSD reliability). BuildWise selected an iGPU processor
          so you can game today and drop in a discrete GPU later.
        </div>
      )}
    </header>
  );
}
