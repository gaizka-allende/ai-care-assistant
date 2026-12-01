"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Lang } from "./llm";

/**
 * UI strings. The Arabic was drafted for this demo and should be checked by a
 * native speaker before any real use.
 */
const STRINGS = {
  en: {
    appName: "Northbridge Health Assistant",
    demoNotice:
      "Demo with a fictional clinic. Answers come only from the clinic's handbook. This assistant does not give medical advice.",
    skipToChat: "Skip to chat",
    language: "Language",
    navChat: "Assistant",
    navReview: "Review queue",
    inputLabel: "Ask a question about the clinic",
    placeholder: "For example: When is the centre open on Saturday?",
    send: "Send",
    stop: "Stop",
    you: "You",
    assistant: "Assistant",
    thinking: "Answering…",
    answerReady: "Answer ready.",
    sources: "Sources",
    noSources: "This answer is not backed by a clinic document.",
    confidence: { high: "Well grounded", medium: "Partly grounded", low: "Not grounded" },
    confidenceHelp: "Share of the answer backed by cited handbook passages",
    flag: "Flag for human review",
    flagged: "Sent for review",
    refusal: "The assistant declined to answer this request.",
    truncated: "The answer was cut short.",
    emptyState: "Ask about opening hours, prescriptions, test results or accessibility.",
    reviewTitle: "Review queue",
    reviewIntro:
      "Answers flagged by users or by low grounding. A reviewer checks each one against its sources.",
    reviewEmpty: "Nothing to review.",
    question: "Question",
    answer: "Answer",
    reason: "Reason",
    status: { pending: "Pending", approved: "Approved", rejected: "Rejected" },
    approve: "Approve",
    reject: "Reject",
    reasonUser: "Flagged by user",
    reasonLow: "Low grounding",
  },
  ar: {
    appName: "مساعد مركز نورثبريدج الصحي",
    demoNotice:
      "عرض تجريبي لعيادة خيالية. الإجابات مأخوذة فقط من دليل العيادة. لا يقدم هذا المساعد نصائح طبية.",
    skipToChat: "انتقل إلى المحادثة",
    language: "اللغة",
    navChat: "المساعد",
    navReview: "قائمة المراجعة",
    inputLabel: "اطرح سؤالاً عن العيادة",
    placeholder: "مثال: متى يفتح المركز يوم السبت؟",
    send: "إرسال",
    stop: "إيقاف",
    you: "أنت",
    assistant: "المساعد",
    thinking: "جارٍ الإجابة…",
    answerReady: "الإجابة جاهزة.",
    sources: "المصادر",
    noSources: "هذه الإجابة غير مدعومة بوثيقة من العيادة.",
    confidence: { high: "موثقة جيداً", medium: "موثقة جزئياً", low: "غير موثقة" },
    confidenceHelp: "نسبة الإجابة المدعومة بمقاطع مقتبسة من الدليل",
    flag: "إرسال للمراجعة البشرية",
    flagged: "أُرسلت للمراجعة",
    refusal: "رفض المساعد الإجابة على هذا الطلب.",
    truncated: "تم اقتطاع الإجابة.",
    emptyState: "اسأل عن أوقات العمل أو الوصفات الطبية أو نتائج الفحوصات أو إمكانية الوصول.",
    reviewTitle: "قائمة المراجعة",
    reviewIntro:
      "إجابات أبلغ عنها المستخدمون أو ذات توثيق منخفض. يراجع المختص كل إجابة مقابل مصادرها.",
    reviewEmpty: "لا يوجد ما يحتاج إلى مراجعة.",
    question: "السؤال",
    answer: "الإجابة",
    reason: "السبب",
    status: { pending: "قيد الانتظار", approved: "مقبولة", rejected: "مرفوضة" },
    approve: "قبول",
    reject: "رفض",
    reasonUser: "أبلغ عنها المستخدم",
    reasonLow: "توثيق منخفض",
  },
} as const;

export type Strings = (typeof STRINGS)[Lang];

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Strings;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);
const STORAGE_KEY = "lang";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "ar") setLangState(saved);
    } catch {
      // Storage unavailable (private mode): keep the default.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not persisted; the choice still applies for this visit.
    }
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: STRINGS[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useLanguage must be used inside LanguageProvider");
  return value;
}
