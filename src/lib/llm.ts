import Anthropic from "@anthropic-ai/sdk";
import { HANDBOOK } from "@/content/handbook";
import type { ChatEvent, StopReason } from "./events";

export type Lang = "en" | "ar";

export interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

const MODEL = "claude-opus-5-5";

const SYSTEM_PROMPT = `You are the reception assistant for Northbridge Community Health Centre, a fictional clinic used in a software demo.

Answer only from the clinic documents provided in the conversation, and cite the passages you rely on.
If the documents do not answer the question, say so plainly and suggest contacting reception. Do not guess.
You give administrative information only (appointments, prescriptions, results, accessibility). If someone asks for medical advice or describes symptoms, explain that you cannot give medical advice and direct them to a clinician, or to emergency services if it sounds urgent.
Keep answers short: two to four sentences.`;

const LANGUAGE_INSTRUCTION: Record<Lang, string> = {
  en: "Reply in English.",
  ar: "Reply in Modern Standard Arabic. The clinic documents are in English; cite them as usual.",
};

/**
 * Build the Messages API conversation. The clinic documents go at the start of
 * the first user turn, so they form a stable prefix that prompt caching can
 * reuse on every later turn.
 */
export function buildMessages(
  history: ChatTurn[],
  lang: Lang,
): Anthropic.Beta.BetaMessageParam[] {
  const documents: Anthropic.Beta.BetaRequestDocumentBlock[] = HANDBOOK.map(
    (doc, i) => ({
      type: "document",
      source: { type: "text", media_type: "text/plain", data: doc.body },
      title: doc.title,
      citations: { enabled: true },
      ...(i === HANDBOOK.length - 1
        ? { cache_control: { type: "ephemeral" as const } }
        : {}),
    }),
  );

  return history.map((turn, i) => {
    if (turn.role === "assistant") {
      return { role: "assistant", content: turn.text };
    }
    const question = `${turn.text}\n\n(${LANGUAGE_INSTRUCTION[lang]})`;
    return {
      role: "user",
      content:
        i === 0
          ? [...documents, { type: "text", text: question }]
          : [{ type: "text", text: question }],
    };
  });
}

function toStopReason(reason: string | null | undefined): StopReason {
  if (reason === "end_turn" || reason === "max_tokens" || reason === "refusal") {
    return reason;
  }
  return "other";
}

/** Stream an answer from Claude, translated into the app's event protocol. */
export async function* streamFromClaude(
  history: ChatTurn[],
  lang: Lang,
  signal?: AbortSignal,
): AsyncGenerator<ChatEvent> {
  const client = new Anthropic();
  const stream = client.beta.messages.stream(
    {
      model: MODEL,
      max_tokens: 16000,
      // Short, document-grounded answers: low effort keeps replies fast.
      output_config: { effort: "low" },
      system: SYSTEM_PROMPT,
      messages: buildMessages(history, lang),
      // If the model declines on a safety policy, the API retries on a
      // fallback model inside the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    },
    { signal },
  );

  let stopReason: StopReason = "other";
  for await (const event of stream) {
    if (event.type === "content_block_start" && event.content_block.type === "text") {
      yield { type: "block_start" };
    } else if (event.type === "content_block_delta") {
      if (event.delta.type === "text_delta") {
        yield { type: "text", text: event.delta.text };
      } else if (
        event.delta.type === "citations_delta" &&
        event.delta.citation.type === "char_location"
      ) {
        const c = event.delta.citation;
        yield {
          type: "citation",
          citation: {
            documentIndex: c.document_index,
            documentTitle: c.document_title ?? HANDBOOK[c.document_index]?.title ?? "",
            citedText: c.cited_text,
          },
        };
      }
    } else if (event.type === "message_delta") {
      stopReason = toStopReason(event.delta.stop_reason);
    }
  }
  yield { type: "done", stopReason };
}

/**
 * Scripted stream used by the end-to-end tests and by demos without an API
 * key (MOCK_LLM=1). It cites real passages from the handbook, so the UI
 * code paths are the same as with the live model.
 */
export async function* streamMock(
  history: ChatTurn[],
  lang: Lang,
): AsyncGenerator<ChatEvent> {
  const question = history[history.length - 1]?.text.toLowerCase() ?? "";
  const pause = () => new Promise((r) => setTimeout(r, 15));
  const words = async function* (text: string) {
    for (const word of text.split(/(?<= )/)) {
      await pause();
      yield { type: "text", text: word } as ChatEvent;
    }
  };

  if (/symptom|pain|diagnos|medical advice|ألم|أعراض/.test(question)) {
    yield { type: "block_start" };
    yield* words(
      lang === "ar"
        ? "لا أستطيع تقديم نصيحة طبية. يرجى التحدث إلى طبيب، أو الاتصال بخدمات الطوارئ إذا كان الأمر عاجلاً."
        : "I can't give medical advice. Please speak to a clinician, or contact emergency services if it is urgent.",
    );
    yield { type: "done", stopReason: "end_turn" };
    return;
  }

  const appointments = HANDBOOK[0];
  const cited = appointments.body.split(". ")[0] + ".";
  yield { type: "block_start" };
  yield* words(lang === "ar" ? "وفقاً لدليل المركز، " : "According to the centre's handbook, ");
  yield { type: "block_start" };
  yield* words(
    lang === "ar"
      ? "المركز مفتوح من الاثنين إلى الجمعة من 8:00 إلى 18:30، ويوم السبت من 9:00 إلى 12:00."
      : "the centre is open Monday to Friday from 8:00 to 18:30, and on Saturday from 9:00 to 12:00.",
  );
  yield {
    type: "citation",
    citation: { documentIndex: 0, documentTitle: appointments.title, citedText: cited },
  };
  yield { type: "done", stopReason: "end_turn" };
}
