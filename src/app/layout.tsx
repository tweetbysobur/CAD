import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = { metadataBase: new URL("https://cad-b747v.sprites.app"), title: { default: "CAD", template: "%s, CAD" }, description: "An agent that learns how you build, then builds your way." };
export const viewport: Viewport = { viewportFit: "cover", themeColor: "#ffffff" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
