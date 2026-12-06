import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Smarter Prompt System",
  description:
    "Design, organize, test, and optimize AI prompts with variable placeholders and side-by-side A/B scoring.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 font-sans text-slate-900">
        {children}
      </body>
    </html>
  );
}
