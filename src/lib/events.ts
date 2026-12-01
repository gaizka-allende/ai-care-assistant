/**
 * The app's own streaming protocol, sent from /api/chat to the browser as
 * Server-Sent Events. It is deliberately smaller than the Anthropic event
 * stream: the UI only needs text, citations and the end state.
 */
export interface Citation {
  documentIndex: number;
  documentTitle: string;
  citedText: string;
}

export type StopReason = "end_turn" | "max_tokens" | "refusal" | "other";

export type ChatEvent =
  | { type: "block_start" }
  | { type: "text"; text: string }
  | { type: "citation"; citation: Citation }
  | { type: "done"; stopReason: StopReason }
  | { type: "error"; message: string };

export function encodeEvent(event: ChatEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

/**
 * Incremental SSE parser. Network chunks can split an event anywhere, so
 * keep the unfinished tail between calls.
 */
export function createEventParser(onEvent: (event: ChatEvent) => void) {
  let buffer = "";
  return (chunk: string) => {
    buffer += chunk;
    let boundary = buffer.indexOf("\n\n");
    while (boundary !== -1) {
      const raw = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      const data = raw
        .split("\n")
        .filter((line) => line.startsWith("data: "))
        .map((line) => line.slice(6))
        .join("\n");
      if (data) onEvent(JSON.parse(data) as ChatEvent);
      boundary = buffer.indexOf("\n\n");
    }
  };
}
