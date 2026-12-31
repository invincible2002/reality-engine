import type { SupportedSubjectCategory } from "@/core/planning";
import type { GenerationStage } from "@/core/planning";
import { COSMIC_WORLD_ID, MICRO_WORLD_ID, ORIGIN_WORLD_ID } from "@/core/worlds";

export type PreviewVisualKind =
  | "origin-world"
  | "cosmic-world"
  | "micro-world"
  | "astronomy"
  | "biology"
  | "physics"
  | "earth"
  | "technology"
  | "ecology";

export interface DiscoveryExamplePrompt {
  readonly id: string;
  readonly prompt: string;
  readonly category: SupportedSubjectCategory;
  readonly label: string;
  readonly accent: string;
}

export interface DiscoveryCategory {
  readonly id: string;
  readonly title: string;
  readonly category: SupportedSubjectCategory;
  readonly description: string;
  readonly starterPrompt: string;
  readonly visualMotifs: readonly string[];
  readonly accent: string;
  readonly surfaceTint: string;
  readonly previewKind: PreviewVisualKind;
}

export interface FeaturedDiscoveryItem {
  readonly id: string;
  readonly title: string;
  readonly categoryLabel: string;
  readonly description: string;
  readonly prompt: string;
  readonly accent: string;
  readonly illustrativeNote: string;
  readonly previewKind: PreviewVisualKind;
}

export interface FeaturedWorldCardMeta {
  readonly id: string;
  readonly kicker: string;
  readonly accent: string;
  readonly previewKind: PreviewVisualKind;
  readonly highlights: readonly string[];
}

export interface HowItWorksStep {
  readonly index: string;
  readonly title: string;
  readonly description: string;
  readonly detail: string;
}

export interface GenerationDisplayStage {
  readonly id: string;
  readonly label: string;
  readonly matches: readonly GenerationStage[];
  readonly targetProgress: number;
}

export const DISCOVERY_EXAMPLES: readonly DiscoveryExamplePrompt[] = [
  {
    id: "universe",
    prompt: "How does the universe work?",
    category: "astronomy-space",
    label: "Astronomy",
    accent: "#60a5fa",
  },
  {
    id: "brain",
    prompt: "Explore the human brain.",
    category: "human-biology",
    label: "Human Biology",
    accent: "#a78bfa",
  },
  {
    id: "atom",
    prompt: "Discover the structure of an atom.",
    category: "physics-atomic",
    label: "Physics",
    accent: "#38bdf8",
  },
  {
    id: "photosynthesis",
    prompt: "How does photosynthesis happen?",
    category: "ecology-living",
    label: "Ecology",
    accent: "#2dd4bf",
  },
  {
    id: "earth-interior",
    prompt: "Explore the Earth's interior.",
    category: "earth-science",
    label: "Earth Science",
    accent: "#f59e0b",
  },
  {
    id: "cpu",
    prompt: "How does a computer processor work?",
    category: "technology-computing",
    label: "Computing",
    accent: "#818cf8",
  },
];

export const DISCOVERY_CATEGORIES: readonly DiscoveryCategory[] = [
  {
    id: "cat-astronomy",
    title: "Universe & Astronomy",
    category: "astronomy-space",
    description:
      "Spiral arms, galactic cores, planetary orbits, and cosmic scale relationships rendered with clear illustrative distance notices.",
    starterPrompt: "Explore the Milky Way galaxy.",
    visualMotifs: ["Stars", "Planets", "Galaxies", "Nebulae"],
    accent: "#60a5fa",
    surfaceTint: "rgba(59, 130, 246, 0.12)",
    previewKind: "astronomy",
  },
  {
    id: "cat-biology",
    title: "Human Biology",
    category: "human-biology",
    description:
      "Simplified schematic views of cardiac chambers, circulation pathways, and central-to-peripheral nervous system networks.",
    starterPrompt: "Show me the human heart.",
    visualMotifs: ["Chambers", "Pathways", "Cells", "Systems"],
    accent: "#f472b6",
    surfaceTint: "rgba(244, 114, 182, 0.10)",
    previewKind: "biology",
  },
  {
    id: "cat-physics",
    title: "Physics & Matter",
    category: "physics-atomic",
    description:
      "Explore nuclei, protons, neutrons, and simplified shell boundaries with clear notes distinguishing visual models from quantum probability.",
    starterPrompt: "Explain quantum physics.",
    visualMotifs: ["Atoms", "Orbitals", "Particles", "Energy"],
    accent: "#38bdf8",
    surfaceTint: "rgba(56, 189, 248, 0.11)",
    previewKind: "physics",
  },
  {
    id: "cat-earth",
    title: "Earth & Geology",
    category: "earth-science",
    description:
      "Cross-sectional strata showing tectonic blocks, fault planes, subsurface hypocenters, and radiating seismic waves.",
    starterPrompt: "Explore the Earth's interior.",
    visualMotifs: ["Layers", "Plates", "Faults", "Waves"],
    accent: "#f59e0b",
    surfaceTint: "rgba(245, 158, 11, 0.10)",
    previewKind: "earth",
  },
  {
    id: "cat-tech",
    title: "Technology & Computing",
    category: "technology-computing",
    description:
      "Functional processor wafer diagrams linking control logic, ALU computation, registers, layered caches, and interconnect buses.",
    starterPrompt: "How does a computer processor work?",
    visualMotifs: ["Processors", "Circuits", "Caches", "Buses"],
    accent: "#818cf8",
    surfaceTint: "rgba(129, 140, 248, 0.12)",
    previewKind: "technology",
  },
  {
    id: "cat-ecology",
    title: "Nature & Ecology",
    category: "ecology-living",
    description:
      "Trace energy flow inside chloroplasts or step through complete butterfly metamorphosis across host plants and pollinators.",
    starterPrompt: "Show the lifecycle of a butterfly.",
    visualMotifs: ["Ecosystems", "Plants", "Lifecycles", "Cycles"],
    accent: "#2dd4bf",
    surfaceTint: "rgba(45, 212, 191, 0.10)",
    previewKind: "ecology",
  },
];

export const FEATURED_DISCOVERIES: readonly FeaturedDiscoveryItem[] = [
  {
    id: "disc-milky-way",
    title: "Milky Way Galaxy Structure",
    categoryLabel: "Universe & Astronomy",
    description:
      "Survey the central galactic bulge, major spiral arms, dust lanes, and Orion Spur neighborhood in a compressed spatial layout.",
    prompt: "Explore the Milky Way galaxy.",
    accent: "#60a5fa",
    illustrativeNote: "Illustrative scale · Offline demo blueprint",
    previewKind: "astronomy",
  },
  {
    id: "disc-human-heart",
    title: "Human Heart Chamber Flow",
    categoryLabel: "Human Biology",
    description:
      "Compare right and left circulatory loops across four chambers, septal wall, inflow veins, and main arterial outlets.",
    prompt: "Explain the human heart.",
    accent: "#f472b6",
    illustrativeNote: "Educational schematic · Not medical reference",
    previewKind: "biology",
  },
  {
    id: "disc-atom",
    title: "Inside an Atom",
    categoryLabel: "Physics & Matter",
    description:
      "Inspect nucleons at the center surrounded by simplified K and L shell energy markers with explicit quantum caveats.",
    prompt: "Discover the structure of an atom.",
    accent: "#38bdf8",
    illustrativeNote: "Simplified Bohr-inspired visual",
    previewKind: "physics",
  },
  {
    id: "disc-earthquake",
    title: "Anatomy of an Earthquake",
    categoryLabel: "Earth & Geology",
    description:
      "Move vertically through mantle, crust, fault boundary, rupture focus, surface epicenter, and primary/secondary wave rings.",
    prompt: "Explain how an earthquake happens.",
    accent: "#f59e0b",
    illustrativeNote: "Conceptual geological cross-section",
    previewKind: "earth",
  },
  {
    id: "disc-cpu",
    title: "Computer Processor Wafer",
    categoryLabel: "Technology & Computing",
    description:
      "Examine how the control unit, ALU, registers, L1/L2 caches, clock generator, and interconnect bus coordinate on silicon.",
    prompt: "How does a computer processor work?",
    accent: "#818cf8",
    illustrativeNote: "Conceptual architecture diagram",
    previewKind: "technology",
  },
  {
    id: "disc-photosynthesis",
    title: "Photosynthesis Pathway",
    categoryLabel: "Nature & Ecology",
    description:
      "Follow light, water, and CO2 inputs through thylakoid stacks and stroma reactions into oxygen and sugar precursors.",
    prompt: "How does photosynthesis happen?",
    accent: "#2dd4bf",
    illustrativeNote: "Simplified biochemical model",
    previewKind: "ecology",
  },
];

export const FEATURED_WORLD_META: readonly FeaturedWorldCardMeta[] = [
  {
    id: ORIGIN_WORLD_ID,
    kicker: "Central Nexus · Live 3D",
    accent: "#f5c16c",
    previewKind: "origin-world",
    highlights: ["Luminous Core", "Spatial Portals", "Atmospheric Fog"],
  },
  {
    id: COSMIC_WORLD_ID,
    kicker: "Macro Scale · Illustrative",
    accent: "#60a5fa",
    previewKind: "cosmic-world",
    highlights: ["Central Star", "Ringed Giant", "Orbital Paths"],
  },
  {
    id: MICRO_WORLD_ID,
    kicker: "Micro Scale · Illustrative",
    accent: "#2dd4bf",
    previewKind: "micro-world",
    highlights: ["Cell Membrane", "Organelles", "Molecular Helix"],
  },
];

export const HOW_IT_WORKS_STEPS: readonly HowItWorksStep[] = [
  {
    index: "01",
    title: "Ask anything",
    description:
      "Start with a curiosity about space, living systems, matter, geology, computing, or ecology.",
    detail:
      "In the current prototype, prompts are normalized and routed locally across six supported educational domains.",
  },
  {
    index: "02",
    title: "Generate an immersive world",
    description:
      "Structured concepts are planned with explicit factual vs. illustrative disclosures and compiled into a spatial World Graph.",
    detail:
      "This prototype runs deterministic offline blueprints—live external AI synthesis is planned for a later phase.",
  },
  {
    index: "03",
    title: "Explore and discover connections",
    description:
      "Orbit freely inside real-time 3D scenes, click objects to inspect relationships, and travel between linked worlds through portals.",
    detail:
      "Every generated and curated realm reuses the same interactive Three.js engine with WebGL fallback support.",
  },
];

export const GENERATION_DISPLAY_STAGES: readonly GenerationDisplayStage[] = [
  {
    id: "understand",
    label: "Understanding your question.",
    matches: ["normalizing"],
    targetProgress: 18,
  },
  {
    id: "identify",
    label: "Identifying the main subject.",
    matches: ["classifying"],
    targetProgress: 38,
  },
  {
    id: "organize",
    label: "Organizing related concepts.",
    matches: ["planning"],
    targetProgress: 60,
  },
  {
    id: "prepare",
    label: "Preparing the 3D environment.",
    matches: ["compiling"],
    targetProgress: 82,
  },
  {
    id: "build",
    label: "Building the exploration experience.",
    matches: ["validating", "completed"],
    targetProgress: 100,
  },
];

export const PLACEHOLDER_EXAMPLES: readonly string[] = [
  "Explore the Milky Way.",
  "Show me the human heart.",
  "Explain quantum physics.",
];
