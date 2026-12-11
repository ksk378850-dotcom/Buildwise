import type { CompatibilityResult } from '../lib/types';

interface CompatibilityBadgesProps {
  compatibility: CompatibilityResult;
}

export function CompatibilityBadges({ compatibility }: CompatibilityBadgesProps) {
  return (
    <section
      aria-label="Compatibility verification"
      className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-zinc-100">Compatibility Checks</h2>
        <span
          className={`rounded-full px-3 py-0.5 text-xs font-bold ${
            compatibility.compatible
              ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border border-red-500/40 bg-red-500/15 text-red-300'
          }`}
        >
          {compatibility.compatible ? 'All Rules Passed' : 'Issues Detected'}
        </span>
      </div>

      <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {compatibility.checks.map((check) => (
          <li
            key={check.rule}
            className="flex items-start gap-2.5 rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 py-2.5"
          >
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                check.passed ? 'text-emerald-400' : 'text-red-400'
              }`}
              aria-hidden="true"
            >
              {check.passed ? (
                <path
                  fillRule="evenodd"
                  d="M16.704 5.29a1 1 0 010 1.414l-7.25 7.25a1 1 0 01-1.414 0l-3.25-3.25a1 1 0 011.414-1.414L8.75 11.836l6.54-6.546a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              ) : (
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              )}
            </svg>
            <div>
              <div className="text-xs font-bold text-zinc-200">{check.rule}</div>
              <div className="text-xs text-zinc-400">{check.detail}</div>
            </div>
          </li>
        ))}
      </ul>

      {compatibility.warnings.length > 0 && (
        <div className="mt-4 space-y-2">
          {compatibility.warnings.map((warning) => (
            <div
              key={`${warning.code}-${warning.message}`}
              className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
            >
              <span className="mt-0.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Note
              </span>
              <span>{warning.message}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
