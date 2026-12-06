"use client";

import {
  ArrowUpRight,
  FolderOpen,
  Layers,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { CATEGORY_OPTIONS, type PromptRecord } from "@/types/prompt";

interface PromptLibraryPanelProps {
  prompts: PromptRecord[];
  activePromptId: string | null;
  onSelectPrompt: (prompt: PromptRecord) => void;
  onCreateNew: () => void;
  onToggleFavorite: (prompt: PromptRecord) => void;
  onDeletePrompt: (id: string) => void;
}

const CATEGORY_BADGE_STYLES: Record<string, string> = {
  Marketing: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Content: "bg-sky-50 text-sky-700 border-sky-200",
  "Social Media": "bg-violet-50 text-violet-700 border-violet-200",
  Email: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Research: "bg-amber-50 text-amber-700 border-amber-200",
  Engineering: "bg-slate-100 text-slate-700 border-slate-200",
};

export function PromptLibraryPanel({
  prompts,
  activePromptId,
  onSelectPrompt,
  onCreateNew,
  onToggleFavorite,
  onDeletePrompt,
}: PromptLibraryPanelProps) {
  const [filterMode, setFilterMode] = useState<string>("All");
  const [search, setSearch] = useState("");

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      All: prompts.length,
      Favorites: prompts.filter((p) => p.isFavorite).length,
    };
    for (const cat of CATEGORY_OPTIONS) {
      map[cat] = prompts.filter((p) => p.category === cat).length;
    }
    return map;
  }, [prompts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prompts.filter((p) => {
      if (filterMode === "Favorites" && !p.isFavorite) return false;
      if (
        filterMode !== "All" &&
        filterMode !== "Favorites" &&
        p.category !== filterMode
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.template.toLowerCase().includes(q) ||
        p.variables.some((v) => v.toLowerCase().includes(q))
      );
    });
  }, [prompts, filterMode, search]);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
      <div className="grid min-h-[520px] md:grid-cols-[240px_1fr]">
        {/* Left Sidebar matching laptop screen in the reference */}
        <aside className="border-b border-slate-100 bg-slate-50/70 p-4 md:border-r md:border-b-0">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm font-bold text-slate-900">
              Prompt Library
            </span>
            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
              {prompts.length}
            </span>
          </div>

          <button
            type="button"
            onClick={onCreateNew}
            className="mb-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            New Prompt
          </button>

          <nav className="space-y-1">
            <button
              type="button"
              onClick={() => setFilterMode("All")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                filterMode === "All"
                  ? "bg-white text-indigo-700 shadow-2xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:bg-white/70"
              }`}
            >
              <span className="flex items-center gap-2">
                <Layers className="h-3.5 w-3.5" />
                All Prompts
              </span>
              <span className="text-[11px] text-slate-400">{counts.All}</span>
            </button>

            <button
              type="button"
              onClick={() => setFilterMode("Favorites")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                filterMode === "Favorites"
                  ? "bg-white text-indigo-700 shadow-2xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:bg-white/70"
              }`}
            >
              <span className="flex items-center gap-2">
                <Star className="h-3.5 w-3.5" />
                Favorites
              </span>
              <span className="text-[11px] text-slate-400">
                {counts.Favorites}
              </span>
            </button>

            <div className="pt-3 pb-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Categories
            </div>

            {CATEGORY_OPTIONS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterMode(cat)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  filterMode === cat
                    ? "bg-white text-indigo-700 shadow-2xs ring-1 ring-slate-200"
                    : "text-slate-600 hover:bg-white/70"
                }`}
              >
                <span className="flex items-center gap-2">
                  <FolderOpen className="h-3.5 w-3.5" />
                  {cat}
                </span>
                <span className="text-[11px] text-slate-400">
                  {counts[cat] ?? 0}
                </span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Prompt List */}
        <div className="flex flex-col p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search prompts, variables, or categories..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs text-slate-800 outline-hidden transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            </div>
            <div className="text-xs text-slate-400">
              Showing {filtered.length} of {prompts.length} templates
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 p-8 text-center">
              <p className="text-sm font-semibold text-slate-700">
                No matching prompts
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Try another search filter or create a new prompt template.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {filtered.map((item) => {
                const isSelected = activePromptId === item.id;
                const badgeStyle =
                  CATEGORY_BADGE_STYLES[item.category] ??
                  "bg-slate-100 text-slate-700 border-slate-200";

                return (
                  <div
                    key={item.id}
                    className={`flex flex-wrap items-center justify-between gap-3 p-4 transition hover:bg-slate-50/80 ${
                      isSelected ? "bg-indigo-50/40" : "bg-white"
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectPrompt(item)}
                          className="truncate text-left text-sm font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {item.title}
                        </button>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${badgeStyle}`}
                        >
                          {item.category}
                        </span>
                        {item.lastScore !== null && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Score: {item.lastScore}/100
                          </span>
                        )}
                      </div>

                      <p className="line-clamp-1 font-mono text-[11px] text-slate-500">
                        {item.template}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(item)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-amber-50 hover:text-amber-500"
                        title={
                          item.isFavorite
                            ? "Remove from favorites"
                            : "Add to favorites"
                        }
                      >
                        <Star
                          className={`h-4 w-4 ${
                            item.isFavorite
                              ? "fill-amber-400 text-amber-400"
                              : ""
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectPrompt(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
                      >
                        Load
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeletePrompt(item.id)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        title="Delete prompt"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
