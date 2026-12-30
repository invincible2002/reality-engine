import { buildEnvironmentFromMood, generateOrbitalPosition } from "@/core/procedural";
import type { WorldEntity, WorldSpec } from "@/core/schema";

export const COSMIC_WORLD_ID = "cosmic-world";
export const COSMIC_ORIGIN_PORTAL_ENTITY_ID = "cosmic-portal-origin";

const DEMO_TIMESTAMP = "2026-12-30T00:00:00.000Z";
const SCALE_DISCLOSURE =
  "Illustrative distances, orbital speeds, and relative radii — not to astronomical scale.";

interface PlanetBlueprint {
  readonly id: string;
  readonly label: string;
  readonly orbitRadius: number;
  readonly orbitPhase: number;
  readonly orbitSpeed: number;
  readonly orbitInclination: number;
  readonly radius: number;
  readonly color: string;
  readonly emissive?: string;
  readonly metalness: number;
  readonly roughness: number;
  readonly textureKind: string;
  readonly hasRings?: boolean;
  readonly ringColor?: string;
  readonly classification: string;
  readonly description: string;
}

const PLANET_BLUEPRINTS: readonly PlanetBlueprint[] = [
  {
    id: "cosmic-planet-cinder",
    label: "Kaelen (Inner Rocky)",
    orbitRadius: 7.2,
    orbitPhase: 0.7,
    orbitSpeed: 0.24,
    orbitInclination: 0.04,
    radius: 0.58,
    color: "#8e8880",
    metalness: 0.25,
    roughness: 0.88,
    textureKind: "planet-cratered",
    classification: "Illustrative Terrestrial",
    description:
      "Dense silicate inner body illustrating high-temperature rocky accretion close to a host star. " +
      SCALE_DISCLOSURE,
  },
  {
    id: "cosmic-planet-amber",
    label: "Vesper (Cloud World)",
    orbitRadius: 11.4,
    orbitPhase: 2.15,
    orbitSpeed: 0.16,
    orbitInclination: -0.03,
    radius: 0.94,
    color: "#d9b482",
    metalness: 0.08,
    roughness: 0.72,
    textureKind: "planet-banded",
    classification: "Illustrative Atmospheric Terrestrial",
    description:
      "Shrouded world wrapped in dense reflective cloud bands demonstrating greenhouse thermal retention. " +
      SCALE_DISCLOSURE,
  },
  {
    id: "cosmic-planet-veridian",
    label: "Pelagos (Oceanic)",
    orbitRadius: 16.4,
    orbitPhase: 3.9,
    orbitSpeed: 0.11,
    orbitInclination: 0.02,
    radius: 1.08,
    color: "#3f7ca6",
    emissive: "#112b40",
    metalness: 0.12,
    roughness: 0.52,
    textureKind: "planet-ocean",
    classification: "Illustrative Temperate Ocean World",
    description:
      "Liquid-surface world orbiting inside the conceptual temperate zone where water can remain stable. " +
      SCALE_DISCLOSURE,
  },
  {
    id: "cosmic-planet-ochre",
    label: "Serrano (Arid Canyon)",
    orbitRadius: 21.8,
    orbitPhase: 5.2,
    orbitSpeed: 0.085,
    orbitInclination: 0.06,
    radius: 0.78,
    color: "#b86b4b",
    metalness: 0.1,
    roughness: 0.86,
    textureKind: "planet-cratered",
    classification: "Illustrative Arid Rocky World",
    description:
      "Iron-oxide colored outer terrestrial world illustrating thin-atmosphere desert weathering and canyon basins. " +
      SCALE_DISCLOSURE,
  },
  {
    id: "cosmic-planet-aurelia",
    label: "Aurelia (Ringed Giant)",
    orbitRadius: 29.5,
    orbitPhase: -0.68,
    orbitSpeed: 0.052,
    orbitInclination: -0.05,
    radius: 2.15,
    color: "#dfcca4",
    metalness: 0.06,
    roughness: 0.58,
    textureKind: "planet-banded",
    hasRings: true,
    ringColor: "#cfbf9c",
    classification: "Illustrative Ringed Gas Giant",
    description:
      "Banded outer giant encircled by concentric ice-and-dust ring arcs shaped by orbital resonance. " +
      SCALE_DISCLOSURE,
  },
  {
    id: "cosmic-planet-boreas",
    label: "Boreas (Ice Sentinel)",
    orbitRadius: 36.2,
    orbitPhase: -2.3,
    orbitSpeed: 0.036,
    orbitInclination: 0.09,
    radius: 1.32,
    color: "#8ab8d4",
    emissive: "#1c4057",
    metalness: 0.14,
    roughness: 0.42,
    textureKind: "planet-ocean",
    classification: "Illustrative Ice Giant",
    description:
      "Outer volatile-rich ice world moving slowly across the faint illuminated rim of the system. " +
      SCALE_DISCLOSURE,
  },
];

export function buildCosmicWorld(seed = 2002): WorldSpec {
  const entities: WorldEntity[] = [
    {
      id: "cosmic-star-helion",
      label: "Helion (Central Star)",
      category: "celestial",
      geometry: "sphere",
      transform: {
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [3.2, 3.2, 3.2],
      },
      material: {
        color: "#ffdf9e",
        emissive: "#ffb347",
        emissiveIntensity: 2.2,
        metalness: 0,
        roughness: 0.3,
        opacity: 1,
        wireframe: false,
      },
      interactive: true,
      description:
        "Illustrative G-type main-sequence star providing central gravitational anchoring and directional radiant light to the orbiting planets. " +
        SCALE_DISCLOSURE,
      metadata: {
        role: "star",
        illustrative: true,
        classification: "Illustrative G-Type Star",
        scaleNote: SCALE_DISCLOSURE,
        spinSpeed: 0.06,
      },
    },
    ...PLANET_BLUEPRINTS.map((planet): WorldEntity => ({
      id: planet.id,
      label: planet.label,
      category: "celestial",
      geometry: "sphere",
      transform: {
        position: generateOrbitalPosition(
          planet.orbitRadius,
          planet.orbitPhase,
          planet.orbitInclination,
        ),
        rotation: [0.08, 0, planet.hasRings ? 0.34 : 0.18],
        scale: [planet.radius, planet.radius, planet.radius],
      },
      material: {
        color: planet.color,
        emissive: planet.emissive,
        emissiveIntensity: planet.emissive ? 0.28 : 0.04,
        metalness: planet.metalness,
        roughness: planet.roughness,
        opacity: 1,
        wireframe: false,
      },
      interactive: true,
      description: planet.description,
      metadata: {
        role: "planet",
        illustrative: true,
        classification: planet.classification,
        scaleNote: SCALE_DISCLOSURE,
        textureKind: planet.textureKind,
        orbitRadius: planet.orbitRadius,
        orbitPhase: planet.orbitPhase,
        orbitSpeed: planet.orbitSpeed,
        orbitInclination: planet.orbitInclination,
        spinSpeed: 0.22,
        hasRings: planet.hasRings ?? false,
        ...(planet.ringColor
          ? { ringColor: planet.ringColor, ringInnerScale: 1.45, ringOuterScale: 2.35 }
          : {}),
      },
    })),
    {
      id: COSMIC_ORIGIN_PORTAL_ENTITY_ID,
      label: "Return Portal to Origin",
      category: "portal-anchor",
      geometry: "ring",
      transform: {
        position: [-19, 4.2, 16],
        rotation: [0, Math.PI * 0.28, 0],
        scale: [2.2, 2.2, 2.2],
      },
      material: {
        color: "#d4a373",
        emissive: "#d4a373",
        emissiveIntensity: 1.35,
        metalness: 0.65,
        roughness: 0.24,
        opacity: 0.95,
        wireframe: false,
      },
      interactive: true,
      description: "Spatial return aperture leading back to The Origin World observatory.",
      metadata: {
        destination: "THE ORIGIN WORLD",
        direction: "Return to Nexus",
      },
    },
  ];

  return {
    schemaVersion: 1,
    id: COSMIC_WORLD_ID,
    title: "COSMIC WORLD",
    summary:
      "An illustrative planetary system orbiting a central star, built to explore orbital spacing, rings, and planetary variation. Distances and radii are not to astronomical scale.",
    sourceQuestion: "How are worlds organized around a star?",
    seed,
    themeTags: ["cosmic", "planets", "orbits", "illustrative-scale", "astronomy"],
    environment: buildEnvironmentFromMood("cosmic", {
      fogNear: 68,
      fogFar: 240,
      ambientIntensity: 0.48,
      keyLightIntensity: 1.4,
    }),
    camera: {
      position: [12, 23, 54],
      target: [0, 0, 0],
      fov: 52,
    },
    entities,
    createdAt: DEMO_TIMESTAMP,
    updatedAt: DEMO_TIMESTAMP,
  };
}
