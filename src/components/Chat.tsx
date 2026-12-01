"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLanguage } from "@/lib/i18n";
import { createEventParser, type Citation, type StopReason } from "@/lib/events";
import { assessConfidence, type AnswerSegment } from "@/lib/confidence";

interface UserMessage {
  role: "user";
  text: string;
}

interface AssistantMessage {
  role: "assistant";
  segments: AnswerSegment[];
  streaming: boolean;
  stopReason?: StopReason;
  error?: string;
  flagged?: boolean;
}

type Message = UserMessage | AssistantMessage;

const answerText = (m: AssistantMessage) => m.segments.map((s) => s.text).join("");

/** Unique sources across an answer, numbered in order of first use. */
function collectSources(segments: AnswerSegment[]) {
  const sources: Citation[] = [];
  const keyOf = (c: Citation) => `${c.documentIndex}:${c.citedText}`;
  const numbers = new Map<string, number>();
  for (const segment of segments) {
    for (const c of segment.citations) {
      if (!numbers.has(keyOf(c))) {
        sources.push(c);
        numbers.set(keyOf(c), sources.length);
      }
    }
  }
  return { sources, numberOf: (c: Citation) => numbers.get(keyOf(c)) ?? 0 };
}

export function Chat() {
  const { lang, t } = useLanguage();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const streaming = messages.some((m) => m.role === "assistant" && m.streaming);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Replace the last assistant message with an updated copy.
  const updateLast = (update: (m: AssistantMessage) => AssistantMessage) =>
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (!last || last.role !== "assistant") return prev;
      return [...prev.slice(0, -1), update(last)];
    });

  async function send(event: FormEvent) {
    event.preventDefault();
    const question = input.trim();
    if (!question || streaming) return;

    // Earlier turns, keeping user/assistant alternation: a question whose
    // answer failed or came back empty is dropped together with that answer.
    const history: { role: "user" | "assistant"; text: string }[] = [];
    for (const m of messages) {
      if (m.role === "user") {
        history.push({ role: "user", text: m.text });
      } else if (!m.error && answerText(m).trim() !== "") {
        history.push({ role: "assistant", text: answerText(m) });
      } else {
        history.pop();
      }
    }
    history.push({ role: "user", text: question });
    setInput("");
    setAnnouncement(t.thinking);
    setMessages((prev) => [
      ...prev,
      { role: "user", text: question },
      { role: "assistant", segments: [], streaming: true },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ history, lang }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);

      const parse = createEventParser((e) => {
        switch (e.type) {
          case "block_start":
            updateLast((m) => ({ ...m, segments: [...m.segments, { text: "", citations: [] }] }));
            break;
          case "text":
            updateLast((m) => {
              const segments = m.segments.length ? [...m.segments] : [{ text: "", citations: [] }];
              const last = segments[segments.length - 1];
              segments[segments.length - 1] = { ...last, text: last.text + e.text };
              return { ...m, segments };
            });
            break;
          case "citation":
            updateLast((m) => {
              const segments = [...m.segments];
              const last = segments[segments.length - 1];
              if (last) {
                segments[segments.length - 1] = { ...last, citations: [...last.citations, e.citation] };
              }
              return { ...m, segments };
            });
            break;
          case "done":
            updateLast((m) => ({ ...m, streaming: false, stopReason: e.stopReason }));
            break;
          case "error":
            updateLast((m) => ({ ...m, streaming: false, error: e.message }));
            break;
        }
      });

      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        parse(value);
      }
      updateLast((m) => (m.streaming ? { ...m, streaming: false } : m));
      setAnnouncement(t.answerReady);
    } catch (error) {
      const aborted = controller.signal.aborted;
      updateLast((m) => ({
        ...m,
        streaming: false,
        error: aborted ? undefined : String((error as Error).message ?? error),
      }));
      setAnnouncement(aborted ? "" : t.answerReady);
    } finally {
      abortRef.current = null;
      inputRef.current?.focus();
    }
  }

  async function flag(index: number) {
    const message = messages[index];
    const question = messages[index - 1];
    if (message?.role !== "assistant" || question?.role !== "user") return;
    const { sources } = collectSources(message.segments);
    const confidence = assessConfidence(message.segments).level;
    const response = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lang,
        question: question.text,
        answer: answerText(message),
        citations: sources,
        confidence,
        reason: confidence === "low" ? "low" : "user",
      }),
    });
    if (response.ok) {
      setMessages((prev) =>
        prev.map((m, i) => (i === index && m.role === "assistant" ? { ...m, flagged: true } : m)),
      );
      setAnnouncement(t.flagged);
    }
  }

  return (
    <main id="main" className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6">
      <p className="rounded border border-border bg-surface p-3 text-sm text-muted">{t.demoNotice}</p>

      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <ol aria-label={t.assistant} className="flex flex-col gap-4">
        {messages.length === 0 && <li className="text-muted">{t.emptyState}</li>}
        {messages.map((message, index) =>
          message.role === "user" ? (
            <li key={index} className="self-end rounded-lg bg-accent px-4 py-2 text-accent-contrast">
              <span className="sr-only">{t.you}: </span>
              {message.text}
            </li>
          ) : (
            <li
              key={index}
              aria-busy={message.streaming}
              className="rounded-lg border border-border bg-surface p-4"
              data-testid="answer"
            >
              <AssistantAnswer message={message} onFlag={() => flag(index)} />
            </li>
          ),
        )}
      </ol>

      <form onSubmit={send} className="flex flex-col gap-2">
        <label htmlFor="question" className="font-medium">
          {t.inputLabel}
        </label>
        <textarea
          id="question"
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) send(e);
          }}
          placeholder={t.placeholder}
          rows={2}
          maxLength={2000}
          className="rounded border border-border bg-surface p-2"
        />
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={streaming || input.trim() === ""}
            className="rounded bg-accent px-4 py-2 font-medium text-accent-contrast disabled:opacity-50"
          >
            {t.send}
          </button>
          {streaming && (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="rounded border border-border px-4 py-2"
            >
              {t.stop}
            </button>
          )}
        </div>
      </form>
    </main>
  );
}

function AssistantAnswer({ message, onFlag }: { message: AssistantMessage; onFlag: () => void }) {
  const { t } = useLanguage();
  const { sources, numberOf } = collectSources(message.segments);
  const confidence = assessConfidence(message.segments);
  const hasText = answerText(message).trim() !== "";
  const tone = { high: "text-good", medium: "text-warn", low: "text-bad" }[confidence.level];

  return (
    <div className="flex flex-col gap-3">
      <p className="sr-only">{t.assistant}:</p>
      <p className="leading-relaxed">
        {message.segments.map((segment, i) => (
          <span key={i}>
            {segment.text}
            {[...new Set(segment.citations.map(numberOf))].map((n) => (
              <sup key={n}>
                <a href={`#source-${n}`} className="text-accent underline" aria-label={`${t.sources} ${n}`}>
                  [{n}]
                </a>
              </sup>
            ))}
          </span>
        ))}
        {message.streaming && !hasText && <span className="text-muted">{t.thinking}</span>}
      </p>

      {message.error && (
        <p role="alert" className="text-bad">
          {message.error}
        </p>
      )}
      {message.stopReason === "refusal" && <p className="text-warn">{t.refusal}</p>}
      {message.stopReason === "max_tokens" && <p className="text-warn">{t.truncated}</p>}

      {!message.streaming && hasText && (
        <>
          <p className={`text-sm font-medium ${tone}`} data-testid="confidence">
            {t.confidence[confidence.level]}{" "}
            <span className="font-normal text-muted">
              ({Math.round(confidence.coverage * 100)}% · {t.confidenceHelp})
            </span>
          </p>

          {sources.length > 0 ? (
            <details open>
              <summary className="cursor-pointer font-medium">
                {t.sources} ({sources.length})
              </summary>
              <ol className="mt-2 flex flex-col gap-2">
                {sources.map((source, i) => (
                  <li key={i} id={`source-${i + 1}`} className="border-s-4 border-accent ps-3 text-sm">
                    <p className="font-medium">
                      [{i + 1}] {source.documentTitle}
                    </p>
                    <blockquote lang="en" dir="ltr" className="text-muted">
                      “{source.citedText.trim()}”
                    </blockquote>
                  </li>
                ))}
              </ol>
            </details>
          ) : (
            <p className="text-sm text-muted">{t.noSources}</p>
          )}

          <div>
            <button
              type="button"
              onClick={onFlag}
              disabled={message.flagged}
              className="rounded border border-border px-3 py-1 text-sm disabled:opacity-60"
            >
              {message.flagged ? t.flagged : t.flag}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
