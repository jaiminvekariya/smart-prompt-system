import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { ComparisonResult, PromptRecord } from "@/types/prompt";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "prompts.db");

interface PromptRow {
  id: string;
  title: string;
  category: string;
  task: string;
  details: string;
  tone: string;
  output_format: string;
  variables_json: string;
  template: string;
  optimized_template: string | null;
  model: string;
  is_favorite: number;
  last_score: number | null;
  created_at: string;
  updated_at: string;
}

declare global {
  var __smarterPromptDb: DatabaseSync | undefined;
}

function mapPromptRow(row: PromptRow): PromptRecord {
  let variables: string[] = [];
  try {
    const parsed = JSON.parse(row.variables_json);
    if (Array.isArray(parsed)) {
      variables = parsed.map(String);
    }
  } catch {
    variables = [];
  }

  return {
    id: row.id,
    title: row.title,
    category: row.category,
    task: row.task,
    details: row.details,
    tone: row.tone,
    outputFormat: row.output_format,
    variables,
    template: row.template,
    optimizedTemplate: row.optimized_template,
    model: row.model,
    isFavorite: row.is_favorite === 1,
    lastScore: row.last_score,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function seedInitialPrompts(db: DatabaseSync): void {
  const countRow = db
    .prepare("SELECT COUNT(*) as count FROM prompts")
    .get() as { count: number } | undefined;

  if (countRow && countRow.count > 0) return;

  const now = new Date().toISOString();
  const seeds: Omit<PromptRecord, "createdAt" | "updatedAt">[] = [
    {
      id: "seed-product-description",
      title: "Product Description",
      category: "Marketing",
      task: "Marketing Copy",
      details:
        "Write a persuasive product description for a productivity app aimed at remote professionals.",
      tone: "Professional",
      outputFormat: "Bullet Points",
      variables: ["product_name", "target_audience", "key_benefits", "cta"],
      template:
        "Write a persuasive product description for {product_name}, a productivity app designed for {target_audience}. Highlight the key benefits: {key_benefits}. Use a {tone} tone, format key features as bullet points, and include a strong call to action: {cta}.",
      optimizedTemplate:
        "### Role\nAct as a senior SaaS conversion copywriter.\n\n### Objective\nWrite a high-converting product description for **{product_name}**, built specifically for **{target_audience}**.\n\n### Key Inputs\n- Core Benefits: {key_benefits}\n- Desired Call-to-Action: {cta}\n\n### Constraints & Format\n- Tone: Professional, confident, and outcome-focused.\n- Format: Open with a 2-sentence hook, follow with scannable bullet points linking features to time saved, and end with {cta}.",
      model: "gpt-4o",
      isFavorite: true,
      lastScore: 95,
    },
    {
      id: "seed-blog-outline",
      title: "Blog Post Outline",
      category: "Content",
      task: "Blog Post Outline",
      details:
        "Create an SEO-friendly long-form article outline with clear H2/H3 structure and actionable takeaways.",
      tone: "Friendly & Conversational",
      outputFormat: "Structured Markdown",
      variables: ["topic", "target_audience", "primary_keyword", "word_count"],
      template:
        "Create a detailed blog post outline on {topic} for {target_audience}. Target the primary keyword '{primary_keyword}', aim for a {word_count}-word article structure, and include engaging H2/H3 headings plus key takeaways per section.",
      optimizedTemplate: null,
      model: "gemini-3.5-flash",
      isFavorite: true,
      lastScore: 89,
    },
    {
      id: "seed-social-post",
      title: "Social Media Post",
      category: "Social Media",
      task: "Social Media Post",
      details:
        "Draft a scroll-stopping LinkedIn/X post with a strong first-line hook and discussion prompt.",
      tone: "Creative & Bold",
      outputFormat: "Short Paragraph",
      variables: ["platform", "announcement", "target_audience", "cta"],
      template:
        "Write an engaging {platform} post announcing {announcement} for {target_audience}. Open with a bold hook, keep paragraphs short for mobile readability, and close with {cta}.",
      optimizedTemplate: null,
      model: "gpt-4o",
      isFavorite: false,
      lastScore: 86,
    },
    {
      id: "seed-email-followup",
      title: "Email Follow-up",
      category: "Email",
      task: "Email Follow-up",
      details:
        "Send a polite, value-driven post-demo follow-up email that addresses next steps clearly.",
      tone: "Executive & Concise",
      outputFormat: "Structured Markdown",
      variables: ["recipient_name", "company_name", "key_takeaway", "next_step"],
      template:
        "Write a concise follow-up email to {recipient_name} at {company_name}. Recap our key takeaway ({key_takeaway}) and propose a clear next step: {next_step}. Keep it under 150 words.",
      optimizedTemplate: null,
      model: "gemini-3.5-flash",
      isFavorite: true,
      lastScore: 92,
    },
    {
      id: "seed-market-research",
      title: "Market Research Summary",
      category: "Research",
      task: "Market Research Summary",
      details:
        "Synthesize competitor positioning, pricing gaps, and top customer pain points into an executive brief.",
      tone: "Technical & Precise",
      outputFormat: "Comparison Table",
      variables: ["industry", "competitors", "region", "goal"],
      template:
        "Summarize the competitive landscape in {industry} across {region}, comparing {competitors}. Present strengths, weaknesses, and strategic opportunities to achieve {goal} in a comparison table.",
      optimizedTemplate: null,
      model: "gpt-4o",
      isFavorite: false,
      lastScore: 90,
    },
  ];

  const insert = db.prepare(`
    INSERT INTO prompts (
      id, title, category, task, details, tone, output_format,
      variables_json, template, optimized_template, model,
      is_favorite, last_score, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const s of seeds) {
    insert.run(
      s.id,
      s.title,
      s.category,
      s.task,
      s.details,
      s.tone,
      s.outputFormat,
      JSON.stringify(s.variables),
      s.template,
      s.optimizedTemplate,
      s.model,
      s.isFavorite ? 1 : 0,
      s.lastScore,
      now,
      now
    );
  }
}

export function getDb(): DatabaseSync {
  if (globalThis.__smarterPromptDb) {
    return globalThis.__smarterPromptDb;
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS prompts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      task TEXT NOT NULL,
      details TEXT NOT NULL,
      tone TEXT NOT NULL,
      output_format TEXT NOT NULL,
      variables_json TEXT NOT NULL,
      template TEXT NOT NULL,
      optimized_template TEXT,
      model TEXT NOT NULL,
      is_favorite INTEGER NOT NULL DEFAULT 0,
      last_score INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS comparison_runs (
      id TEXT PRIMARY KEY,
      prompt_id TEXT,
      model TEXT NOT NULL,
      prompt_a TEXT NOT NULL,
      prompt_b TEXT NOT NULL,
      output_a TEXT NOT NULL,
      output_b TEXT NOT NULL,
      score_a INTEGER NOT NULL,
      score_b INTEGER NOT NULL,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  seedInitialPrompts(db);
  db.exec(`
    UPDATE prompts SET model = 'gemini-3.5-flash' WHERE model = 'gemini-2.5-flash';
    UPDATE prompts SET model = 'gemini-3.5-pro' WHERE model = 'gemini-2.5-pro';
  `);
  globalThis.__smarterPromptDb = db;
  return db;
}

export function listPrompts(filters?: {
  category?: string;
  favoritesOnly?: boolean;
  search?: string;
}): PromptRecord[] {
  const db = getDb();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (filters?.category && filters.category !== "All") {
    clauses.push("category = ?");
    params.push(filters.category);
  }

  if (filters?.favoritesOnly) {
    clauses.push("is_favorite = 1");
  }

  if (filters?.search?.trim()) {
    const q = `%${filters.search.trim().toLowerCase()}%`;
    clauses.push(
      "(LOWER(title) LIKE ? OR LOWER(template) LIKE ? OR LOWER(category) LIKE ? OR LOWER(task) LIKE ?)"
    );
    params.push(q, q, q, q);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = db
    .prepare(`SELECT * FROM prompts ${where} ORDER BY is_favorite DESC, updated_at DESC`)
    .all(...params) as unknown as PromptRow[];

  return rows.map(mapPromptRow);
}

export function getPromptById(id: string): PromptRecord | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM prompts WHERE id = ?")
    .get(id) as unknown as PromptRow | undefined;
  return row ? mapPromptRow(row) : null;
}

export function createPrompt(input: {
  title: string;
  category: string;
  task: string;
  details: string;
  tone: string;
  outputFormat: string;
  variables: string[];
  template: string;
  optimizedTemplate?: string | null;
  model: string;
  isFavorite?: boolean;
  lastScore?: number | null;
}): PromptRecord {
  const db = getDb();
  const id = `prm_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO prompts (
      id, title, category, task, details, tone, output_format,
      variables_json, template, optimized_template, model,
      is_favorite, last_score, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.title.trim(),
    input.category,
    input.task,
    input.details,
    input.tone,
    input.outputFormat,
    JSON.stringify(input.variables),
    input.template,
    input.optimizedTemplate ?? null,
    input.model,
    input.isFavorite ? 1 : 0,
    input.lastScore ?? null,
    now,
    now
  );

  return getPromptById(id)!;
}

export function updatePrompt(
  id: string,
  patch: Partial<{
    title: string;
    category: string;
    task: string;
    details: string;
    tone: string;
    outputFormat: string;
    variables: string[];
    template: string;
    optimizedTemplate: string | null;
    model: string;
    isFavorite: boolean;
    lastScore: number | null;
  }>
): PromptRecord | null {
  const existing = getPromptById(id);
  if (!existing) return null;

  const next = {
    title: patch.title ?? existing.title,
    category: patch.category ?? existing.category,
    task: patch.task ?? existing.task,
    details: patch.details ?? existing.details,
    tone: patch.tone ?? existing.tone,
    outputFormat: patch.outputFormat ?? existing.outputFormat,
    variables: patch.variables ?? existing.variables,
    template: patch.template ?? existing.template,
    optimizedTemplate:
      patch.optimizedTemplate !== undefined
        ? patch.optimizedTemplate
        : existing.optimizedTemplate,
    model: patch.model ?? existing.model,
    isFavorite:
      patch.isFavorite !== undefined ? patch.isFavorite : existing.isFavorite,
    lastScore:
      patch.lastScore !== undefined ? patch.lastScore : existing.lastScore,
  };

  const now = new Date().toISOString();
  const db = getDb();
  db.prepare(`
    UPDATE prompts
    SET title = ?, category = ?, task = ?, details = ?, tone = ?,
        output_format = ?, variables_json = ?, template = ?,
        optimized_template = ?, model = ?, is_favorite = ?,
        last_score = ?, updated_at = ?
    WHERE id = ?
  `).run(
    next.title,
    next.category,
    next.task,
    next.details,
    next.tone,
    next.outputFormat,
    JSON.stringify(next.variables),
    next.template,
    next.optimizedTemplate,
    next.model,
    next.isFavorite ? 1 : 0,
    next.lastScore,
    now,
    id
  );

  return getPromptById(id);
}

export function deletePrompt(id: string): boolean {
  const db = getDb();
  const result = db.prepare("DELETE FROM prompts WHERE id = ?").run(id);
  return Number(result.changes) > 0;
}

export function saveComparisonRun(
  promptId: string | null,
  model: string,
  result: ComparisonResult
): void {
  const db = getDb();
  const id = `cmp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  db.prepare(`
    INSERT INTO comparison_runs (
      id, prompt_id, model, prompt_a, prompt_b, output_a, output_b,
      score_a, score_b, summary, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    promptId,
    model,
    result.promptA,
    result.promptB,
    result.outputA,
    result.outputB,
    result.scoreA,
    result.scoreB,
    result.summary,
    new Date().toISOString()
  );
}
