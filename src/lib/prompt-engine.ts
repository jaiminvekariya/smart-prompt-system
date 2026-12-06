import type { ScoreBreakdown } from "@/types/prompt";

/**
 * Extract unique variable names from `{variable_name}` placeholders in a prompt string.
 */
export function extractVariables(text: string): string[] {
  const matches = text.match(/\{([a-zA-Z0-9_]+)\}/g);
  if (!matches) return [];
  const seen = new Set<string>();
  for (const raw of matches) {
    seen.add(raw.slice(1, -1));
  }
  return Array.from(seen);
}

/**
 * Normalize a user-typed variable token into snake_case without braces.
 */
export function normalizeVariableName(input: string): string {
  return input
    .trim()
    .replace(/^\{+|\}+$/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/**
 * Substitute `{variable}` placeholders using provided test values.
 * Missing values keep a clear bracketed placeholder so outputs remain readable.
 */
export function interpolatePrompt(
  template: string,
  values: Record<string, string>
): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key: string) => {
    const val = values[key]?.trim();
    return val ? val : match;
  });
}

/**
 * Build a clean, structured baseline prompt from the 5-step builder inputs.
 */
export function buildStructuredPrompt(params: {
  task: string;
  details: string;
  tone: string;
  variables: string[];
  outputFormat: string;
}): string {
  const { task, details, tone, variables, outputFormat } = params;
  const cleanDetails =
    details.trim() ||
    `Create a high-impact ${task.toLowerCase()} tailored to the target context.`;

  const varList = variables
    .map((v) => v.trim())
    .filter(Boolean)
    .map((v) => `{${v}}`);

  const hasEmbeddedVars = varList.some((token) => cleanDetails.includes(token));

  const lines: string[] = [
    `Role: Act as an expert specialist in ${task}.`,
    `Objective: ${cleanDetails}`,
  ];

  if (varList.length > 0 && !hasEmbeddedVars) {
    lines.push(`Context Inputs:`);
    for (const token of varList) {
      const label = token.slice(1, -1).replace(/_/g, " ");
      lines.push(`- ${label}: ${token}`);
    }
  }

  lines.push(`Tone & Style: ${tone}.`);
  lines.push(`Output Format: Present the final response as ${outputFormat}.`);
  lines.push(
    `Quality Bar: Be specific, avoid generic filler, and directly address the objective.`
  );

  return lines.join("\n");
}

/**
 * Produce an upgraded, engineered version of a prompt for A/B comparison fallback.
 */
export function buildOptimizedPromptHeuristic(params: {
  promptA: string;
  task: string;
  tone: string;
  variables: string[];
  outputFormat: string;
}): string {
  const { promptA, task, tone, variables, outputFormat } = params;
  const vars = variables.length > 0 ? variables : extractVariables(promptA);
  const varSection =
    vars.length > 0
      ? `\n### Inputs\n${vars
          .map((v) => `- **${v.replace(/_/g, " ")}**: {${v}}`)
          .join("\n")}`
      : "";

  return [
    `### Role & Persona`,
    `You are a senior ${task} strategist known for high-converting, clarity-first execution.`,
    ``,
    `### Primary Task`,
    promptA.trim(),
    varSection,
    ``,
    `### Guardrails & Constraints`,
    `- Tone: Maintain a consistently **${tone}** voice throughout.`,
    `- Specificity: Use concrete outcomes, clear value propositions, and zero generic clichés.`,
    `- Audience Alignment: Prioritize reader pain points and actionable next steps.`,
    ``,
    `### Required Output Format`,
    `Deliver the response strictly formatted as **${outputFormat}**, ready to publish without extra preamble.`,
  ]
    .filter((line) => line !== undefined)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}

/**
 * Deterministic rubric scorer (0-100) evaluating clarity, context, constraints, and format.
 */
export function scorePromptHeuristic(prompt: string): {
  score: number;
  breakdown: ScoreBreakdown;
} {
  const text = prompt.trim();
  const wordCount = text ? text.split(/\s+/).length : 0;
  const lower = text.toLowerCase();

  let clarity = 12;
  if (wordCount >= 18) clarity += 5;
  if (wordCount >= 35) clarity += 4;
  if (/role|act as|you are|persona|objective|task/i.test(text)) clarity += 4;
  clarity = Math.min(25, clarity);

  let context = 10;
  const vars = extractVariables(text);
  if (vars.length >= 1) context += 6;
  if (vars.length >= 3) context += 5;
  if (/audience|target|context|input|goal|benefit/i.test(lower)) context += 4;
  context = Math.min(25, context);

  let constraints = 9;
  if (/tone|style|voice/i.test(lower)) constraints += 5;
  if (/avoid|must|only|strictly|constraint|guardrail|specific|concise/i.test(lower)) {
    constraints += 6;
  }
  if (/cta|call to action|actionable|measurable/i.test(lower)) constraints += 5;
  constraints = Math.min(25, constraints);

  let format = 10;
  if (/format|bullet|markdown|table|json|step-by-step|paragraph|section/i.test(lower)) {
    format += 8;
  }
  if (text.includes("\n") || text.includes("###") || text.includes("- ")) {
    format += 7;
  }
  format = Math.min(25, format);

  const score = Math.min(99, clarity + context + constraints + format);
  return {
    score,
    breakdown: { clarity, context, constraints, format },
  };
}
