"use client";

import {
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Loader2,
  Sparkles,
} from "lucide-react";
import type { ComparisonResult, ScoreBreakdown } from "@/types/prompt";

interface CompareResultsPanelProps {
  variables: string[];
  variableValues: Record<string, string>;
  onVariableValueChange: (key: string, value: string) => void;
  onRunCompare: () => void;
  isComparing: boolean;
  canRun: boolean;
  comparison: ComparisonResult | null;
  onApplyOptimized: (promptB: string) => void;
}

function BreakdownBars({ breakdown }: { breakdown: ScoreBreakdown }) {
  const metrics: Array<{ label: string; value: number }> = [
    { label: "Clarity", value: breakdown.clarity },
    { label: "Context", value: breakdown.context },
    { label: "Constraints", value: breakdown.constraints },
    { label: "Format", value: breakdown.format },
  ];

  return (
    <div className="grid grid-cols-2 gap-2.5">
      {metrics.map((m) => (
        <div key={m.label} className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-slate-600">{m.label}</span>
            <span className="font-semibold text-slate-700">{m.value}/25</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-500 transition-all duration-300"
              style={{ width: `${Math.min(100, (m.value / 25) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CompareResultsPanel({
  variables,
  variableValues,
  onVariableValueChange,
  onRunCompare,
  isComparing,
  canRun,
  comparison,
  onApplyOptimized,
}: CompareResultsPanelProps) {
  const scoreDelta = comparison
    ? comparison.scoreB - comparison.scoreA
    : null;

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Test &amp; Compare Results
          </h2>
          <p className="text-xs text-slate-500">
            Fill sample variable values, run your prompt side-by-side against an
            AI-optimized variant, and inspect quality scores
          </p>
        </div>

        <button
          type="button"
          onClick={onRunCompare}
          disabled={isComparing || !canRun}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-55"
        >
          {isComparing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Running A/B Test...
            </>
          ) : (
            <>
              <FlaskConical className="h-4 w-4" />
              Run A/B Test &amp; Compare
            </>
          )}
        </button>
      </div>

      {/* Variable test inputs */}
      {variables.length > 0 && (
        <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              Sample Variable Values for Test Run
            </span>
            <span className="text-[11px] text-slate-400">
              Injected into both Prompt A &amp; Prompt B
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {variables.map((v) => (
              <div key={v}>
                <label className="mb-1 block font-mono text-[11px] font-medium text-indigo-700">
                  {`{${v}}`}
                </label>
                <input
                  type="text"
                  value={variableValues[v] ?? ""}
                  onChange={(e) => onVariableValueChange(v, e.target.value)}
                  placeholder={`Enter ${v.replace(/_/g, " ")}`}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-hidden focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Comparison Cards */}
      {comparison ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-2.5 text-xs text-indigo-950">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-indigo-600" />
              <span className="font-medium">{comparison.summary}</span>
            </div>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 shadow-2xs">
              {comparison.providerUsed}
            </span>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Prompt A */}
            <div className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/40 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900">
                  Prompt A
                </span>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
                  Score: {comparison.scoreA}/100
                </span>
              </div>

              <BreakdownBars breakdown={comparison.breakdownA} />

              <div className="mt-4 space-y-3">
                <div>
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Prompt Template
                  </div>
                  <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-700">
                    {comparison.promptA}
                  </pre>
                </div>

                <div>
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Generated Output A
                  </div>
                  <div className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-relaxed text-slate-700">
                    {comparison.outputA}
                  </div>
                </div>
              </div>
            </div>

            {/* Prompt B (Optimized) */}
            <div className="flex flex-col rounded-2xl border-2 border-emerald-200 bg-emerald-50/20 p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    Prompt B (Optimized)
                  </span>
                  {scoreDelta !== null && scoreDelta > 0 && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                      +{scoreDelta} pts
                    </span>
                  )}
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 ring-1 ring-emerald-300">
                  Score: {comparison.scoreB}/100
                </span>
              </div>

              <BreakdownBars breakdown={comparison.breakdownB} />

              <div className="mt-4 space-y-3">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                      Optimized Template
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplyOptimized(comparison.promptB)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Use This Prompt
                    </button>
                  </div>
                  <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap rounded-xl border border-emerald-200 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-800">
                    {comparison.promptB}
                  </pre>
                </div>

                <div>
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                    Generated Output B
                  </div>
                  <div className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-emerald-200 bg-white p-3.5 text-xs leading-relaxed text-slate-800">
                    {comparison.outputB}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-10 text-center">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
            <ArrowRight className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-slate-800">
            Ready to benchmark your prompt
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            Click <strong>Run A/B Test &amp; Compare</strong> above to test
            your current prompt against an AI-optimized version and see
            side-by-side scores.
          </p>
        </div>
      )}
    </section>
  );
}
