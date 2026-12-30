import { z } from "zod";
import { GenerationProviderSchema } from "@/core/schema";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const HttpUrlSchema = z.preprocess(
  emptyToUndefined,
  z
    .url()
    .refine(
      (value) => value.startsWith("http://") || value.startsWith("https://"),
      "URL must use http:// or https://.",
    )
    .optional(),
);

const OptionalNonEmptyStringSchema = z.preprocess(
  emptyToUndefined,
  z.string().trim().min(1).optional(),
);

export const NodeEnvSchema = z.enum(["development", "test", "production"]).default("development");
export const RepositoryProviderSchema = z.enum(["memory", "supabase"]).default("memory");

export const PublicEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: HttpUrlSchema,
  NEXT_PUBLIC_SUPABASE_URL: HttpUrlSchema,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: OptionalNonEmptyStringSchema,
});

export const ServerEnvSchema = PublicEnvSchema.extend({
  NODE_ENV: NodeEnvSchema,
  WORLD_GENERATOR_PROVIDER: z.preprocess(
    emptyToUndefined,
    GenerationProviderSchema.default("mock"),
  ),
  WORLD_REPOSITORY_PROVIDER: z.preprocess(emptyToUndefined, RepositoryProviderSchema),
  AI_API_KEY: OptionalNonEmptyStringSchema,
  AI_MODEL: OptionalNonEmptyStringSchema,
  SUPABASE_SERVICE_ROLE_KEY: OptionalNonEmptyStringSchema,
}).superRefine((env, ctx) => {
  if (env.WORLD_GENERATOR_PROVIDER !== "mock" && !env.AI_API_KEY) {
    ctx.addIssue({
      code: "custom",
      message: `AI_API_KEY is required when WORLD_GENERATOR_PROVIDER="${env.WORLD_GENERATOR_PROVIDER}".`,
      path: ["AI_API_KEY"],
    });
  }

  if (env.WORLD_REPOSITORY_PROVIDER === "supabase") {
    if (!env.NEXT_PUBLIC_SUPABASE_URL) {
      ctx.addIssue({
        code: "custom",
        message: 'NEXT_PUBLIC_SUPABASE_URL is required when WORLD_REPOSITORY_PROVIDER="supabase".',
        path: ["NEXT_PUBLIC_SUPABASE_URL"],
      });
    }
    if (!env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      ctx.addIssue({
        code: "custom",
        message:
          'NEXT_PUBLIC_SUPABASE_ANON_KEY is required when WORLD_REPOSITORY_PROVIDER="supabase".',
        path: ["NEXT_PUBLIC_SUPABASE_ANON_KEY"],
      });
    }
  }
});

export type PublicEnv = z.infer<typeof PublicEnvSchema>;
export type ServerEnv = z.infer<typeof ServerEnvSchema>;

function formatEnvError(scope: string, error: z.ZodError): Error {
  const details = error.issues
    .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("; ");
  return new Error(`Invalid ${scope} environment configuration — ${details}`);
}

export function parsePublicEnv(source: Record<string, string | undefined>): PublicEnv {
  const result = PublicEnvSchema.safeParse({
    NEXT_PUBLIC_APP_URL: source.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SUPABASE_URL: source.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: source.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

  if (!result.success) {
    throw formatEnvError("public", result.error);
  }
  return result.data;
}

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = ServerEnvSchema.safeParse({
    NODE_ENV: source.NODE_ENV,
    NEXT_PUBLIC_APP_URL: source.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SUPABASE_URL: source.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: source.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    WORLD_GENERATOR_PROVIDER: source.WORLD_GENERATOR_PROVIDER,
    WORLD_REPOSITORY_PROVIDER: source.WORLD_REPOSITORY_PROVIDER,
    AI_API_KEY: source.AI_API_KEY,
    AI_MODEL: source.AI_MODEL,
    SUPABASE_SERVICE_ROLE_KEY: source.SUPABASE_SERVICE_ROLE_KEY,
  });

  if (!result.success) {
    throw formatEnvError("server", result.error);
  }
  return result.data;
}

export function getPublicEnv(): PublicEnv {
  return parsePublicEnv({
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
}

export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must only be called on the server.");
  }
  return parseServerEnv(process.env);
}
