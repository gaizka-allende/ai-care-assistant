"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/lib/i18n";

export function Header() {
  const { lang, setLang, t } = useLanguage();
  const pathname = usePathname();

  const links = [
    { href: "/", label: t.navChat },
    { href: "/review", label: t.navReview },
  ];

  return (
    <header className="border-b border-border bg-surface">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:rounded focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-contrast"
      >
        {t.skipToChat}
      </a>
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <p className="text-lg font-semibold">{t.appName}</p>
        <nav aria-label={t.appName} className="flex items-center gap-4">
          <ul className="flex gap-4">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={pathname === link.href ? "page" : undefined}
                  className="underline-offset-4 hover:underline aria-[current=page]:font-semibold aria-[current=page]:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <label className="flex items-center gap-2 text-sm">
            <span>{t.language}</span>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value === "ar" ? "ar" : "en")}
              className="rounded border border-border bg-surface px-2 py-1"
            >
              <option value="en" lang="en">English</option>
              <option value="ar" lang="ar">العربية</option>
            </select>
          </label>
        </nav>
      </div>
    </header>
  );
}
