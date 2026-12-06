import {
  MODEL_OPTIONS,
  type ClientApiKeys,
  type ProviderId,
  type ProviderStatus,
} from "@/types/prompt";

const ENV_KEY_MAP: Record<ProviderId, string> = {
  openai: "OPENAI_API_KEY",
  gemini: "GEMINI_API_KEY",
  groq: "GROQ_API_KEY",
  openrouter: "OPENROUTER_API_KEY",
};

const OPENAI_COMPAT_ENDPOINTS: Record<Exclude<ProviderId, "gemini">, string> = {
  openai: "https://api.openai.com/v1/chat/completions",
  groq: "https://api.groq.com/openai/v1/chat/completions",
  openrouter: "https://openrouter.ai/api/v1/chat/completions",
};

export function getServerProviderStatus(): ProviderStatus {
  return {
    openai: Boolean(process.env.OPENAI_API_KEY?.trim()),
    gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
    groq: Boolean(process.env.GROQ_API_KEY?.trim()),
    openrouter: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
  };
}

export function resolveApiKey(
  provider: ProviderId,
  clientKeys?: ClientApiKeys
): string | null {
  const clientVal = clientKeys?.[provider]?.trim();
  if (clientVal) return clientVal;
  const envVal = process.env[ENV_KEY_MAP[provider]]?.trim();
  return envVal || null;
}

export function getModelOption(modelId: string) {
  return (
    MODEL_OPTIONS.find((m) => m.id === modelId) ?? {
      id: modelId,
      label: modelId,
      provider: "openai" as ProviderId,
      badge: "Custom",
    }
  );
}

async function callOpenAICompatible(params: {
  provider: Exclude<ProviderId, "gemini">;
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
}): Promise<string> {
  const { provider, apiKey, model, systemPrompt, userPrompt, temperature = 0.7 } =
    params;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };

  if (provider === "openrouter") {
    headers["HTTP-Referer"] = "http://localhost:3000";
    headers["X-Title"] = "Smarter Prompt System";
  }

  const res = await fetch(OPENAI_COMPAT_ENDPOINTS[provider], {
    method: "POST",
    headers,
    body: JSON.stringify({
      model,
      temperature,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string };
  };

  if (!res.ok) {
    throw new Error(
      data.error?.message || `${provider} API failed with status ${res.status}`
    );
  }

  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error(`${provider} API returned an empty response.`);
  }
  return content;
}

async function callGemini(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
}): Promise<string> {
  const { apiKey, model, systemPrompt, userPrompt, temperature = 0.7 } = params;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature,
      },
    }),
  });

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
    error?: { message?: string };
  };

  if (!res.ok) {
    throw new Error(
      data.error?.message || `Gemini API failed with status ${res.status}`
    );
  }

  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .map((p) => p.text ?? "")
    .join("")
    .trim();

  if (!text) {
    throw new Error("Gemini API returned an empty response.");
  }
  return text;
}

/**
 * Call the selected LLM provider. Returns null if no API key is available
 * for the target provider so callers can gracefully fall back to Demo Mode.
 */
export async function invokeLLM(params: {
  model: string;
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  clientKeys?: ClientApiKeys;
}): Promise<{ text: string; providerLabel: string } | null> {
  const option = getModelOption(params.model);
  const apiKey = resolveApiKey(option.provider, params.clientKeys);

  if (!apiKey) {
    return null;
  }

  if (option.provider === "gemini") {
    const text = await callGemini({
      apiKey,
      model: option.id,
      systemPrompt: params.systemPrompt,
      userPrompt: params.userPrompt,
      temperature: params.temperature,
    });
    return { text, providerLabel: `${option.badge} (${option.label})` };
  }

  const text = await callOpenAICompatible({
    provider: option.provider,
    apiKey,
    model: option.id,
    systemPrompt: params.systemPrompt,
    userPrompt: params.userPrompt,
    temperature: params.temperature,
  });

  return { text, providerLabel: `${option.badge} (${option.label})` };
}
