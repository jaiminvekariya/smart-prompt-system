import { NextRequest, NextResponse } from "next/server";
import { invokeLLM } from "@/lib/llm";
import { buildStructuredPrompt, scorePromptHeuristic } from "@/lib/prompt-engine";
import type { ClientApiKeys } from "@/types/prompt";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      task?: string;
      details?: string;
      tone?: string;
      variables?: string[];
      outputFormat?: string;
      model?: string;
      clientKeys?: ClientApiKeys;
    };

    const task = body.task?.trim() || "Marketing Copy";
    const details = body.details?.trim() || "";
    const tone = body.tone?.trim() || "Professional";
    const variables = Array.isArray(body.variables) ? body.variables : [];
    const outputFormat = body.outputFormat?.trim() || "Bullet Points";
    const model = body.model?.trim() || "gpt-4o";

    const varTokens = variables.map((v) => `{${v}}`).join(", ");

    const systemPrompt = `You are a Principal Prompt Engineer.
Your job is to craft a single, reusable, production-ready prompt template based on the user's configuration.
Rules:
1. Preserve every requested variable placeholder EXACTLY in curly-brace syntax like {variable_name}.
2. Make the prompt clear, specific, and structured with role, task objective, tone guidance, and output format constraints.
3. Return ONLY the generated prompt text itself — no markdown code fences or extra explanation.`;

    const userPrompt = `Task Category: ${task}
Details: ${details || "General high-impact output for this task"}
Tone: ${tone}
Required Variables to embed: ${varTokens || "None"}
Output Format: ${outputFormat}`;

    const llmResult = await invokeLLM({
      model,
      systemPrompt,
      userPrompt,
      temperature: 0.4,
      clientKeys: body.clientKeys,
    });

    if (llmResult) {
      const heuristic = scorePromptHeuristic(llmResult.text);
      return NextResponse.json({
        generatedPrompt: llmResult.text,
        score: heuristic.score,
        providerUsed: llmResult.providerLabel,
        isSimulated: false,
      });
    }

    const fallbackPrompt = buildStructuredPrompt({
      task,
      details,
      tone,
      variables,
      outputFormat,
    });
    const heuristic = scorePromptHeuristic(fallbackPrompt);

    return NextResponse.json({
      generatedPrompt: fallbackPrompt,
      score: heuristic.score,
      providerUsed: "Demo Engine (Add API key for live AI)",
      isSimulated: true,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate prompt.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
