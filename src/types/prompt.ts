export type ProviderId = "openai" | "gemini" | "groq" | "openrouter";

export interface ModelOption {
  id: string;
  label: string;
  provider: ProviderId;
  badge: string;
}

export const MODEL_OPTIONS: ModelOption[] = [
  { id: "gpt-4o", label: "GPT-4o", provider: "openai", badge: "OpenAI" },
  { id: "gpt-4o-mini", label: "GPT-4o mini", provider: "openai", badge: "OpenAI" },
  { id: "gemini-3.5-flash", label: "Gemini 3.5 Flash", provider: "gemini", badge: "Google" },
  { id: "gemini-3.5-pro", label: "Gemini 3.5 Pro", provider: "gemini", badge: "Google" },
  { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B", provider: "groq", badge: "Groq" },
  { id: "anthropic/claude-3.5-sonnet", label: "Claude 3.5 Sonnet", provider: "openrouter", badge: "OpenRouter" },
];

export const TASK_OPTIONS = [
  "Marketing Copy",
  "Blog Post Outline",
  "Social Media Post",
  "Email Follow-up",
  "Market Research Summary",
  "Code Review & Refactor",
  "Customer Support Reply",
  "Product Specification",
];

export const TONE_OPTIONS = [
  "Professional",
  "Persuasive",
  "Friendly & Conversational",
  "Executive & Concise",
  "Technical & Precise",
  "Creative & Bold",
];

export const FORMAT_OPTIONS = [
  "Bullet Points",
  "Structured Markdown",
  "Step-by-Step Guide",
  "Short Paragraph",
  "JSON Schema",
  "Comparison Table",
];

export const CATEGORY_OPTIONS = [
  "Marketing",
  "Content",
  "Social Media",
  "Email",
  "Research",
  "Engineering",
];

export interface PromptRecord {
  id: string;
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
  createdAt: string;
  updatedAt: string;
}

export interface ScoreBreakdown {
  clarity: number;
  context: number;
  constraints: number;
  format: number;
}

export interface ComparisonResult {
  promptA: string;
  promptB: string;
  outputA: string;
  outputB: string;
  scoreA: number;
  scoreB: number;
  breakdownA: ScoreBreakdown;
  breakdownB: ScoreBreakdown;
  summary: string;
  providerUsed: string;
  isSimulated: boolean;
}

export interface ProviderStatus {
  openai: boolean;
  gemini: boolean;
  groq: boolean;
  openrouter: boolean;
}

export interface ClientApiKeys {
  openai?: string;
  gemini?: string;
  groq?: string;
  openrouter?: string;
}
