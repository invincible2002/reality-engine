import { afterEach, describe, expect, it, vi } from "vitest";
import { getServerEnv, parsePublicEnv, parseServerEnv } from "@/lib/env";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("env validation", () => {
  it("applies safe local defaults when optional variables are unset or empty", () => {
    const serverEnv = parseServerEnv({
      NEXT_PUBLIC_APP_URL: "",
      WORLD_GENERATOR_PROVIDER: "",
      WORLD_REPOSITORY_PROVIDER: "",
    });

    expect(serverEnv.NODE_ENV).toBe("development");
    expect(serverEnv.WORLD_GENERATOR_PROVIDER).toBe("mock");
    expect(serverEnv.WORLD_REPOSITORY_PROVIDER).toBe("memory");
    expect(serverEnv.NEXT_PUBLIC_APP_URL).toBeUndefined();
  });

  it("accepts valid public URLs and rejects non-HTTP schemes", () => {
    expect(
      parsePublicEnv({ NEXT_PUBLIC_APP_URL: "https://reality.example.com" }).NEXT_PUBLIC_APP_URL,
    ).toBe("https://reality.example.com");

    expect(() => parsePublicEnv({ NEXT_PUBLIC_APP_URL: "ftp://example.com" })).toThrow(
      /NEXT_PUBLIC_APP_URL/,
    );
  });

  it("requires AI_API_KEY when non-mock generator provider is selected", () => {
    expect(() =>
      parseServerEnv({
        NODE_ENV: "production",
        WORLD_GENERATOR_PROVIDER: "openai",
      }),
    ).toThrow(/AI_API_KEY/);
  });

  it("requires Supabase URL and anon key when supabase repository is selected", () => {
    expect(() =>
      parseServerEnv({
        WORLD_REPOSITORY_PROVIDER: "supabase",
      }),
    ).toThrow(/NEXT_PUBLIC_SUPABASE_URL.*NEXT_PUBLIC_SUPABASE_ANON_KEY/);
  });

  it("never echoes secret values in validation error messages", () => {
    const secretSentinel = "sk-super-secret-value-999";
    let message = "";

    try {
      parseServerEnv({
        NEXT_PUBLIC_APP_URL: "not-a-url",
        AI_API_KEY: secretSentinel,
        SUPABASE_SERVICE_ROLE_KEY: secretSentinel,
      });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }

    expect(message).toContain("NEXT_PUBLIC_APP_URL");
    expect(message).not.toContain(secretSentinel);
  });

  it("blocks getServerEnv() inside browser-like globals", () => {
    vi.stubGlobal("window", {});
    expect(() => getServerEnv()).toThrow(/server/i);
  });
});
