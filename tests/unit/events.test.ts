import { describe, expect, it } from "vitest";
import { createEventParser, encodeEvent, type ChatEvent } from "@/lib/events";

describe("SSE event protocol", () => {
  const events: ChatEvent[] = [
    { type: "block_start" },
    { type: "text", text: "Open 8:00–18:30.\n\nSee \"Appointments\"." },
    { type: "citation", citation: { documentIndex: 0, documentTitle: "Appointments", citedText: "The centre is open…" } },
    { type: "done", stopReason: "end_turn" },
  ];
  const wire = events.map(encodeEvent).join("");

  it("round-trips events sent in one chunk", () => {
    const received: ChatEvent[] = [];
    createEventParser((e) => received.push(e))(wire);
    expect(received).toEqual(events);
  });

  it("handles events split across arbitrary chunk boundaries", () => {
    for (const size of [1, 2, 3, 7, 13]) {
      const received: ChatEvent[] = [];
      const parse = createEventParser((e) => received.push(e));
      for (let i = 0; i < wire.length; i += size) parse(wire.slice(i, i + size));
      expect(received).toEqual(events);
    }
  });

  it("waits for the end of an event before emitting it", () => {
    const received: ChatEvent[] = [];
    const parse = createEventParser((e) => received.push(e));
    parse('data: {"type":"text","text":"hel');
    expect(received).toEqual([]);
    parse('lo"}\n\n');
    expect(received).toEqual([{ type: "text", text: "hello" }]);
  });
});
