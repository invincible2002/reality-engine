import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteOrigin = (() => {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && (configured.startsWith("https://") || configured.startsWith("http://"))) {
    return configured.replace(/\/+$/, "");
  }
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  return "http://localhost:3000";
})();

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: {
    default: "REALITY ENGINE — Explore Anything. Understand Everything.",
    template: "%s | REALITY ENGINE",
  },
  description:
    "An interactive 3D exploration platform prototype transforming questions into interconnected, scientifically inspired 3D worlds.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  themeColor: "#050814",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased selection:bg-sky-400/30 selection:text-sky-100">{children}</body>
    </html>
  );
}
