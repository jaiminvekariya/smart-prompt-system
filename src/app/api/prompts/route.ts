import { NextRequest, NextResponse } from "next/server";
import { createPrompt, listPrompts } from "@/lib/db";
import { extractVariables } from "@/lib/prompt-engine";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category") ?? undefined;
    const favoritesOnly = searchParams.get("favorites") === "true";
    const search = searchParams.get("q") ?? undefined;

    const prompts = listPrompts({ category, favoritesOnly, search });
    return NextResponse.json({ prompts });
  } catch (error) {
    console.error("GET /api/prompts failed:", error);
    return NextResponse.json(
      { error: "Failed to load prompts." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      title?: string;
      category?: string;
      task?: string;
      details?: string;
      tone?: string;
      outputFormat?: string;
      variables?: string[];
      template?: string;
      optimizedTemplate?: string | null;
      model?: string;
      isFavorite?: boolean;
      lastScore?: number | null;
    };

    const template = body.template?.trim() ?? "";
    if (!template) {
      return NextResponse.json(
        { error: "Prompt template text is required." },
        { status: 400 }
      );
    }

    const derivedVars =
      body.variables && body.variables.length > 0
        ? body.variables
        : extractVariables(template);

    const created = createPrompt({
      title: body.title?.trim() || body.task?.trim() || "Untitled Prompt",
      category: body.category || "Marketing",
      task: body.task || "Marketing Copy",
      details: body.details || "",
      tone: body.tone || "Professional",
      outputFormat: body.outputFormat || "Bullet Points",
      variables: derivedVars,
      template,
      optimizedTemplate: body.optimizedTemplate ?? null,
      model: body.model || "gpt-4o",
      isFavorite: Boolean(body.isFavorite),
      lastScore: body.lastScore ?? null,
    });

    return NextResponse.json({ prompt: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/prompts failed:", error);
    return NextResponse.json(
      { error: "Failed to save prompt." },
      { status: 500 }
    );
  }
}
