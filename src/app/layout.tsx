import type { Metadata } from "next";
import { LanguageProvider } from "@/lib/i18n";
import { Header } from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "Northbridge Health Assistant",
  description:
    "Demo: an AI assistant for a fictional clinic, with streamed answers, source citations, grounding indicators and a human review queue.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" dir="ltr">
      <body className="antialiased">
        <LanguageProvider>
          <Header />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
