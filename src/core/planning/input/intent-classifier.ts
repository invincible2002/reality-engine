import {
  GenerationIntentSchema,
  type CandidateRelationshipHint,
  type ExplorationIntentKind,
  type GenerationIntent,
  type SupportedSubjectCategory,
} from "../schema/input";
import { PipelineError, type ClassifierOptions, type IntentClassifier } from "../types";

interface DomainSignalDescriptor {
  readonly category: SupportedSubjectCategory;
  readonly defaultSubject: string;
  readonly templateId: string;
  readonly phraseWeights: ReadonlyArray<readonly [string, number]>;
  readonly tokenWeights: ReadonlyArray<readonly [string, number]>;
  readonly relatedConcepts: readonly string[];
  readonly relationshipHints: readonly CandidateRelationshipHint[];
}

const DOMAIN_DESCRIPTORS: readonly DomainSignalDescriptor[] = [
  {
    category: "astronomy-space",
    defaultSubject: "Milky Way galaxy",
    templateId: "astronomy-milky-way",
    phraseWeights: [
      ["milky way", 6],
      ["solar system", 5],
      ["black hole", 5],
      ["spiral arm", 4],
      ["sagittarius a", 5],
      ["deep space", 3],
    ],
    tokenWeights: [
      ["galaxy", 4],
      ["galaxies", 4],
      ["star", 3],
      ["stars", 3],
      ["planet", 3],
      ["planets", 3],
      ["orbit", 3],
      ["orbits", 3],
      ["nebula", 4],
      ["cosmos", 4],
      ["cosmic", 3],
      ["universe", 3],
      ["astronomy", 4],
      ["exoplanet", 4],
      ["supernova", 4],
      ["constellation", 3],
      ["jupiter", 4],
      ["saturn", 4],
      ["mars", 4],
      ["venus", 4],
      ["mercury", 4],
      ["uranus", 4],
      ["neptune", 4],
      ["moon", 3],
      ["sun", 3],
      ["asteroid", 4],
      ["comet", 4],
      ["quasar", 4],
      ["pulsar", 4],
    ],
    relatedConcepts: ["galactic core", "spiral arms", "interstellar dust", "halo", "gravity"],
    relationshipHints: [
      {
        fromConcept: "spiral arms",
        toConcept: "galactic core",
        suggestedRelation: "orbits",
        basis: "Stellar populations revolve around the central galactic region.",
      },
      {
        fromConcept: "solar neighborhood",
        toConcept: "orion spur",
        suggestedRelation: "part-of",
        basis: "The Sun lies inside a minor spiral structure within the disk.",
      },
    ],
  },
  {
    category: "human-biology",
    defaultSubject: "human heart",
    templateId: "biology-human-heart",
    phraseWeights: [
      ["human heart", 7],
      ["nervous system", 7],
      ["central nervous", 6],
      ["spinal cord", 5],
      ["blood flow", 5],
      ["circulatory system", 6],
      ["human body", 4],
      ["human brain", 6],
    ],
    tokenWeights: [
      ["heart", 4],
      ["atrium", 5],
      ["ventricle", 5],
      ["aorta", 5],
      ["artery", 4],
      ["vein", 4],
      ["blood", 3],
      ["circulatory", 4],
      ["nervous", 4],
      ["neuron", 5],
      ["neurons", 5],
      ["brain", 4],
      ["cortex", 4],
      ["synapse", 4],
      ["spine", 4],
      ["nerve", 4],
      ["nerves", 4],
      ["organ", 3],
      ["anatomy", 4],
      ["lung", 4],
      ["cardiac", 5],
    ],
    relatedConcepts: ["chambers", "valves", "oxygen transport", "signal pathways"],
    relationshipHints: [
      {
        fromConcept: "chambers",
        toConcept: "heart",
        suggestedRelation: "part-of",
        basis: "Atria and ventricles compose the primary pumping cavities.",
      },
      {
        fromConcept: "nerves",
        toConcept: "spinal cord",
        suggestedRelation: "connected-to",
        basis: "Peripheral nerves exchange signals through central pathways.",
      },
    ],
  },
  {
    category: "physics-atomic",
    defaultSubject: "atom structure",
    templateId: "physics-atom",
    phraseWeights: [
      ["inside an atom", 7],
      ["atomic structure", 7],
      ["electron shell", 6],
      ["quantum orbital", 6],
      ["strong force", 5],
      ["subatomic particle", 5],
    ],
    tokenWeights: [
      ["atom", 5],
      ["atoms", 5],
      ["atomic", 5],
      ["proton", 5],
      ["protons", 5],
      ["neutron", 5],
      ["neutrons", 5],
      ["electron", 5],
      ["electrons", 5],
      ["nucleus", 4],
      ["quantum", 4],
      ["orbital", 4],
      ["orbitals", 4],
      ["subatomic", 5],
      ["quark", 5],
      ["isotope", 4],
      ["physics", 3],
    ],
    relatedConcepts: ["nucleus", "protons", "neutrons", "electron shells", "binding force"],
    relationshipHints: [
      {
        fromConcept: "electrons",
        toConcept: "nucleus",
        suggestedRelation: "orbits",
        basis: "Simplified atomic diagrams depict shells surrounding the nucleus.",
      },
      {
        fromConcept: "protons",
        toConcept: "nucleus",
        suggestedRelation: "part-of",
        basis: "Protons and neutrons form the dense central nucleus.",
      },
    ],
  },
  {
    category: "earth-science",
    defaultSubject: "earthquake mechanism",
    templateId: "earth-earthquake",
    phraseWeights: [
      ["tectonic plate", 6],
      ["tectonic plates", 6],
      ["fault line", 6],
      ["seismic wave", 6],
      ["seismic waves", 6],
      ["earth science", 5],
      ["earthquake happens", 7],
      ["earth's interior", 7],
      ["earths interior", 7],
      ["earth interior", 7],
      ["earth layers", 6],
      ["layers of the earth", 7],
    ],
    tokenWeights: [
      ["earthquake", 6],
      ["earthquakes", 6],
      ["seismic", 5],
      ["tectonic", 5],
      ["fault", 4],
      ["epicenter", 5],
      ["hypocenter", 5],
      ["volcano", 5],
      ["magma", 5],
      ["crust", 4],
      ["mantle", 4],
      ["geology", 4],
      ["geological", 4],
      ["earth", 3],
      ["interior", 3],
      ["tsunami", 5],
      ["quake", 5],
      ["lithosphere", 5],
      ["plate", 2],
    ],
    relatedConcepts: ["tectonic plates", "fault plane", "focus", "epicenter", "seismic waves"],
    relationshipHints: [
      {
        fromConcept: "fault rupture",
        toConcept: "seismic waves",
        suggestedRelation: "produces",
        basis: "Stored elastic energy releases as propagating ground waves.",
      },
      {
        fromConcept: "epicenter",
        toConcept: "hypocenter",
        suggestedRelation: "related-to",
        basis: "The epicenter lies directly on the surface above the rupture focus.",
      },
    ],
  },
  {
    category: "technology-computing",
    defaultSubject: "computer processor",
    templateId: "tech-cpu",
    phraseWeights: [
      ["computer processor", 7],
      ["central processing", 6],
      ["cpu architecture", 7],
      ["arithmetic logic", 6],
      ["memory controller", 5],
      ["clock cycle", 5],
      ["integrated circuit", 5],
    ],
    tokenWeights: [
      ["processor", 5],
      ["cpu", 6],
      ["microprocessor", 6],
      ["chip", 4],
      ["transistor", 5],
      ["transistors", 5],
      ["alu", 6],
      ["cache", 5],
      ["register", 4],
      ["registers", 4],
      ["silicon", 4],
      ["semiconductor", 5],
      ["computer", 4],
      ["computing", 4],
      ["circuit", 4],
      ["bus", 3],
      ["clock", 2],
      ["hardware", 4],
    ],
    relatedConcepts: ["control unit", "alu", "cache hierarchy", "registers", "system bus"],
    relationshipHints: [
      {
        fromConcept: "control unit",
        toConcept: "alu",
        suggestedRelation: "interacts-with",
        basis: "Decoded instructions direct arithmetic and logic operations.",
      },
      {
        fromConcept: "cache",
        toConcept: "processor",
        suggestedRelation: "part-of",
        basis: "On-die cache tiers store frequently accessed instructions and data.",
      },
    ],
  },
  {
    category: "ecology-living",
    defaultSubject: "photosynthesis",
    templateId: "ecology-photosynthesis",
    phraseWeights: [
      ["life cycle", 6],
      ["lifecycle of", 6],
      ["food web", 5],
      ["coral reef", 5],
      ["carbon dioxide", 4],
      ["light reaction", 5],
      ["butterfly lifecycle", 7],
      ["how photosynthesis", 7],
    ],
    tokenWeights: [
      ["photosynthesis", 7],
      ["chloroplast", 6],
      ["chlorophyll", 6],
      ["thylakoid", 6],
      ["butterfly", 6],
      ["caterpillar", 6],
      ["chrysalis", 6],
      ["metamorphosis", 6],
      ["lifecycle", 5],
      ["larva", 5],
      ["pupa", 5],
      ["ecology", 5],
      ["ecosystem", 5],
      ["plant", 4],
      ["plants", 4],
      ["glucose", 4],
      ["oxygen", 3],
      ["pollination", 5],
      ["organism", 4],
      ["organisms", 4],
    ],
    relatedConcepts: ["energy transfer", "inputs and outputs", "cellular structures", "growth"],
    relationshipHints: [
      {
        fromConcept: "chloroplast",
        toConcept: "glucose",
        suggestedRelation: "produces",
        basis: "Photosynthetic reactions convert light, water, and CO2 into sugars.",
      },
      {
        fromConcept: "larva",
        toConcept: "pupa",
        suggestedRelation: "connected-to",
        basis: "Sequential metamorphosis stages transition from feeding to restructuring.",
      },
    ],
  },
];

const OUT_OF_SCOPE_PHRASES = [
  "stock price",
  "share price",
  "weather today",
  "weather forecast",
  "breaking news",
  "latest news",
  "buy shoes",
  "order pizza",
  "write a poem",
  "tell a joke",
  "my password",
  "bank account",
  "sports score",
];

const AMBIGUOUS_ONLY_TOKENS = new Set([
  "stuff",
  "thing",
  "things",
  "something",
  "anything",
  "everything",
  "nothing",
  "it",
  "this",
  "that",
  "world",
  "scene",
  "explore",
  "show",
  "explain",
  "help",
  "make",
  "create",
  "demo",
  "test",
  "info",
  "learn",
  "understand",
  "cool",
  "random",
]);

function detectIntentKind(normalizedLower: string): ExplorationIntentKind {
  if (/(lifecycle|life cycle|metamorphosis|stages of|growth cycle)/.test(normalizedLower)) {
    return "lifecycle";
  }
  if (/(compare|difference between|\bversus\b|\bvs\b)/.test(normalizedLower)) {
    return "compare";
  }
  if (
    /(inside|structure of|anatomy|components|parts of|architecture|layers of)/.test(normalizedLower)
  ) {
    return "structure";
  }
  if (/(how does|how do|how an |how a |happens|works|mechanism|process)/.test(normalizedLower)) {
    return "process";
  }
  if (/(explain|why |what is|what are|describe|understand)/.test(normalizedLower)) {
    return "explain";
  }
  if (/(explore|show|tour|visit|navigate|visualize|inspect|map )/.test(normalizedLower)) {
    return "explore";
  }
  return "unknown";
}

function refineTemplateId(descriptor: DomainSignalDescriptor, lower: string): string {
  if (
    descriptor.category === "human-biology" &&
    /(nervous|neuron|brain|cortex|spine|spinal|synapse|nerve)/.test(lower)
  ) {
    return "biology-nervous-system";
  }
  if (
    descriptor.category === "ecology-living" &&
    /(butterfly|metamorphosis|lifecycle|life cycle|caterpillar|chrysalis|larva|pupa)/.test(lower)
  ) {
    return "ecology-butterfly-lifecycle";
  }
  return descriptor.templateId;
}

function extractSubjectPhrase(normalizedPrompt: string, fallback: string): string {
  const cleaned = normalizedPrompt
    .replace(
      /^(please\s+)?(explain|explore|show(\s+me)?|visualize|describe|tour|compare|tell me about|what is( inside)?|what are|how does|how do|how)\s+/i,
      "",
    )
    .replace(/\s+(works|work|happens|happen)\??$/i, "")
    .replace(/[?!.]+$/g, "")
    .replace(/^(the|an|a)\s+/i, "")
    .trim();

  if (cleaned.length >= 3 && cleaned.length <= 100) {
    return cleaned;
  }
  return fallback;
}

/**
 * Deterministic, offline IntentClassifier used as the Step 3C baseline before connecting
 * a real language model behind the same IntentClassifier interface.
 */
export class DeterministicIntentClassifier implements IntentClassifier {
  readonly provider = "deterministic-rules" as const;
  readonly deterministic = true;

  async classify(
    input: { normalizedPrompt: string; tokens: string[] },
    options?: ClassifierOptions,
  ): Promise<GenerationIntent> {
    if (options?.signal?.aborted) {
      throw new PipelineError({
        code: "ABORTED",
        stage: "classifying",
        message: "Classification was cancelled.",
        retryable: true,
      });
    }

    const lower = input.normalizedPrompt.toLowerCase();
    const tokenSet = new Set(input.tokens);
    const kind = detectIntentKind(lower);
    const metadata = {
      provider: this.provider,
      deterministic: true,
      disclaimer:
        "Classified locally with deterministic rules; no external AI reasoning or web lookup was performed.",
    };

    if (OUT_OF_SCOPE_PHRASES.some((phrase) => lower.includes(phrase))) {
      return GenerationIntentSchema.parse({
        kind,
        mainSubject: extractSubjectPhrase(input.normalizedPrompt, "unsupported request"),
        subjectCategory: "unsupported",
        confidence: 0.1,
        contextualConcepts: input.tokens.slice(0, 6),
        relationshipHints: [],
        needsClarification: true,
        clarificationReason:
          "This request appears outside the educational 3D exploration domains supported by the offline planner.",
        classifierMetadata: metadata,
      });
    }

    const nonGenericTokens = input.tokens.filter((token) => !AMBIGUOUS_ONLY_TOKENS.has(token));
    if (nonGenericTokens.length === 0) {
      return GenerationIntentSchema.parse({
        kind,
        mainSubject: "unspecified topic",
        subjectCategory: "ambiguous",
        confidence: 0.15,
        contextualConcepts: [],
        relationshipHints: [],
        needsClarification: true,
        clarificationReason:
          "The request is too vague to select a concrete subject. Name a specific system, structure, or phenomenon.",
        classifierMetadata: metadata,
      });
    }

    let bestDescriptor: DomainSignalDescriptor | undefined;
    let bestScore = 0;
    let secondScore = 0;

    for (const descriptor of DOMAIN_DESCRIPTORS) {
      let score = 0;
      for (const [phrase, weight] of descriptor.phraseWeights) {
        if (lower.includes(phrase)) {
          score += weight;
        }
      }
      for (const [token, weight] of descriptor.tokenWeights) {
        if (tokenSet.has(token)) {
          score += weight;
        }
      }

      if (score > bestScore) {
        secondScore = bestScore;
        bestScore = score;
        bestDescriptor = descriptor;
      } else if (score > secondScore) {
        secondScore = score;
      }
    }

    if (!bestDescriptor || bestScore < 3) {
      return GenerationIntentSchema.parse({
        kind,
        mainSubject: extractSubjectPhrase(input.normalizedPrompt, nonGenericTokens.join(" ")),
        subjectCategory: "unsupported",
        confidence: 0.2,
        contextualConcepts: nonGenericTokens.slice(0, 8),
        relationshipHints: [],
        needsClarification: true,
        clarificationReason:
          "No supported demonstration domain matched this request. Try astronomy, human biology, atomic structure, earth science, computing processors, or ecology.",
        classifierMetadata: metadata,
      });
    }

    if (secondScore > 0 && bestScore - secondScore <= 1 && bestScore < 6) {
      return GenerationIntentSchema.parse({
        kind,
        mainSubject: extractSubjectPhrase(input.normalizedPrompt, bestDescriptor.defaultSubject),
        subjectCategory: "ambiguous",
        confidence: 0.4,
        contextualConcepts: nonGenericTokens.slice(0, 8),
        relationshipHints: bestDescriptor.relationshipHints.slice(0, 4),
        needsClarification: true,
        clarificationReason:
          "Multiple scientific domains matched weakly. Please clarify the primary subject you want to inspect.",
        classifierMetadata: metadata,
      });
    }

    const templateId = refineTemplateId(bestDescriptor, lower);
    const subjectFromPrompt = extractSubjectPhrase(
      input.normalizedPrompt,
      bestDescriptor.defaultSubject,
    );
    const confidence = Math.min(0.96, Math.round((0.45 + bestScore * 0.06) * 100) / 100);
    const mergedConcepts = Array.from(
      new Set([...nonGenericTokens.slice(0, 6), ...bestDescriptor.relatedConcepts]),
    ).slice(0, 12);

    return GenerationIntentSchema.parse({
      kind,
      mainSubject: subjectFromPrompt,
      subjectCategory: bestDescriptor.category,
      confidence,
      matchedTemplateId: templateId,
      contextualConcepts: mergedConcepts,
      relationshipHints: bestDescriptor.relationshipHints,
      needsClarification: false,
      classifierMetadata: metadata,
    });
  }
}
