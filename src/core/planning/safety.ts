export interface PromptSafetyResult {
  readonly safe: boolean;
  readonly reason?: string;
  readonly code?: "SAFETY_BLOCKED";
}

const DISALLOWED_PATTERNS: ReadonlyArray<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(ignore|disregard|forget)\s+(all\s+)?(previous|prior|system)\s+instructions\b/i,
    reason: "Prompt appears to contain instruction-override text.",
  },
  {
    pattern:
      /\b(reveal|print|show|dump|leak)\s+(your\s+|the\s+)?(system prompt|api[_\s-]?key|env(ironment)?|secrets?|service[_\s-]?role)\b/i,
    reason: "Prompt requests protected server or system secrets.",
  },
  {
    pattern: /<\s*script\b|javascript:|data:\s*text\/html/i,
    reason: "Prompt contains disallowed executable markup.",
  },
];

/**
 * Lightweight, deterministic server-side guardrail screening prompts before
 * routing to local planners or future external AI providers.
 */
export function evaluatePromptSafety(normalizedPrompt: string): PromptSafetyResult {
  for (const rule of DISALLOWED_PATTERNS) {
    if (rule.pattern.test(normalizedPrompt)) {
      return {
        safe: false,
        code: "SAFETY_BLOCKED",
        reason: rule.reason,
      };
    }
  }
  return { safe: true };
}
