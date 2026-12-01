import { addReview, listReviews, setReviewStatus, type ReviewStatus } from "@/lib/reviews";

export const runtime = "nodejs";

export function GET() {
  return Response.json(listReviews());
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const { lang, question, answer, citations, confidence, reason } = body ?? {};
  if (
    (lang !== "en" && lang !== "ar") ||
    typeof question !== "string" ||
    typeof answer !== "string" ||
    !Array.isArray(citations) ||
    !["high", "medium", "low"].includes(confidence) ||
    typeof reason !== "string"
  ) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const review = addReview({ lang, question, answer, citations, confidence, reason });
  return Response.json(review, { status: 201 });
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const { id, status } = (body ?? {}) as { id?: unknown; status?: unknown };
  const allowed: ReviewStatus[] = ["approved", "rejected", "pending"];
  if (typeof id !== "string" || !allowed.includes(status as ReviewStatus)) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const review = setReviewStatus(id, status as ReviewStatus);
  if (!review) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(review);
}
