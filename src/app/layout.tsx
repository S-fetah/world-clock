import type { Metadata } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

const display = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
  axes: ["opsz"],
});

const body = Hanken_Grotesk({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Horizon — the world, in its own light",
  description:
    "A world clock for 195 countries: live local time, real sunlight and landmark photography that changes with the sky.",
};

// Applies the stored theme before first paint so light-mode visitors never see a dark flash.
const THEME_SCRIPT = `try{if(localStorage.getItem("horizon_theme_v1")==="light")document.documentElement.classList.replace("dark","light")}catch{}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${display.variable} ${body.variable} dark h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full">
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
