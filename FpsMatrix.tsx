import { estimateFps, getEffectiveGpuScore } from '../lib/engine/fps';
import { useBuildStore } from '../lib/store';
import type { GameBenchmark, Part, Preset } from '../lib/types';
import { BottleneckBadge } from './BottleneckBadge';

interface FpsMatrixProps {
  cpu: Part;
  gpu?: Part;
  games: readonly GameBenchmark[];
}

const PRESETS: readonly { id: Preset; label: string }[] = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Med' },
  { id: 'high', label: 'High' },
  { id: 'ultra', label: 'Ultra' },
];

export function FpsMatrix({ cpu, gpu, games }: FpsMatrixProps) {
  const { preset, setPreset } = useBuildStore();
  const gpuScore = getEffectiveGpuScore(cpu, gpu);

  const byGame = new Map<string, Partial<Record<'1080p' | '1440p', GameBenchmark>>>();
  for (const row of games) {
    const entry = byGame.get(row.game_name) ?? {};
    entry[row.resolution] = row;
    byGame.set(row.game_name, entry);
  }

  return (
    <section
      aria-label="Estimated FPS matrix"
      className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-zinc-100">Estimated Gaming FPS</h2>
          <p className="text-xs text-zinc-400">
            {gpu ? gpu.name : `${cpu.name} (Integrated Graphics)`} + {cpu.name}
          </p>
        </div>

        <div
          className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-1"
          role="tablist"
          aria-label="Graphics preset"
        >
          {PRESETS.map((tab) => {
            const active = preset === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPreset(tab.id)}
                className={`rounded-md px-3 py-1 text-xs font-bold transition ${
                  active
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[460px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800 text-xs uppercase tracking-wider text-zinc-400">
              <th className="py-2.5 pr-4 font-semibold">Game</th>
              <th className="px-4 py-2.5 font-semibold">1080p</th>
              <th className="pl-4 py-2.5 font-semibold">1440p</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/80">
            {Array.from(byGame.entries()).map(([gameName, resMap]) => {
              const est1080 = resMap['1080p']
                ? estimateFps(gpuScore, cpu.perf_score, resMap['1080p'], preset)
                : null;
              const est1440 = resMap['1440p']
                ? estimateFps(gpuScore, cpu.perf_score, resMap['1440p'], preset)
                : null;

              return (
                <tr key={gameName} className="hover:bg-zinc-950/40">
                  <td className="py-3 pr-4 font-semibold text-zinc-100">{gameName}</td>
                  <td className="px-4 py-3">
                    {est1080 ? (
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-base font-bold text-zinc-50">
                          {est1080.fps}
                        </span>
                        <span className="text-xs text-zinc-500">FPS</span>
                        <BottleneckBadge
                          bottleneck={est1080.bottleneck}
                          confident={est1080.confident}
                        />
                      </div>
                    ) : (
                      <span className="text-xs text-zinc-600">N/A</span>
                    )}
                  </td>
                  <td className="pl-4 py-3">
                    {est1440 ? (
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-base font-bold text-zinc-50">
                          {est1440.fps}
                        </span>
                        <span className="text-xs text-zinc-500">FPS</span>
                        <BottleneckBadge
                          bottleneck={est1440.bottleneck}
                          confident={est1440.confident}
                        />
                      </div>
                    ) : (
                      <span className="text-xs text-zinc-600">N/A</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-zinc-500">
        Estimated ±15% vs. published benchmarks. A tilde (~) marks near-balanced CPU/GPU utilization.
      </p>
    </section>
  );
}
