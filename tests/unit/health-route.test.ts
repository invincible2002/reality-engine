import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("GET /api/health", () => {
  it("returns 200 with non-sensitive runtime status", async () => {
    vi.stubEnv("WORLD_GENERATOR_PROVIDER", "mock");
    vi.stubEnv("WORLD_REPOSITORY_PROVIDER", "memory");
    vi.stubEnv("AI_API_KEY", "do-not-expose");

    const response = GET();
    const body = (await response.json()) as Record<string, unknown>;

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(body).toMatchObject({
      status: "ok",
      service: "reality-engine",
      version: "0.1.0",
      providers: {
        generator: "mock",
        repository: "memory",
      },
    });
    expect(JSON.stringify(body)).not.toContain("do-not-expose");
  });

  it("returns 500 when environment validation fails", async () => {
    vi.stubEnv("WORLD_GENERATOR_PROVIDER", "anthropic");
    vi.stubEnv("AI_API_KEY", "");

    const response = GET();
    const body = (await response.json()) as Record<string, unknown>;

    expect(response.status).toBe(500);
    expect(body.status).toBe("error");
    expect(String(body.error)).toContain("AI_API_KEY");
  });
});
