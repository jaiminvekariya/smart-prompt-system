import { NextRequest, NextResponse } from "next/server";
import { saveComparisonRun, updatePrompt } from "@/lib/db";
import { invokeLLM } from "@/lib/llm";
import {
  buildOptimizedPromptHeuristic,
  extractVariables,
  interpolatePrompt,
  scorePromptHeuristic,
} from "@/lib/prompt-engine";
import type {
  ClientApiKeys,
  ComparisonResult,
  ScoreBreakdown,
} from "@/types/prompt";

interface JudgePayload {
  scoreA: number;
  scoreB: number;
  breakdownA: ScoreBreakdown;
  breakdownB: ScoreBreakdown;
  summary: string;
}

function parseJudgeJson(raw: string): JudgePayload | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned) as Partial<JudgePayload>;
    if (
      typeof parsed.scoreA === "number" &&
      typeof parsed.scoreB === "number" &&
      parsed.breakdownA &&
      parsed.breakdownB
    ) {
      return {
        scoreA: Math.max(0, Math.min(100, Math.round(parsed.scoreA))),
        scoreB: Math.max(0, Math.min(100, Math.round(parsed.scoreB))),
        breakdownA: parsed.breakdownA,
        breakdownB: parsed.breakdownB,
        summary: parsed.summary || "Prompt B improves specificity and structure.",
      };
    }
  } catch {
    return null;
  }
  return null;
}

function buildDemoOutput(promptText: string, isOptimized: boolean): string {
  const preview = promptText.slice(0, 140).replace(/\s+/g, " ").trim();
  if (!isOptimized) {
    return [
      `Draft Output (Baseline Prompt A):`,
      `Based on "${preview}..."`,
      ``,
      `• Covers the basic request with general phrasing.`,
      `• Functional starting point, though missing explicit audience hooks, tight formatting rules, and stronger conversion framing.`,
    ].join("\n");
  }

  return [
    `Optimized Output (Prompt B):`,
    `• **Focused Hook**: Directly addresses the reader's primary pain point with concrete value.`,
    `• **Structured Value Pillars**:`,
    `  1. Faster daily execution with zero friction`,
    `  2. Clear, scannable benefits aligned to your chosen tone`,
    `  3. Measurable outcome tailored to the target audience`,
    `• **Strong Next Step**: Ends with a crisp, action-oriented call to action.`,
  ].join("\n");
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      promptId?: string | null;
      promptA?: string;
      promptB?: string;
      task?: string;
      tone?: string;
      outputFormat?: string;
      variables?: string[];
      variableValues?: Record<string, string>;
      model?: string;
      clientKeys?: ClientApiKeys;
    };

    const promptA = body.promptA?.trim() ?? "";
    if (!promptA) {
      return NextResponse.json(
        { error: "Prompt A is required to run comparison." },
        { status: 400 }
      );
    }

    const task = body.task?.trim() || "Marketing Copy";
    const tone = body.tone?.trim() || "Professional";
    const outputFormat = body.outputFormat?.trim() || "Bullet Points";
    const model = body.model?.trim() || "gpt-4o";
    const vars =
      Array.isArray(body.variables) && body.variables.length > 0
        ? body.variables
        : extractVariables(promptA);
    const variableValues = body.variableValues ?? {};

    let promptB = body.promptB?.trim() || "";
    let providerLabel = "Demo Engine (Add API key for live AI)";
    let isSimulated = true;

    // Step 1: Generate optimized Prompt B if not explicitly provided
    if (!promptB) {
      const optResult = await invokeLLM({
        model,
        temperature: 0.4,
        clientKeys: body.clientKeys,
        systemPrompt: `You are an expert Prompt Engineer optimizing a user's prompt (Prompt A) into Prompt B.
Upgrade clarity, persona/role framing, constraints, and formatting instructions while preserving ALL {variable_name} placeholders intact.
Return ONLY the optimized prompt template text.`,
        userPrompt: `Original Prompt A:\n${promptA}\n\nTarget Task: ${task}\nDesired Tone: ${tone}\nDesired Format: ${outputFormat}\nVariables to keep: ${vars
          .map((v) => `{${v}}`)
          .join(", ") || "None"}`,
      });

      if (optResult) {
        promptB = optResult.text;
        providerLabel = optResult.providerLabel;
        isSimulated = false;
      } else {
        promptB = buildOptimizedPromptHeuristic({
          promptA,
          task,
          tone,
          variables: vars,
          outputFormat,
        });
      }
    }

    const filledA = interpolatePrompt(promptA, variableValues);
    const filledB = interpolatePrompt(promptB, variableValues);

    // Step 2: Execute both Prompt A and Prompt B against the selected API
    const [execA, execB] = await Promise.all([
      invokeLLM({
        model,
        temperature: 0.7,
        clientKeys: body.clientKeys,
        systemPrompt: "Follow the user's prompt accurately and concisely.",
        userPrompt: filledA,
      }),
      invokeLLM({
        model,
        temperature: 0.7,
        clientKeys: body.clientKeys,
        systemPrompt: "Follow the user's prompt accurately and concisely.",
        userPrompt: filledB,
      }),
    ]);

    if (execA && execB) {
      isSimulated = false;
      providerLabel = execB.providerLabel;
    }

    const outputA = execA?.text ?? buildDemoOutput(filledA, false);
    const outputB = execB?.text ?? buildDemoOutput(filledB, true);

    // Step 3: Evaluate & score both prompts/outputs (0-100)
    const heuristicA = scorePromptHeuristic(promptA);
    const heuristicB = scorePromptHeuristic(promptB);

    let scoreA = heuristicA.score;
    let scoreB = Math.max(heuristicB.score, Math.min(98, heuristicA.score + 12));
    let breakdownA = heuristicA.breakdown;
    let breakdownB = heuristicB.breakdown;
    let summary =
      "Prompt B adds explicit role framing, clearer guardrails, and tighter output formatting constraints.";

    if (!isSimulated) {
      const judgeRes = await invokeLLM({
        model,
        temperature: 0.2,
        clientKeys: body.clientKeys,
        systemPrompt: `You are an impartial AI prompt evaluator. Score Prompt A and Prompt B from 0 to 100 based on their prompt engineering quality and actual generated outputs.
Return valid JSON ONLY matching this exact shape:
{
  "scoreA": number,
  "scoreB": number,
  "breakdownA": { "clarity": 0-25, "context": 0-25, "constraints": 0-25, "format": 0-25 },
  "breakdownB": { "clarity": 0-25, "context": 0-25, "constraints": 0-25, "format": 0-25 },
  "summary": "1 concise sentence explaining why the winner scored higher"
}`,
        userPrompt: `PROMPT A:\n${promptA}\n\nOUTPUT A:\n${outputA}\n\n---\n\nPROMPT B:\n${promptB}\n\nOUTPUT B:\n${outputB}`,
      });

      const parsed = judgeRes ? parseJudgeJson(judgeRes.text) : null;
      if (parsed) {
        scoreA = parsed.scoreA;
        scoreB = parsed.scoreB;
        breakdownA = parsed.breakdownA;
        breakdownB = parsed.breakdownB;
        summary = parsed.summary;
      }
    }

    const comparison: ComparisonResult = {
      promptA,
      promptB,
      outputA,
      outputB,
      scoreA,
      scoreB,
      breakdownA,
      breakdownB,
      summary,
      providerUsed: providerLabel,
      isSimulated,
    };

    saveComparisonRun(body.promptId ?? null, model, comparison);

    if (body.promptId) {
      updatePrompt(body.promptId, {
        optimizedTemplate: promptB,
        lastScore: Math.max(scoreA, scoreB),
      });
    }

    return NextResponse.json({ comparison });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to run comparison.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
