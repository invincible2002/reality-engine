import { buildEnvironmentFromMood, generateRingPositions, roundCoord } from "@/core/procedural";
import type { WorldEntity, WorldSpec } from "@/core/schema";

export const ORIGIN_WORLD_ID = "origin-world";
export const ORIGIN_COSMIC_PORTAL_ENTITY_ID = "origin-portal-cosmic";
export const ORIGIN_MICRO_PORTAL_ENTITY_ID = "origin-portal-micro";

const DEMO_TIMESTAMP = "2026-12-30T00:00:00.000Z";

export function buildOriginWorld(seed = 1001): WorldSpec {
  const monolithRing = generateRingPositions({
    count: 6,
    radius: 14.8,
    seed: `origin-monoliths:${seed}`,
    baseY: 3.0,
    yJitter: 1.0,
    radiusJitter: 0.7,
    startAngle: -Math.PI * 0.72,
  });

  const entities: WorldEntity[] = [
    {
      id: "origin-plinth-base",
      label: "Observatory Terrace",
      category: "terrain",
      geometry: "cylinder",
      transform: {
        position: [0, -1.6, 0],
        rotation: [0, 0, 0],
        scale: [18.5, 0.7, 18.5],
      },
      material: {
        color: "#3a475e",
        emissiveIntensity: 0,
        metalness: 0.16,
        roughness: 0.72,
        opacity: 1,
        wireframe: false,
      },
      interactive: false,
      description: "Stepped basalt-slate observation terrace anchoring the central nexus.",
      metadata: {
        role: "platform-base",
        textureKind: "observatory-grid",
      },
    },
    {
      id: "origin-plinth-inner",
      label: "Meridian Dais",
      category: "structure",
      geometry: "cylinder",
      transform: {
        position: [0, -0.85, 0],
        rotation: [0, 0, 0],
        scale: [7.8, 0.45, 7.8],
      },
      material: {
        color: "#4e5e7a",
        emissiveIntensity: 0,
        metalness: 0.24,
        roughness: 0.54,
        opacity: 1,
        wireframe: false,
      },
      interactive: false,
      description: "Inner brushed-titanium dais inscribed with radial alignment lines.",
      metadata: {
        role: "platform-inner",
        textureKind: "brushed-metal",
      },
    },
    {
      id: "origin-nexus-core",
      label: "Nexus Core",
      category: "landmark",
      geometry: "octahedron",
      transform: {
        position: [0, 3.8, 0],
        rotation: [0, Math.PI / 4, 0],
        scale: [2.1, 2.9, 2.1],
      },
      material: {
        color: "#f2e9dc",
        emissive: "#d9a96c",
        emissiveIntensity: 1.05,
        metalness: 0.2,
        roughness: 0.22,
        opacity: 0.96,
        wireframe: false,
      },
      interactive: true,
      description:
        "The luminous focal structure of The Origin World — an architectural prism symbolizing how a single question splits into connected scales of inquiry.",
      metadata: {
        role: "central-core",
        domain: "Spatial Synthesis",
        floatAmplitude: 0.35,
        floatSpeed: 0.65,
        spinSpeed: 0.16,
      },
    },
    {
      id: "origin-astrolabe-outer",
      label: "Equatorial Astrolabe Ring",
      category: "structure",
      geometry: "torus",
      transform: {
        position: [0, 3.8, 0],
        rotation: [Math.PI * 0.36, 0.25, 0],
        scale: [4.6, 4.6, 1.8],
      },
      material: {
        color: "#c8a378",
        emissive: "#7c5c3b",
        emissiveIntensity: 0.28,
        metalness: 0.55,
        roughness: 0.32,
        opacity: 1,
        wireframe: false,
      },
      interactive: true,
      description:
        "A concentric brushed-brass gimbal orbiting the Nexus Core, orienting explorers between macro-scale cosmology and microscopic biology.",
      metadata: {
        role: "astrolabe",
        materialFamily: "Anodized Brass Alloy",
        spinSpeed: 0.12,
      },
    },
    {
      id: "origin-astrolabe-inner",
      label: "Inclined Horizon Ring",
      category: "structure",
      geometry: "torus",
      transform: {
        position: [0, 3.8, 0],
        rotation: [Math.PI * 0.62, -0.5, 0.4],
        scale: [3.4, 3.4, 1.5],
      },
      material: {
        color: "#8eb8d6",
        emissive: "#3b6c8c",
        emissiveIntensity: 0.35,
        metalness: 0.5,
        roughness: 0.3,
        opacity: 1,
        wireframe: false,
      },
      interactive: true,
      description:
        "Secondary inclinometer ring marking the transition vectors toward adjacent knowledge worlds.",
      metadata: {
        role: "astrolabe",
        materialFamily: "Milled Titanium",
        spinSpeed: -0.18,
      },
    },
    {
      id: "origin-monolith-inquiry",
      label: "Arch of Inquiry",
      category: "landmark",
      geometry: "torus-knot",
      transform: {
        position: monolithRing[0] ?? [-10, 3.2, -11],
        rotation: [0.3, 0.8, 0.1],
        scale: [1.15, 1.15, 1.15],
      },
      material: {
        color: "#cfc6b8",
        emissive: "#6b5a49",
        emissiveIntensity: 0.24,
        metalness: 0.28,
        roughness: 0.48,
        opacity: 1,
        wireframe: false,
      },
      interactive: true,
      description:
        "A continuous geometric knot representing recursive questioning: every answer uncovers deeper structures worth exploring.",
      metadata: {
        discipline: "Epistemology",
        floatAmplitude: 0.22,
        spinSpeed: 0.08,
      },
    },
    {
      id: "origin-monolith-scale",
      label: "Prism of Scale",
      category: "artifact",
      geometry: "dodecahedron",
      transform: {
        position: monolithRing[1] ?? [3, 3.8, -14],
        rotation: [0.2, 1.1, 0.3],
        scale: [1.45, 1.45, 1.45],
      },
      material: {
        color: "#7fa5c7",
        emissive: "#3b6c8c",
        emissiveIntensity: 0.28,
        metalness: 0.34,
        roughness: 0.34,
        opacity: 1,
        wireframe: false,
      },
      interactive: true,
      description:
        "Twelve-faceted polyhedron indexing spatial magnitudes from planetary orbits down to cellular compartments.",
      metadata: {
        discipline: "Orders of Magnitude",
        rangeSummary: "10^-9 m to 10^12 m (illustrative)",
        floatAmplitude: 0.28,
        spinSpeed: -0.09,
      },
    },
    {
      id: "origin-monolith-emergence",
      label: "Emergence Pillar",
      category: "structure",
      geometry: "box",
      transform: {
        position: monolithRing[2] ?? [12, 2.8, -7],
        rotation: [0.06, 0.45, -0.08],
        scale: [1.25, 3.5, 1.25],
      },
      material: {
        color: "#6b7d99",
        emissiveIntensity: 0,
        metalness: 0.28,
        roughness: 0.46,
        opacity: 1,
        wireframe: false,
      },
      interactive: true,
      description:
        "Floating monolithic column illustrating how simple physical laws assemble into stars, ecosystems, and living cells.",
      metadata: {
        discipline: "Complex Systems",
        floatAmplitude: 0.18,
      },
    },
    {
      id: "origin-monolith-time",
      label: "Chronos Spire",
      category: "landmark",
      geometry: "cone",
      transform: {
        position: monolithRing[3] ?? [13, 3.2, 5],
        rotation: [0, 0.2, 0],
        scale: [1.35, 3.9, 1.35],
      },
      material: {
        color: "#b8a38c",
        emissive: "#6b5035",
        emissiveIntensity: 0.22,
        metalness: 0.35,
        roughness: 0.42,
        opacity: 1,
        wireframe: false,
      },
      interactive: true,
      description:
        "Tapered marker pointing upward along the vertical axis of deep time — from early stellar fusion to biological evolution.",
      metadata: {
        discipline: "Temporal Framing",
        floatAmplitude: 0.24,
        spinSpeed: 0.05,
      },
    },
    {
      id: "origin-monolith-geometry",
      label: "Icosahedral Vault",
      category: "artifact",
      geometry: "icosahedron",
      transform: {
        position: monolithRing[4] ?? [0, 3.6, 14.5],
        rotation: [0.4, -0.3, 0.2],
        scale: [1.45, 1.45, 1.45],
      },
      material: {
        color: "#8096b5",
        emissive: "#2f4f6f",
        emissiveIntensity: 0.26,
        metalness: 0.32,
        roughness: 0.38,
        opacity: 0.94,
        wireframe: false,
      },
      interactive: true,
      description:
        "Geodesic artifact demonstrating triangulated spatial meshes and deterministic procedural symmetry.",
      metadata: {
        discipline: "Procedural Geometry",
        floatAmplitude: 0.3,
        spinSpeed: 0.11,
      },
    },
    {
      id: "origin-monolith-matter",
      label: "Resonance Capsule",
      category: "artifact",
      geometry: "capsule",
      transform: {
        position: monolithRing[5] ?? [-12, 3.4, -2],
        rotation: [0.35, 0.9, -0.25],
        scale: [1.05, 1.9, 1.05],
      },
      material: {
        color: "#6ca6a5",
        emissive: "#256665",
        emissiveIntensity: 0.28,
        metalness: 0.24,
        roughness: 0.36,
        opacity: 1,
        wireframe: false,
      },
      interactive: true,
      description:
        "Smooth biomimetic vessel echoing the rounded membrane forms awaiting inside the Micro World.",
      metadata: {
        discipline: "Biophysics Preview",
        floatAmplitude: 0.26,
        spinSpeed: -0.07,
      },
    },
    {
      id: "origin-floating-plinth-west",
      label: "West Observation Platform",
      category: "terrain",
      geometry: "cylinder",
      transform: {
        position: [-9.2, 0.1, 4.4],
        rotation: [0, 0, 0],
        scale: [2.8, 0.35, 2.8],
      },
      material: {
        color: "#394863",
        emissiveIntensity: 0,
        metalness: 0.2,
        roughness: 0.62,
        opacity: 1,
        wireframe: false,
      },
      interactive: false,
      description: "Cantilevered slab framing the Cosmic World portal approach.",
    },
    {
      id: "origin-floating-plinth-east",
      label: "East Observation Platform",
      category: "terrain",
      geometry: "cylinder",
      transform: {
        position: [9.2, 0.1, 4.4],
        rotation: [0, 0, 0],
        scale: [2.8, 0.35, 2.8],
      },
      material: {
        color: "#324c57",
        emissiveIntensity: 0,
        metalness: 0.2,
        roughness: 0.6,
        opacity: 1,
        wireframe: false,
      },
      interactive: false,
      description: "Cantilevered slab framing the Micro World portal approach.",
    },
    {
      id: ORIGIN_COSMIC_PORTAL_ENTITY_ID,
      label: "Portal to Cosmic World",
      category: "portal-anchor",
      geometry: "ring",
      transform: {
        position: [-9.2, roundCoord(2.6), 4.4],
        rotation: [0, Math.PI * 0.26, 0],
        scale: [1.9, 1.9, 1.9],
      },
      material: {
        color: "#60a5fa",
        emissive: "#60a5fa",
        emissiveIntensity: 1.4,
        metalness: 0.65,
        roughness: 0.2,
        opacity: 0.95,
        wireframe: false,
      },
      interactive: true,
      description:
        "Transit aperture opening outward into an illustrative heliocentric planetary system.",
      metadata: {
        destination: "Cosmic World",
        direction: "Macro Scale",
      },
    },
    {
      id: ORIGIN_MICRO_PORTAL_ENTITY_ID,
      label: "Portal to Micro World",
      category: "portal-anchor",
      geometry: "ring",
      transform: {
        position: [9.2, roundCoord(2.6), 4.4],
        rotation: [0, -Math.PI * 0.26, 0],
        scale: [1.9, 1.9, 1.9],
      },
      material: {
        color: "#2dd4bf",
        emissive: "#2dd4bf",
        emissiveIntensity: 1.4,
        metalness: 0.5,
        roughness: 0.24,
        opacity: 0.95,
        wireframe: false,
      },
      interactive: true,
      description:
        "Transit aperture descending inward into an illustrative cellular and molecular chamber.",
      metadata: {
        destination: "Micro World",
        direction: "Micro Scale",
      },
    },
  ];

  return {
    schemaVersion: 1,
    id: ORIGIN_WORLD_ID,
    title: "THE ORIGIN WORLD",
    summary:
      "A calm twilight observatory serving as the spatial nexus between macro-scale cosmic exploration and microscopic life sciences.",
    sourceQuestion: "Where do interconnected scales of reality meet?",
    seed,
    themeTags: ["origin", "observatory", "nexus", "futuristic", "architectural"],
    environment: buildEnvironmentFromMood("dusk", {
      fogNear: 34,
      fogFar: 132,
      ambientIntensity: 0.72,
      keyLightIntensity: 2.5,
    }),
    camera: {
      position: [0, 11.2, 27.5],
      target: [0, 2.2, 0],
      fov: 48,
    },
    entities,
    createdAt: DEMO_TIMESTAMP,
    updatedAt: DEMO_TIMESTAMP,
  };
}
