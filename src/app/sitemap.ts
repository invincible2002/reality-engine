import type { MetadataRoute } from "next";
import { DEMO_WORLD_GRAPH } from "@/core/worlds";

function getSiteOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && (configured.startsWith("https://") || configured.startsWith("http://"))) {
    return configured.replace(/\/+$/, "");
  }
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  return "http://localhost:3000";
}

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getSiteOrigin();
  const lastModified = new Date("2026-12-31T00:00:00.000Z");

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${origin}/`, lastModified, changeFrequency: "weekly", priority: 1.0 },
    { url: `${origin}/explore`, lastModified, changeFrequency: "weekly", priority: 0.9 },
  ];

  const worldRoutes: MetadataRoute.Sitemap = DEMO_WORLD_GRAPH.worlds.map((world) => ({
    url: `${origin}/explore/${world.id}`,
    lastModified: new Date(world.updatedAt),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...worldRoutes];
}
