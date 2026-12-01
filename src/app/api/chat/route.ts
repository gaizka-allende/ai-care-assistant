import Anthropic from "@anthropic-ai/sdk";
import { encodeEvent, type ChatEvent } from "@/lib/events";
import { streamFromClaude, streamMock, type ChatTurn, type Lang } from "@/lib/llm";

export const runtime = "nodejs";

const MAX_TURNS = 20;
const MAX_CHARS = 2000;

function parseBody(body: unknown): { history: ChatTurn[]; lang: Lang } | null {
  if (typeof body !== "object" || body === null) return null;
  const { history, lang } = body as { history?: unknown; lang?: unknown };
  if (lang !== "en" && lang !== "ar") return null;
  if (!Array.isArray(history) || history.length === 0 || history.length > MAX_TURNS) {
    return null;
  }
  const turns: ChatTurn[] = [];
  for (const [i, turn] of history.entries()) {
    const { role, text } = (turn ?? {}) as { role?: unknown; text?: unknown };
    const expected: ChatTurn["role"] = i % 2 === 0 ? "user" : "assistant";
    if (role !== expected || typeof text !== "string") return null;
    if (text.trim() === "" || text.length > MAX_CHARS) return null;
    turns.push({ role: expected, text });
  }
  if (turns[turns.length - 1].role !== "user") return null;
  return { history: turns, lang };
}

function errorMessage(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) {
    return "The assistant is not configured (no valid API key). Set ANTHROPIC_API_KEY, or run with MOCK_LLM=1.";
  }
  if (error instanceof Anthropic.RateLimitError) {
    return "The assistant is busy. Please try again in a moment.";
  }
  if (error instanceof Anthropic.APIError) {
    return `The assistant could not answer (error ${error.status}).`;
  }
  return "The assistant could not answer. Please try again.";
}

export async function POST(request: Request) {
  const input = parseBody(await request.json().catch(() => null));
  if (!input) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const source =
    process.env.MOCK_LLM === "1"
      ? streamMock(input.history, input.lang)
      : streamFromClaude(input.history, input.lang, request.signal);

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ChatEvent) => controller.enqueue(encoder.encode(encodeEvent(event)));
      try {
        for await (const event of source) send(event);
      } catch (error) {
        if (!request.signal.aborted) {
          console.error(error);
          send({ type: "error", message: errorMessage(error) });
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
