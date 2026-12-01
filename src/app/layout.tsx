import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["200", "300", "400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "HORIZON · World Clock",
  description:
    "Editorial cinema world clock pairing 4K landmark photography with live local solar phases across 195 countries.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} dark h-full antialiased`}>
      <body
        suppressHydrationWarning
        className="min-h-full bg-[var(--canvas)] text-[var(--ink)] selection:bg-white/20"
      >
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
