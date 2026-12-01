import type { Citation } from "./events";

/** One text block of an answer, with the citations that support it. */
export interface AnswerSegment {
  text: string;
  citations: Citation[];
}

export type ConfidenceLevel = "high" | "medium" | "low";

export interface Confidence {
  level: ConfidenceLevel;
  /** Share of the answer's characters that sit in a cited segment, 0 to 1. */
  coverage: number;
}

/**
 * How much of the answer is backed by the clinic's documents.
 *
 * This is a grounding signal, not a probability that the answer is right:
 * it measures how much of the text the model tied to a source passage.
 * It is deterministic and costs no extra model call.
 */
export function assessConfidence(segments: AnswerSegment[]): Confidence {
  let total = 0;
  let cited = 0;
  for (const segment of segments) {
    const length = segment.text.replace(/\s+/g, "").length;
    total += length;
    if (segment.citations.length > 0) cited += length;
  }
  const coverage = total === 0 ? 0 : cited / total;
  const level: ConfidenceLevel =
    coverage >= 0.7 ? "high" : coverage >= 0.3 ? "medium" : "low";
  return { level, coverage };
}
