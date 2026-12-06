"use client";

import { CheckCircle2, KeyRound, ShieldCheck, X } from "lucide-react";
import { useState } from "react";
import type { ClientApiKeys, ProviderId, ProviderStatus } from "@/types/prompt";

interface ApiKeysModalProps {
  open: boolean;
  onClose: () => void;
  clientKeys: ClientApiKeys;
  serverStatus: ProviderStatus;
  onSaveKeys: (keys: ClientApiKeys) => void;
}

const PROVIDERS: Array<{
  id: ProviderId;
  name: string;
  envVar: string;
  placeholder: string;
  hint: string;
}> = [
  {
    id: "gemini",
    name: "Google Gemini",
    envVar: "GEMINI_API_KEY",
    placeholder: "AIza...",
    hint: "Free tier available via Google AI Studio",
  },
  {
    id: "openai",
    name: "OpenAI (GPT-4o)",
    envVar: "OPENAI_API_KEY",
    placeholder: "sk-...",
    hint: "Powers GPT-4o and GPT-4o mini",
  },
  {
    id: "groq",
    name: "Groq",
    envVar: "GROQ_API_KEY",
    placeholder: "gsk_...",
    hint: "Fast inference for Llama 3.3 70B",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    envVar: "OPENROUTER_API_KEY",
    placeholder: "sk-or-...",
    hint: "Access Claude 3.5 Sonnet and other models",
  },
];

export function ApiKeysModal({
  open,
  onClose,
  clientKeys,
  serverStatus,
  onSaveKeys,
}: ApiKeysModalProps) {
  const [draft, setDraft] = useState<ClientApiKeys>(clientKeys);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveKeys({
      gemini: draft.gemini?.trim() || undefined,
      openai: draft.openai?.trim() || undefined,
      groq: draft.groq?.trim() || undefined,
      openrouter: draft.openrouter?.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                API Provider Configuration
              </h2>
              <p className="text-xs text-slate-500">
                Connect cloud AI APIs or add keys in <code>.env.local</code>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {PROVIDERS.map((p) => {
            const hasEnv = serverStatus[p.id];
            const hasLocal = Boolean(draft[p.id]?.trim());
            const active = hasEnv || hasLocal;

            return (
              <div key={p.id} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    {p.name}
                  </label>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      active
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {active && <CheckCircle2 className="h-3 w-3" />}
                    {hasEnv
                      ? `Loaded from .env.local`
                      : hasLocal
                        ? "Saved in browser"
                        : "Not configured"}
                  </span>
                </div>
                <input
                  type="password"
                  value={draft[p.id] ?? ""}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, [p.id]: e.target.value }))
                  }
                  placeholder={
                    hasEnv
                      ? `Using ${p.envVar} from server environment (optional override)`
                      : p.placeholder
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 outline-hidden transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
                <p className="text-[11px] text-slate-400">{p.hint}</p>
              </div>
            );
          })}

          <div className="flex items-start gap-2 rounded-xl bg-indigo-50/70 p-3 text-xs text-indigo-900">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
            <span>
              Keys entered here are stored in your local browser storage and sent
              only to your local Next.js API routes. Without a key, the app runs
              in Demo Engine mode so you can still test all workflows.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              Save API Keys
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
