import { Link } from 'react-router-dom';
import { BudgetForm } from '../components/BudgetForm';
import { formatInr } from '../lib/data/retailers';

const PRESET_BUDGETS: number[] = Array.from({ length: 18 }, (_, i) => 30_000 + i * 10_000);

export function Home() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16">
      <div className="text-center">
        <span className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
          Indian PC Builder · Zero Fluff
        </span>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-zinc-50 sm:text-5xl">
          BuildWise
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-zinc-400 sm:text-base">
          Enter your budget in INR and pick your workload. Get one fully compatible, safety-checked
          parts list with multi-retailer Indian pricing and 1080p/1440p FPS estimates.
        </p>
      </div>

      <div className="mt-8">
        <BudgetForm />
      </div>

      <section className="mt-14" aria-labelledby="prebuilt-heading">
        <div className="flex items-baseline justify-between">
          <h2 id="prebuilt-heading" className="text-lg font-bold text-zinc-100">
            Browse Pre-Built Tiers (₹30,000 – ₹2,00,000)
          </h2>
          <span className="text-xs text-zinc-500">₹10k steps</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PRESET_BUDGETS.map((amount) => (
            <div
              key={amount}
              className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 px-4 py-3"
            >
              <span className="font-mono text-sm font-bold text-zinc-100">
                {formatInr(amount)}
              </span>
              <div className="flex gap-2 text-xs font-semibold">
                <Link
                  to={`/builds/${amount}-gaming`}
                  className="rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-emerald-300 transition hover:border-emerald-400"
                >
                  Gaming
                </Link>
                <Link
                  to={`/builds/${amount}-editing`}
                  className="rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-sky-300 transition hover:border-sky-400"
                >
                  Editing
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
