import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import { Onest } from "next/font/google";
import type { ReactNode } from "react";
import "@/_app/styles/index.css";
import "@/shared/config";

const onest = Onest({ subsets: ["latin", "latin-ext"], variable: "--font-onest" });

export const metadata: Metadata = {
  title: "Rulekeeper",
  description: "Ask tabletop RPG rules questions and get answers with page references.",
};

export const viewport: Viewport = { themeColor: "#ffd93b" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={onest.variable}>
      <body>
        <ClerkProvider>{children}</ClerkProvider>
      </body>
    </html>
  );
}
