import type { Citation } from "./events";
import type { ConfidenceLevel } from "./confidence";

export type ReviewStatus = "pending" | "approved" | "rejected";

export interface Review {
  id: string;
  createdAt: string;
  lang: "en" | "ar";
  question: string;
  answer: string;
  citations: Citation[];
  confidence: ConfidenceLevel;
  reason: string;
  status: ReviewStatus;
}

/**
 * In-memory review queue. Enough for a single-process demo; a real service
 * would persist this and record who reviewed what.
 */
const store = new Map<string, Review>();

export function listReviews(): Review[] {
  return [...store.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addReview(input: Omit<Review, "id" | "createdAt" | "status">): Review {
  const review: Review = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    status: "pending",
  };
  store.set(review.id, review);
  return review;
}

export function setReviewStatus(id: string, status: ReviewStatus): Review | null {
  const review = store.get(id);
  if (!review) return null;
  review.status = status;
  return review;
}
