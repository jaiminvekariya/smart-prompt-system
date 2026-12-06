# Smarter Prompt System

**Design better prompts. Get better results. Every time.**

Smarter Prompt System is a full-stack **AI Prompt Engineering Workbench & Library** built with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, and **SQLite (`node:sqlite`)**. It helps you turn vague instructions into structured, variable-driven, A/B-tested prompt templates across leading cloud AI providers (**Google Gemini 3.5**, **OpenAI GPT-4o**, **Groq**, and **OpenRouter**).

---

## Why This Project?

Most people get average AI results because their prompts are unclear, inconsistent, or missing context and formatting constraints. **Smarter Prompt System** solves this by providing a structured workflow to **build**, **parameterize**, **benchmark**, and **organize** reusable prompts in one workspace.

---

## Key Features

### 1. Guided Prompt Builder
* **5-Step Structured Workflow**:
  1. **Choose Task** (Marketing Copy, Blog Post Outline, Social Media Post, Email Follow-up, Market Research Summary, Code Review & Refactor, etc.)
  2. **Add Details** (context, target audience, constraints)
  3. **Set Tone** (Professional, Persuasive, Executive & Concise, Technical & Precise, etc.)
  4. **Add Variables** (interactive `{variable_name}` chips like `{product_name}`, `{target_audience}`, `{key_benefits}`, `{cta}`)
  5. **Output Format** (Bullet Points, Structured Markdown, Step-by-Step Guide, JSON Schema, Comparison Table, etc.)
* **Multi-Model Selector**: Switch between `GPT-4o`, `GPT-4o mini`, `Gemini 3.5 Flash`, `Gemini 3.5 Pro`, `Llama 3.3 70B` (Groq), and `Claude 3.5 Sonnet` (OpenRouter).
* **One-Click Generation & Copy**: Generate a production-ready prompt template and copy or save it directly to your library.

### 2. Variables & Dynamic Interpolation
* Automatically detects `{variable}` placeholders inside any prompt template.
* Lets you supply sample test values once and injects them consistently into both variants during A/B testing.

### 3. Test & Compare Results (A/B Benchmarking)
* Compares your baseline **Prompt A** side-by-side against an AI-engineered **Prompt B (Optimized)**.
* Executes both prompts with your sample variable values and scores each (`0–100`) across four prompt-engineering dimensions:
  * **Clarity** (0–25)
  * **Context** (0–25)
  * **Constraints** (0–25)
  * **Format** (0–25)
* Apply **Prompt B** to your builder and save the winning score with one click.

### 4. Searchable Prompt Library (SQLite)
* Organized sidebar with **All Prompts**, **Favorites**, and category folders (`Marketing`, `Content`, `Social Media`, `Email`, `Research`, `Engineering`).
* Real-time search across titles, templates, categories, and variables.
* Star/favorite toggles, score badges, load-into-builder, and delete persistence stored locally in `data/prompts.db` (pre-seeded with 5 ready-to-use templates).

### 5. Cloud API Support + Built-in Demo Engine
* Configure API keys safely in `.env.local` (server-side) or via the in-app **API Keys** modal.
* Includes a **Demo Engine Mode** fallback so all building, variable substitution, and A/B scoring workflows work immediately even before adding an API key.

---

## Tech Stack

* **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
* **Backend**: Next.js Route Handlers (`/api/prompts`, `/api/generate`, `/api/compare`, `/api/status`)
* **Database**: Local SQLite via Node.js built-in `node:sqlite` (`DatabaseSync`)
* **AI Integrations**: REST clients for Google Gemini, OpenAI, Groq, and OpenRouter

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── compare/route.ts       # A/B prompt optimizer, runner & scorer
│   │   ├── generate/route.ts      # 5-step prompt generator endpoint
│   │   ├── prompts/route.ts       # List & create saved prompts
│   │   ├── prompts/[id]/route.ts  # Get, update & delete a prompt
│   │   └── status/route.ts        # Reports configured server env providers
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── ApiKeysModal.tsx           # Manage provider API keys
│   ├── CompareResultsPanel.tsx    # Side-by-side A/B testing & rubric scores
│   ├── PromptBuilderPanel.tsx     # 5-step prompt builder UI
│   ├── PromptLibraryPanel.tsx     # Categorized searchable prompt library
│   └── SmarterPromptWorkspace.tsx # Main application shell
├── lib/
│   ├── db.ts                      # SQLite schema, seeding & CRUD helpers
│   ├── llm.ts                     # Unified multi-provider LLM API client
│   └── prompt-engine.ts           # Variable extraction, interpolation & scoring
└── types/
    ├── node-sqlite.d.ts
    └── prompt.ts                  # Shared TypeScript interfaces & model options
```

---

## Getting Started

### Prerequisites
* **Node.js 22.5+ / 24+** (uses built-in `node:sqlite`)

### 1. Install dependencies
```bash
npm install
```

### 2. Configure API keys *(optional)*
Copy `.env.example` to `.env.local` and add one or more provider keys:
```env
GEMINI_API_KEY=your_gemini_api_key
OPENAI_API_KEY=your_openai_api_key
GROQ_API_KEY=your_groq_api_key
OPENROUTER_API_KEY=your_openrouter_api_key
```
> You can also enter keys anytime inside the app via the **API Keys** button. Without keys, the app runs in **Demo Engine Mode**.

### 3. Run the development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Production build
```bash
npm run lint
npm run build
npm run start
```
