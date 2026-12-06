"use client";

import {
  BookmarkPlus,
  Check,
  Copy,
  Loader2,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";
import { normalizeVariableName } from "@/lib/prompt-engine";
import {
  CATEGORY_OPTIONS,
  FORMAT_OPTIONS,
  MODEL_OPTIONS,
  TASK_OPTIONS,
  TONE_OPTIONS,
} from "@/types/prompt";

interface PromptBuilderPanelProps {
  title: string;
  category: string;
  task: string;
  details: string;
  tone: string;
  outputFormat: string;
  variables: string[];
  model: string;
  generatedPrompt: string;
  activePromptId: string | null;
  isGenerating: boolean;
  isSaving: boolean;
  providerBadge: string | null;
  onTitleChange: (val: string) => void;
  onCategoryChange: (val: string) => void;
  onTaskChange: (val: string) => void;
  onDetailsChange: (val: string) => void;
  onToneChange: (val: string) => void;
  onFormatChange: (val: string) => void;
  onVariablesChange: (vars: string[]) => void;
  onModelChange: (val: string) => void;
  onGeneratedPromptChange: (val: string) => void;
  onGenerate: () => void;
  onSave: () => void;
}

export function PromptBuilderPanel({
  title,
  category,
  task,
  details,
  tone,
  outputFormat,
  variables,
  model,
  generatedPrompt,
  activePromptId,
  isGenerating,
  isSaving,
  providerBadge,
  onTitleChange,
  onCategoryChange,
  onTaskChange,
  onDetailsChange,
  onToneChange,
  onFormatChange,
  onVariablesChange,
  onModelChange,
  onGeneratedPromptChange,
  onGenerate,
  onSave,
}: PromptBuilderPanelProps) {
  const [addingVar, setAddingVar] = useState(false);
  const [newVarName, setNewVarName] = useState("");
  const [copied, setCopied] = useState(false);

  const handleAddVariable = () => {
    const normalized = normalizeVariableName(newVarName);
    if (normalized && !variables.includes(normalized)) {
      onVariablesChange([...variables, normalized]);
    }
    setNewVarName("");
    setAddingVar(false);
  };

  const handleRemoveVariable = (target: string) => {
    onVariablesChange(variables.filter((v) => v !== target));
  };

  const handleCopy = async () => {
    if (!generatedPrompt.trim()) return;
    await navigator.clipboard.writeText(generatedPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
      {/* Header Row matching reference UI */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Prompt Builder
          </h2>
          <p className="text-xs text-slate-500">
            Configure task, context, tone, variables, and output format
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <label
            htmlFor="model-select"
            className="text-xs font-medium text-slate-500"
          >
            Select Model
          </label>
          <select
            id="model-select"
            value={model}
            onChange={(e) => onModelChange(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800 outline-hidden transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
          >
            {MODEL_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label} ({m.badge})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 5-Step Grid matching the reference card */}
      <div className="grid gap-5 md:grid-cols-2">
        {/* Left Column */}
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              1. Choose Task
            </label>
            <select
              value={task}
              onChange={(e) => onTaskChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-hidden transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              {TASK_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              3. Set Tone
            </label>
            <select
              value={tone}
              onChange={(e) => onToneChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-hidden transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              {TONE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              4. Add Variables
            </label>
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-2.5">
              {variables.map((v) => (
                <span
                  key={v}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-mono text-xs font-medium text-indigo-700"
                >
                  {`{${v}}`}
                  <button
                    type="button"
                    onClick={() => handleRemoveVariable(v)}
                    className="rounded-sm text-indigo-400 transition hover:text-indigo-700"
                    aria-label={`Remove ${v}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}

              {addingVar ? (
                <div className="inline-flex items-center gap-1">
                  <input
                    type="text"
                    value={newVarName}
                    onChange={(e) => setNewVarName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddVariable();
                      } else if (e.key === "Escape") {
                        setAddingVar(false);
                        setNewVarName("");
                      }
                    }}
                    placeholder="variable_name"
                    autoFocus
                    className="w-32 rounded-lg border border-indigo-300 bg-white px-2 py-1 font-mono text-xs text-slate-800 outline-hidden focus:ring-2 focus:ring-indigo-100"
                  />
                  <button
                    type="button"
                    onClick={handleAddVariable}
                    className="rounded-lg bg-indigo-600 px-2 py-1 text-xs font-medium text-white hover:bg-indigo-700"
                  >
                    Add
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingVar(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-indigo-400 hover:text-indigo-600"
                >
                  <Plus className="h-3 w-3" />
                  Add
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="flex flex-col justify-between space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              2. Add Details
            </label>
            <textarea
              rows={4}
              value={details}
              onChange={(e) => onDetailsChange(e.target.value)}
              placeholder="Describe what you need, your audience, and key constraints..."
              className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 outline-hidden transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              5. Output Format
            </label>
            <select
              value={outputFormat}
              onChange={(e) => onFormatChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-hidden transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              {FORMAT_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onGenerate}
            disabled={isGenerating}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-65"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating Prompt...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Prompt +
              </>
            )}
          </button>
        </div>
      </div>

      {/* Generated Prompt Box */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-900">
              Generated Prompt
            </span>
            {providerBadge && (
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
                {providerBadge}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </button>
        </div>

        <textarea
          rows={4}
          value={generatedPrompt}
          onChange={(e) => onGeneratedPromptChange(e.target.value)}
          placeholder="Click 'Generate Prompt +' or type your own prompt template using {variables}..."
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-800 outline-hidden transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />

        {/* Save to Library Row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="Template title (e.g. Product Description)"
              className="w-56 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 outline-hidden focus:border-indigo-500"
            />
            <select
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-hidden focus:border-indigo-500"
            >
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onSave}
            disabled={isSaving || !generatedPrompt.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <BookmarkPlus className="h-3.5 w-3.5" />
            )}
            {activePromptId ? "Update Saved Prompt" : "Save to Library"}
          </button>
        </div>
      </div>
    </section>
  );
}
