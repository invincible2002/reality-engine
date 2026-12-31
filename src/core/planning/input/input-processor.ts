import { hashSeed } from "@/core/procedural";
import { AtmosphereMoodSchema, WORLD_LIMITS, WorldIdSchema } from "@/core/schema";
import { GenerationInputSchema, type GenerationInput } from "../schema/input";
import { PipelineError } from "../types";

const STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "in",
  "is",
  "it",
  "its",
  "me",
  "my",
  "of",
  "on",
  "or",
  "our",
  "tell",
  "that",
  "the",
  "their",
  "this",
  "to",
  "us",
  "with",
]);

function stripControlChars(input: string): string {
  let result = "";
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code === 0x09 || code === 0x0a || code === 0x0d) {
      result += " ";
    } else if (code >= 0x20 && code !== 0x7f) {
      result += input[i] ?? "";
    }
  }
  return result;
}

export function normalizePromptText(raw: string): string {
  return stripControlChars(raw).replace(/\s+/g, " ").trim();
}

export function extractNormalizedTokens(normalizedPrompt: string): string[] {
  const rawTokens = normalizedPrompt
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const token of rawTokens) {
    if (!seen.has(token)) {
      seen.add(token);
      unique.push(token);
      if (unique.length >= 120) {
        break;
      }
    }
  }
  return unique;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Normalizes and validates raw natural-language generation requests while preserving
 * the original prompt text and rejecting empty, overlong, or malformed inputs.
 */
export function processGenerationInput(raw: unknown): GenerationInput {
  if (!isRecord(raw)) {
    throw new PipelineError({
      code: "INVALID_INPUT",
      stage: "normalizing",
      message: "Generation request must be a JSON object with a prompt field.",
    });
  }

  const originalRaw = raw.prompt;
  if (typeof originalRaw !== "string") {
    throw new PipelineError({
      code: "INVALID_INPUT",
      stage: "normalizing",
      message: "Field 'prompt' is required and must be a string.",
    });
  }

  const normalizedPrompt = normalizePromptText(originalRaw);

  if (normalizedPrompt.length === 0) {
    throw new PipelineError({
      code: "EMPTY_PROMPT",
      stage: "normalizing",
      message: "Please provide a topic or question to explore.",
    });
  }

  if (normalizedPrompt.length > WORLD_LIMITS.MAX_PROMPT_LENGTH) {
    throw new PipelineError({
      code: "PROMPT_TOO_LONG",
      stage: "normalizing",
      message: `Prompt exceeds the maximum allowed length of ${WORLD_LIMITS.MAX_PROMPT_LENGTH} characters.`,
    });
  }

  if (normalizedPrompt.length < 3) {
    throw new PipelineError({
      code: "PROMPT_TOO_SHORT",
      stage: "normalizing",
      message: "Prompt must contain at least 3 characters.",
    });
  }

  if (!/[a-zA-Z0-9]/.test(normalizedPrompt)) {
    throw new PipelineError({
      code: "INVALID_INPUT",
      stage: "normalizing",
      message: "Prompt must include letters or numbers describing a subject.",
    });
  }

  let seed: number;
  if (raw.seed === undefined) {
    seed = hashSeed(normalizedPrompt.toLowerCase());
  } else if (
    typeof raw.seed === "number" &&
    Number.isInteger(raw.seed) &&
    raw.seed >= 0 &&
    raw.seed <= Number.MAX_SAFE_INTEGER
  ) {
    seed = raw.seed;
  } else {
    throw new PipelineError({
      code: "INVALID_INPUT",
      stage: "normalizing",
      message: "Field 'seed' must be a non-negative safe integer.",
    });
  }

  let parentWorldId: string | undefined;
  if (raw.parentWorldId !== undefined) {
    const parsedParent = WorldIdSchema.safeParse(raw.parentWorldId);
    if (!parsedParent.success) {
      throw new PipelineError({
        code: "INVALID_INPUT",
        stage: "normalizing",
        message: "Field 'parentWorldId' is not a valid world identifier.",
      });
    }
    parentWorldId = parsedParent.data;
  }

  let maxEntities: number | undefined;
  if (raw.maxEntities !== undefined) {
    if (
      typeof raw.maxEntities !== "number" ||
      !Number.isInteger(raw.maxEntities) ||
      raw.maxEntities < 1 ||
      raw.maxEntities > WORLD_LIMITS.MAX_ENTITIES_PER_WORLD
    ) {
      throw new PipelineError({
        code: "INVALID_INPUT",
        stage: "normalizing",
        message: `Field 'maxEntities' must be an integer between 1 and ${WORLD_LIMITS.MAX_ENTITIES_PER_WORLD}.`,
      });
    }
    maxEntities = raw.maxEntities;
  }

  let preferredMood: GenerationInput["preferredMood"];
  if (raw.preferredMood !== undefined) {
    const parsedMood = AtmosphereMoodSchema.safeParse(raw.preferredMood);
    if (!parsedMood.success) {
      throw new PipelineError({
        code: "INVALID_INPUT",
        stage: "normalizing",
        message: "Field 'preferredMood' is not a supported atmosphere mood.",
      });
    }
    preferredMood = parsedMood.data;
  }

  const boundedOriginal = originalRaw.slice(0, WORLD_LIMITS.MAX_PROMPT_LENGTH * 2);
  const words = normalizedPrompt.split(" ").filter((word) => word.length > 0);
  const tokens = extractNormalizedTokens(normalizedPrompt);

  const candidate: GenerationInput = {
    originalPrompt: boundedOriginal,
    normalizedPrompt,
    wordCount: words.length,
    tokens,
    seed,
    ...(parentWorldId !== undefined ? { parentWorldId } : {}),
    ...(maxEntities !== undefined ? { maxEntities } : {}),
    ...(preferredMood !== undefined ? { preferredMood } : {}),
  };

  const parsed = GenerationInputSchema.safeParse(candidate);
  if (!parsed.success) {
    throw new PipelineError({
      code: "INVALID_INPUT",
      stage: "normalizing",
      message: parsed.error.issues[0]?.message ?? "Normalized generation input failed validation.",
    });
  }

  return parsed.data;
}
