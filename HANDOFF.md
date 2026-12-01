I'm working on **Northbridge Health Assistant** (`~/Dev/ai-care-assistant`), a portfolio project for senior frontend / AI-enabled frontend roles. It's an AI assistant for a **fictional** health clinic that answers admin questions (opening hours, prescriptions, test results, accessibility) only from the clinic's handbook, and refuses medical advice.

**Stack:** Next.js 15 (App Router), React 19, TypeScript, Tailwind 4, Anthropic TypeScript SDK (`claude-opus-5-5`, streaming, document citations, server-side refusal fallback), Vitest, Playwright + axe-core.

**Built so far (v1, all tests passing):**
- Streamed answers: `/api/chat` re-emits its own small SSE protocol (`src/lib/events.ts`)
- Source citations from `citations_delta`, shown as numbered footnotes with the quoted passage
- Grounding indicator: share of the answer backed by cited text (`src/lib/confidence.ts`)
- Human review queue: flag an answer, then approve or reject it at `/review` (stored in memory)
- English/Arabic with a right-to-left layout; WCAG 2.1 AA focus (skip link, `aria-busy` while streaming, one polite status announcement)
- `MOCK_LLM=1` gives scripted answers, so the end-to-end tests need no API key
- Commands: `npm test` (unit), `npm run test:e2e` (builds, then runs Playwright), `npm run lint`, `npm run typecheck`

**Not done yet:**
1. Never tested against the live model (there was no API key). Needs `ANTHROPIC_API_KEY` in `.env.local`.
2. Not on GitHub yet; it should go up as a public repo.
3. Possible next features: a Recharts dashboard (grounding levels, review outcomes); a provider adapter for Azure OpenAI or the Vercel AI SDK behind the same event protocol; persistence for the review queue.
4. The Arabic interface text needs checking by a native speaker.

**Target role it's aimed at:** an "AI-Enabled Front-End Engineer" in digital health. It asks for chat UIs with streaming, citations, confidence indicators and review workflows; data dashboards (D3, ECharts or Recharts); Azure OpenAI and the Vercel AI SDK; WCAG 2.1 AA; and Arabic/English right-to-left support.

**Ground rules:** keep all tests passing and add tests for new features. Keep it accessible. Don't present the project as a production or pilot system: it's a portfolio demo with fictional data. Commit with clear messages; ask before pushing or publishing anything.
