import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/600.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/600.css";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";

export const metadata: Metadata = {
  title: "AegisSRE — Autonomous Cloud SRE & Self-Healing Kubernetes",
  description:
    "Multi-agent root cause analysis, Gemini 2.5 Flash reasoning, and safety-gated Kubernetes remediation with automatic LIFO rollback.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#09090B] text-zinc-100 selection:bg-orange-500/25 selection:text-orange-200">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
