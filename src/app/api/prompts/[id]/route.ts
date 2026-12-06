import { NextRequest, NextResponse } from "next/server";
import { deletePrompt, getPromptById, updatePrompt } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const prompt = getPromptById(id);
  if (!prompt) {
    return NextResponse.json({ error: "Prompt not found." }, { status: 404 });
  }
  return NextResponse.json({ prompt });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await req.json()) as Record<string, unknown>;
    const updated = updatePrompt(id, body);
    if (!updated) {
      return NextResponse.json({ error: "Prompt not found." }, { status: 404 });
    }
    return NextResponse.json({ prompt: updated });
  } catch (error) {
    console.error("PATCH /api/prompts/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to update prompt." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const removed = deletePrompt(id);
  if (!removed) {
    return NextResponse.json({ error: "Prompt not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
