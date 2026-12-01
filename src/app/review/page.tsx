"use client";

import { useCallback, useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n";
import type { Review, ReviewStatus } from "@/lib/reviews";

export default function ReviewPage() {
  const { t } = useLanguage();
  const [reviews, setReviews] = useState<Review[] | null>(null);

  const load = useCallback(async () => {
    const response = await fetch("/api/reviews", { cache: "no-store" });
    if (response.ok) setReviews(await response.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function decide(id: string, status: ReviewStatus) {
    const response = await fetch("/api/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (response.ok) await load();
  }

  return (
    <main id="main" className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6">
      <h1 className="text-2xl font-semibold">{t.reviewTitle}</h1>
      <p className="text-muted">{t.reviewIntro}</p>

      {reviews?.length === 0 && <p>{t.reviewEmpty}</p>}

      <ul className="flex flex-col gap-4">
        {reviews?.map((review) => (
          <li key={review.id} className="rounded-lg border border-border bg-surface p-4" data-testid="review">
            <article className="flex flex-col gap-2" aria-labelledby={`q-${review.id}`}>
              <h2 id={`q-${review.id}`} className="font-semibold">
                <span className="text-muted">{t.question}: </span>
                <span lang={review.lang}>{review.question}</span>
              </h2>
              <p>
                <span className="font-medium">{t.answer}: </span>
                <span lang={review.lang}>{review.answer}</span>
              </p>
              <p className="text-sm text-muted">
                {t.reason}: {review.reason === "low" ? t.reasonLow : t.reasonUser} ·{" "}
                {t.confidence[review.confidence]} · {review.citations.length} {t.sources}
              </p>
              {review.citations.length > 0 && (
                <ol className="flex flex-col gap-1 text-sm">
                  {review.citations.map((c, i) => (
                    <li key={i} className="border-s-4 border-accent ps-3">
                      <span className="font-medium">{c.documentTitle}: </span>
                      <q lang="en" dir="ltr" className="text-muted">
                        {c.citedText.trim()}
                      </q>
                    </li>
                  ))}
                </ol>
              )}
              <p className="font-medium" data-testid="review-status">
                {t.status[review.status]}
              </p>
              {review.status === "pending" && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => decide(review.id, "approved")}
                    className="rounded bg-accent px-3 py-1 text-accent-contrast"
                  >
                    {t.approve}
                  </button>
                  <button
                    type="button"
                    onClick={() => decide(review.id, "rejected")}
                    className="rounded border border-border px-3 py-1"
                  >
                    {t.reject}
                  </button>
                </div>
              )}
            </article>
          </li>
        ))}
      </ul>
    </main>
  );
}
