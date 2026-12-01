# Northbridge Health Assistant

[![CI](https://github.com/gaizka-allende/ai-care-assistant/actions/workflows/ci.yml/badge.svg)](https://github.com/gaizka-allende/ai-care-assistant/actions/workflows/ci.yml)

An AI assistant for a **fictional** community health centre. It answers patients' administrative questions (opening hours, repeat prescriptions, test results, accessibility) **only from the clinic's own documents**, shows the exact passages each answer relies on, and sends doubtful answers to a human review queue.

It's a portfolio project about the parts of an AI feature that matter in a regulated setting such as healthcare or government: grounding, transparency, human oversight, accessibility, and tests that prove all of it.

> All clinic content is invented and administrative only. The assistant is instructed to refuse medical advice.

## What it does

| Feature | How |
|---|---|
| **Streamed answers** | The Anthropic Messages API streams to a Next.js route handler, which re-emits a small Server-Sent Events protocol of its own (`src/lib/events.ts`). The browser parses it incrementally and handles chunks split at any byte. |
| **Source citations** | The handbook is sent as `document` blocks with citations enabled. Citations stream as `citations_delta` events and render as numbered footnotes, with the quoted passage underneath. |
| **Grounding indicator** | `assessConfidence()` measures how much of the answer text is backed by a cited passage: well, partly or not grounded. It's deterministic and costs no extra model call. It's described honestly as *grounding*, not as a probability of being correct. |
| **Human review workflow** | Any answer can be flagged. Flagged answers appear in `/review` with their sources, where a reviewer approves or rejects them. |
| **English and Arabic** | A language switch sets `lang` and `dir` on the document. The layout uses logical CSS properties, so it mirrors correctly in right-to-left mode. Quoted English sources stay left-to-right inside Arabic answers. |
| **Accessibility (WCAG 2.1 AA)** | Skip link, labelled controls, visible focus, `aria-busy` while an answer streams, and one polite status announcement when it finishes, so screen readers aren't flooded with each streamed word. Respects reduced motion and supports dark mode. |
| **Safety** | Answers only from the documents and declines medical advice. Handles `refusal` and `max_tokens` stop reasons, with a server-side refusal fallback enabled. Input is validated on the server (turn order, lengths, limits). |
| **Cost** | The clinic documents form a stable prefix with a prompt-cache breakpoint, so follow-up questions reuse the cache. Effort is set to `low` for short, grounded answers. |

## Testing

- **Unit tests (Vitest):** the SSE parser, including events split at every chunk size, and the grounding calculation.
- **End-to-end tests (Playwright, production build):** a cited answer streams in; medical advice is declined and marked as not grounded; flag, review queue and approve; Arabic switches to right-to-left and the choice survives a reload; keyboard-only use.
- **Accessibility:** every end-to-end flow runs an **axe-core** scan against WCAG 2.0/2.1 A and AA rules, in both languages.
- **Deterministic:** end-to-end tests run with `MOCK_LLM=1`, a scripted stream that cites real handbook passages, so they need no API key and the UI exercises the same code paths as with the live model.
- **CI:** GitHub Actions runs lint, type checks, unit and end-to-end tests.

```bash
npm test            # unit
npm run test:e2e    # end-to-end and accessibility (builds the app first)
```

## Running it

```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY, or set MOCK_LLM=1
npm run dev
```

Open http://localhost:3000 and ask, for example, *"Can I order a repeat prescription by phone?"*

## Structure

```
src/
  content/handbook.ts      fictional clinic documents (the knowledge base)
  lib/llm.ts               Anthropic streaming call and the scripted mock
  lib/events.ts            app SSE protocol: encoder and incremental parser
  lib/confidence.ts        grounding indicator
  lib/reviews.ts           in-memory review queue
  lib/i18n.tsx             English and Arabic strings, lang/dir handling
  app/api/chat/route.ts    validated streaming endpoint
  app/api/reviews/route.ts review queue API
  components/Chat.tsx      chat UI, citations, flagging
  app/review/page.tsx      reviewer screen
tests/unit, tests/e2e
```

## Known limits and next steps

- The review queue is held in memory: one process, lost on restart. A real service would persist it and record who reviewed what.
- The Arabic interface text was drafted for the demo and needs checking by a native speaker.
- Possible next steps: a provider adapter (Azure OpenAI, or the Vercel AI SDK) behind the same event protocol; a Recharts dashboard of grounding levels and review outcomes; persistence and authentication for reviewers.

## How it was built

Built with an AI coding agent (Claude Code). I made the design decisions: what the assistant may answer, how grounding is measured and described, how streaming is announced to screen readers, and what the tests must prove.
