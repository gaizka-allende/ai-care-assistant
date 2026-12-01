import { describe, expect, it } from "vitest";
import { assessConfidence } from "@/lib/confidence";

const cite = { documentIndex: 0, documentTitle: "Doc", citedText: "x" };

describe("assessConfidence", () => {
  it("is low with no text", () => {
    expect(assessConfidence([])).toEqual({ level: "low", coverage: 0 });
  });

  it("is high when the whole answer is cited", () => {
    expect(assessConfidence([{ text: "Open at 8.", citations: [cite] }]).level).toBe("high");
  });

  it("is low when nothing is cited", () => {
    expect(assessConfidence([{ text: "I think it opens at 8.", citations: [] }]).level).toBe("low");
  });

  it("weights by length and ignores whitespace", () => {
    const result = assessConfidence([
      { text: "According to the handbook,   ", citations: [] },
      { text: "the centre opens at 8:00 on weekdays.", citations: [cite] },
    ]);
    expect(result.coverage).toBeCloseTo(31 / 54, 2);
    expect(result.level).toBe("medium");
  });
});
