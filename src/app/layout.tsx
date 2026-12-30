import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "./globals.css";

export const metadata: Metadata = { title: { default: "CAD", template: "%s, CAD" }, description: "An agent that learns how you build, then builds your way." };
export const viewport: Viewport = { viewportFit: "cover", themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f6f8f6" }, { media: "(prefers-color-scheme: dark)", color: "#0d1512" }] };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const theme = (await cookies()).get("cad_theme")?.value;
  return (
    <html lang="en" data-theme={theme === "light" || theme === "dark" ? theme : undefined}>
      <body>{children}</body>
    </html>
  );
}
