"use client";

import {
  AlertCircle,
  BookMarked,
  CheckCircle2,
  FlaskConical,
  KeyRound,
  Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiKeysModal } from "@/components/ApiKeysModal";
import { CompareResultsPanel } from "@/components/CompareResultsPanel";
import { PromptBuilderPanel } from "@/components/PromptBuilderPanel";
import { PromptLibraryPanel } from "@/components/PromptLibraryPanel";
import { extractVariables } from "@/lib/prompt-engine";
import {
  MODEL_OPTIONS,
  type ClientApiKeys,
  type ComparisonResult,
  type PromptRecord,
  type ProviderStatus,
} from "@/types/prompt";

const KEYS_STORAGE_KEY = "smarter-prompt-api-keys-v1";

const DEFAULT_VARIABLE_SAMPLES: Record<string, string> = {
  product_name: "FlowPulse",
  target_audience: "remote software teams",
  key_benefits: "async standups, focus timers, automatic sprint recaps",
  cta: "Start your free 14-day team trial",
};

export function SmarterPromptWorkspace() {
  const [activeTab, setActiveTab] = useState<"builder" | "library">("builder");
  const [prompts, setPrompts] = useState<PromptRecord[]>([]);
  const [activePromptId, setActivePromptId] = useState<string | null>(
    "seed-product-description"
  );

  // Builder state initialized to match the screenshot's Marketing Copy example
  const [title, setTitle] = useState("Product Description");
  const [category, setCategory] = useState("Marketing");
  const [task, setTask] = useState("Marketing Copy");
  const [details, setDetails] = useState(
    "Write a persuasive product description for a productivity app aimed at remote professionals."
  );
  const [tone, setTone] = useState("Professional");
  const [outputFormat, setOutputFormat] = useState("Bullet Points");
  const [variables, setVariables] = useState<string[]>([
    "product_name",
    "target_audience",
    "key_benefits",
    "cta",
  ]);
  const [model, setModel] = useState("gpt-4o");
  const [generatedPrompt, setGeneratedPrompt] = useState(
    "Write a persuasive product description for {product_name}, a productivity app designed for {target_audience}. Highlight the key benefits: {key_benefits}. Use a {tone} tone, format key features as bullet points, and include a strong call to action: {cta}."
  );

  // Test & Compare state
  const [variableValues, setVariableValues] = useState<Record<string, string>>(
    DEFAULT_VARIABLE_SAMPLES
  );
  const [comparison, setComparison] = useState<ComparisonResult | null>(null);

  // API & UI state
  const [serverStatus, setServerStatus] = useState<ProviderStatus>({
    openai: false,
    gemini: false,
    groq: false,
    openrouter: false,
  });
  const [clientKeys, setClientKeys] = useState<ClientApiKeys>({});
  const [keysModalOpen, setKeysModalOpen] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [providerBadge, setProviderBadge] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 3500);
  }, []);

  const refreshPrompts = useCallback(async () => {
    try {
      const res = await fetch("/api/prompts");
      if (res.ok) {
        const data = (await res.json()) as { prompts: PromptRecord[] };
        setPrompts(data.prompts);
      }
    } catch {
      showToast("error", "Could not refresh saved prompt library.");
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/prompts"), fetch("/api/status")])
      .then(async ([promptsRes, statusRes]) => {
        if (!active) return;
        try {
          const raw = localStorage.getItem(KEYS_STORAGE_KEY);
          if (raw) {
            setClientKeys(JSON.parse(raw) as ClientApiKeys);
          }
        } catch {
          // Ignore invalid localStorage payload
        }
        if (promptsRes.ok) {
          const data = (await promptsRes.json()) as { prompts: PromptRecord[] };
          if (active) setPrompts(data.prompts);
        }
        if (statusRes.ok) {
          const statusData = (await statusRes.json()) as {
            providers: ProviderStatus;
          };
          if (active) setServerStatus(statusData.providers);
        }
      })
      .catch(() => {
        if (active) showToast("error", "Could not load saved prompt library.");
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const activeVariables = useMemo(() => {
    const fromTemplate = extractVariables(generatedPrompt);
    return Array.from(new Set([...variables, ...fromTemplate]));
  }, [variables, generatedPrompt]);

  const currentModelOption = useMemo(
    () => MODEL_OPTIONS.find((m) => m.id === model) ?? MODEL_OPTIONS[0],
    [model]
  );

  const hasAnyApiKey = useMemo(() => {
    return (
      Object.values(serverStatus).some(Boolean) ||
      Boolean(
        clientKeys.openai ||
          clientKeys.gemini ||
          clientKeys.groq ||
          clientKeys.openrouter
      )
    );
  }, [serverStatus, clientKeys]);

  const isSelectedProviderConfigured = useMemo(() => {
    const p = currentModelOption.provider;
    return Boolean(serverStatus[p] || clientKeys[p]?.trim());
  }, [currentModelOption, serverStatus, clientKeys]);

  const handleSaveClientKeys = (nextKeys: ClientApiKeys) => {
    setClientKeys(nextKeys);
    try {
      localStorage.setItem(KEYS_STORAGE_KEY, JSON.stringify(nextKeys));
    } catch {
      // Ignore storage quota errors
    }
    showToast("success", "API keys updated.");
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task,
          details,
          tone,
          variables,
          outputFormat,
          model,
          clientKeys,
        }),
      });
      const data = (await res.json()) as {
        generatedPrompt?: string;
        providerUsed?: string;
        error?: string;
      };
      if (!res.ok || !data.generatedPrompt) {
        throw new Error(data.error || "Prompt generation failed.");
      }
      setGeneratedPrompt(data.generatedPrompt);
      setProviderBadge(data.providerUsed ?? null);
      showToast("success", "Prompt generated.");
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to generate prompt."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSavePrompt = async () => {
    if (!generatedPrompt.trim()) return;
    setIsSaving(true);
    try {
      const payload = {
        title: title.trim() || task,
        category,
        task,
        details,
        tone,
        outputFormat,
        variables: activeVariables,
        template: generatedPrompt,
        model,
      };

      const res = activePromptId
        ? await fetch(`/api/prompts/${activePromptId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/prompts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

      const data = (await res.json()) as {
        prompt?: PromptRecord;
        error?: string;
      };

      if (!res.ok || !data.prompt) {
        throw new Error(data.error || "Failed to save prompt.");
      }

      setActivePromptId(data.prompt.id);
      await refreshPrompts();
      showToast(
        "success",
        activePromptId ? "Saved changes to library." : "Added to Prompt Library."
      );
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Could not save prompt."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleRunCompare = async () => {
    if (!generatedPrompt.trim()) return;
    setIsComparing(true);
    try {
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          promptId: activePromptId,
          promptA: generatedPrompt,
          task,
          tone,
          outputFormat,
          variables: activeVariables,
          variableValues,
          model,
          clientKeys,
        }),
      });
      const data = (await res.json()) as {
        comparison?: ComparisonResult;
        error?: string;
      };
      if (!res.ok || !data.comparison) {
        throw new Error(data.error || "Comparison failed.");
      }
      setComparison(data.comparison);
      await refreshPrompts();
      showToast(
        "success",
        `A/B test complete — Score B: ${data.comparison.scoreB}/100`
      );
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to run comparison."
      );
    } finally {
      setIsComparing(false);
    }
  };

  const handleApplyOptimized = (promptB: string) => {
    setGeneratedPrompt(promptB);
    showToast("success", "Applied optimized Prompt B to Builder.");
  };

  const handleSelectPrompt = (item: PromptRecord) => {
    setActivePromptId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setTask(item.task);
    setDetails(item.details);
    setTone(item.tone);
    setOutputFormat(item.outputFormat);
    setVariables(item.variables);
    setModel(item.model);
    setGeneratedPrompt(item.template);
    setComparison(null);
    setProviderBadge(null);
    setActiveTab("builder");
  };

  const handleCreateNew = () => {
    setActivePromptId(null);
    setTitle("");
    setCategory("Marketing");
    setTask("Marketing Copy");
    setDetails("");
    setTone("Professional");
    setOutputFormat("Bullet Points");
    setVariables(["product_name", "target_audience"]);
    setGeneratedPrompt("");
    setComparison(null);
    setProviderBadge(null);
    setActiveTab("builder");
  };

  const handleToggleFavorite = async (item: PromptRecord) => {
    try {
      const res = await fetch(`/api/prompts/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFavorite: !item.isFavorite }),
      });
      if (res.ok) {
        setPrompts((prev) =>
          prev.map((p) =>
            p.id === item.id ? { ...p, isFavorite: !p.isFavorite } : p
          )
        );
      }
    } catch {
      showToast("error", "Failed to update favorite status.");
    }
  };

  const handleDeletePrompt = async (id: string) => {
    try {
      const res = await fetch(`/api/prompts/${id}`, { method: "DELETE" });
      if (res.ok) {
        setPrompts((prev) => prev.filter((p) => p.id !== id));
        if (activePromptId === id) {
          setActivePromptId(null);
        }
        showToast("success", "Prompt deleted from library.");
      }
    } catch {
      showToast("error", "Failed to delete prompt.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                  Smarter Prompt System
                </h1>
              </div>
              <p className="text-xs text-slate-500">
                Design better prompts. Get better results. Every time.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* View Tabs */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1">
              <button
                type="button"
                onClick={() => setActiveTab("builder")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === "builder"
                    ? "bg-white text-indigo-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FlaskConical className="h-3.5 w-3.5" />
                Builder &amp; Compare
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("library")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === "library"
                    ? "bg-white text-indigo-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <BookMarked className="h-3.5 w-3.5" />
                Prompt Library
                <span className="rounded-full bg-indigo-100 px-1.5 py-0.2 text-[10px] text-indigo-700">
                  {prompts.length}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setKeysModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                isSelectedProviderConfigured
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              {isSelectedProviderConfigured
                ? `${currentModelOption.badge} Connected`
                : hasAnyApiKey
                  ? "Configure Key"
                  : "API Keys (Demo Mode)"}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {!isSelectedProviderConfigured && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-950">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>
                Running in <strong>Demo Engine Mode</strong> for{" "}
                <strong>{currentModelOption.label}</strong>. Add a{" "}
                <strong>{currentModelOption.badge}</strong> API key in{" "}
                <button
                  type="button"
                  onClick={() => setKeysModalOpen(true)}
                  className="font-semibold underline hover:text-indigo-700"
                >
                  API Keys
                </button>{" "}
                or <code>.env.local</code> for live cloud model responses.
              </span>
            </div>
          </div>
        )}

        {activeTab === "builder" ? (
          <>
            <PromptBuilderPanel
              title={title}
              category={category}
              task={task}
              details={details}
              tone={tone}
              outputFormat={outputFormat}
              variables={variables}
              model={model}
              generatedPrompt={generatedPrompt}
              activePromptId={activePromptId}
              isGenerating={isGenerating}
              isSaving={isSaving}
              providerBadge={providerBadge}
              onTitleChange={setTitle}
              onCategoryChange={setCategory}
              onTaskChange={setTask}
              onDetailsChange={setDetails}
              onToneChange={setTone}
              onFormatChange={setOutputFormat}
              onVariablesChange={setVariables}
              onModelChange={setModel}
              onGeneratedPromptChange={setGeneratedPrompt}
              onGenerate={handleGenerate}
              onSave={handleSavePrompt}
            />

            <CompareResultsPanel
              variables={activeVariables}
              variableValues={variableValues}
              onVariableValueChange={(key, val) =>
                setVariableValues((prev) => ({ ...prev, [key]: val }))
              }
              onRunCompare={handleRunCompare}
              isComparing={isComparing}
              canRun={Boolean(generatedPrompt.trim())}
              comparison={comparison}
              onApplyOptimized={handleApplyOptimized}
            />
          </>
        ) : (
          <PromptLibraryPanel
            prompts={prompts}
            activePromptId={activePromptId}
            onSelectPrompt={handleSelectPrompt}
            onCreateNew={handleCreateNew}
            onToggleFavorite={handleToggleFavorite}
            onDeletePrompt={handleDeletePrompt}
          />
        )}
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold shadow-lg">
          {toast.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600" />
          )}
          <span className="text-slate-800">{toast.text}</span>
        </div>
      )}

      <ApiKeysModal
        open={keysModalOpen}
        onClose={() => setKeysModalOpen(false)}
        clientKeys={clientKeys}
        serverStatus={serverStatus}
        onSaveKeys={handleSaveClientKeys}
      />
    </div>
  );
}
