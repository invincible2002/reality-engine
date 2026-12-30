import { buildEnvironmentFromMood } from "@/core/procedural";
import type { WorldEntity, WorldSpec } from "@/core/schema";

export const MICRO_WORLD_ID = "micro-world";
export const MICRO_ORIGIN_PORTAL_ENTITY_ID = "micro-portal-origin";

const DEMO_TIMESTAMP = "2026-12-30T00:00:00.000Z";
const MODEL_DISCLOSURE =
  "Illustrative educational visualization — not an exact biological model, geometry, or scale.";

export function buildMicroWorld(seed = 3003): WorldSpec {
  const entities: WorldEntity[] = [
    {
      id: "micro-cell-membrane",
      label: "Outer Lipid Membrane (Illustrative)",
      category: "structure",
      geometry: "sphere",
      transform: {
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [19.5, 14.5, 19.5],
      },
      material: {
        color: "#6ad1c8",
        emissive: "#154e54",
        emissiveIntensity: 0.25,
        metalness: 0.05,
        roughness: 0.28,
        opacity: 0.14,
        wireframe: false,
      },
      interactive: true,
      description:
        "Semi-permeable outer boundary inspired by a eukaryotic phospholipid bilayer separating internal cellular processes from the surrounding fluid. " +
        MODEL_DISCLOSURE,
      metadata: {
        role: "membrane",
        illustrative: true,
        classification: "Cell-Inspired Boundary",
        scaleNote: MODEL_DISCLOSURE,
        textureKind: "organic-membrane",
      },
    },
    {
      id: "micro-nucleus",
      label: "Nucleus-Inspired Core",
      category: "landmark",
      geometry: "icosahedron",
      transform: {
        position: [0, 1.2, 0],
        rotation: [0.2, 0.5, 0],
        scale: [3.6, 3.6, 3.6],
      },
      material: {
        color: "#5b89a6",
        emissive: "#2b5973",
        emissiveIntensity: 0.35,
        metalness: 0.08,
        roughness: 0.42,
        opacity: 0.88,
        wireframe: false,
      },
      interactive: true,
      description:
        "Central organelle-inspired compartment housing illustrative genetic strands and coordinating cellular synthesis in real cells. " +
        MODEL_DISCLOSURE,
      metadata: {
        role: "nucleus",
        illustrative: true,
        classification: "Organelle-Inspired Structure",
        scaleNote: MODEL_DISCLOSURE,
        textureKind: "organic-stipple",
        floatAmplitude: 0.16,
        spinSpeed: 0.05,
      },
    },
    {
      id: "micro-dna-helix",
      label: "Helical Polymer Sculpture",
      category: "artifact",
      geometry: "torus-knot",
      transform: {
        position: [0.2, 6.2, -1.6],
        rotation: [0.15, 0.4, 0.2],
        scale: [1.3, 1.3, 1.3],
      },
      material: {
        color: "#d9edea",
        emissive: "#2dd4bf",
        emissiveIntensity: 0.42,
        metalness: 0.15,
        roughness: 0.32,
        opacity: 1,
        wireframe: false,
      },
      interactive: true,
      description:
        "Twin-stranded helical sculpture referencing the winding molecular geometry of nucleic acid polymers. " +
        MODEL_DISCLOSURE,
      metadata: {
        role: "dna-helix",
        illustrative: true,
        classification: "Molecular-Inspired Form",
        scaleNote: MODEL_DISCLOSURE,
        floatAmplitude: 0.2,
        spinSpeed: 0.14,
      },
    },
    {
      id: "micro-mitochondrion-east",
      label: "Mitochondrion-Inspired Capsule A",
      category: "flora",
      geometry: "capsule",
      transform: {
        position: [8.4, 1.6, 2.2],
        rotation: [0.4, 0.8, 1.1],
        scale: [1.35, 2.5, 1.35],
      },
      material: {
        color: "#e8a87c",
        emissive: "#8c4620",
        emissiveIntensity: 0.32,
        metalness: 0.08,
        roughness: 0.48,
        opacity: 1,
        wireframe: false,
      },
      interactive: true,
      description:
        "Elongated double-membrane capsule inspired by mitochondria, the organelles that drive cellular ATP energy conversion. " +
        MODEL_DISCLOSURE,
      metadata: {
        role: "organelle",
        illustrative: true,
        classification: "Energy Organelle Analogue",
        scaleNote: MODEL_DISCLOSURE,
        textureKind: "organic-stipple",
        floatAmplitude: 0.24,
        spinSpeed: 0.06,
      },
    },
    {
      id: "micro-mitochondrion-west",
      label: "Mitochondrion-Inspired Capsule B",
      category: "flora",
      geometry: "capsule",
      transform: {
        position: [-7.8, -1.5, 4.1],
        rotation: [-0.35, 1.3, 0.85],
        scale: [1.15, 2.2, 1.15],
      },
      material: {
        color: "#dc956c",
        emissive: "#7c3b1e",
        emissiveIntensity: 0.28,
        metalness: 0.08,
        roughness: 0.5,
        opacity: 1,
        wireframe: false,
      },
      interactive: true,
      description:
        "Second illustrative metabolic capsule positioned on the opposite side of the cytoplasmic chamber. " +
        MODEL_DISCLOSURE,
      metadata: {
        role: "organelle",
        illustrative: true,
        classification: "Energy Organelle Analogue",
        scaleNote: MODEL_DISCLOSURE,
        textureKind: "organic-stipple",
        floatAmplitude: 0.22,
        spinSpeed: -0.05,
      },
    },
    {
      id: "micro-golgi-stack-1",
      label: "Golgi-Inspired Folded Cisterna I",
      category: "structure",
      geometry: "torus",
      transform: {
        position: [-5.8, 3.2, -5.2],
        rotation: [Math.PI * 0.44, 0.35, 0.2],
        scale: [2.2, 1.4, 0.55],
      },
      material: {
        color: "#6ad1b5",
        emissive: "#1b6b59",
        emissiveIntensity: 0.22,
        metalness: 0.05,
        roughness: 0.46,
        opacity: 0.94,
        wireframe: false,
      },
      interactive: true,
      description:
        "Flattened curved ribbon evoking the stacked membrane cisternae of a Golgi apparatus that sorts and packages proteins. " +
        MODEL_DISCLOSURE,
      metadata: {
        role: "organelle",
        illustrative: true,
        classification: "Transport Stack Analogue",
        scaleNote: MODEL_DISCLOSURE,
        floatAmplitude: 0.14,
      },
    },
    {
      id: "micro-golgi-stack-2",
      label: "Golgi-Inspired Folded Cisterna II",
      category: "structure",
      geometry: "torus",
      transform: {
        position: [-5.6, 2.3, -5.4],
        rotation: [Math.PI * 0.46, 0.42, 0.15],
        scale: [1.9, 1.2, 0.48],
      },
      material: {
        color: "#8de0cb",
        emissive: "#1f7864",
        emissiveIntensity: 0.2,
        metalness: 0.05,
        roughness: 0.46,
        opacity: 0.92,
        wireframe: false,
      },
      interactive: true,
      description:
        "Companion layered cisterna depicting vesicular transport curvature near the cell center. " +
        MODEL_DISCLOSURE,
      metadata: {
        role: "organelle",
        illustrative: true,
        classification: "Transport Stack Analogue",
        scaleNote: MODEL_DISCLOSURE,
        floatAmplitude: 0.15,
      },
    },
    {
      id: "micro-vesicle-cluster-1",
      label: "Transport Vesicle (Amber)",
      category: "artifact",
      geometry: "dodecahedron",
      transform: {
        position: [5.4, -2.4, -6.4],
        rotation: [0.3, 0.6, 0.1],
        scale: [1.15, 1.15, 1.15],
      },
      material: {
        color: "#f2cc8f",
        emissive: "#856330",
        emissiveIntensity: 0.2,
        metalness: 0.05,
        roughness: 0.36,
        opacity: 0.9,
        wireframe: false,
      },
      interactive: true,
      description:
        "Small membrane-enclosed sphere representing molecular cargo packets shuttling between compartments. " +
        MODEL_DISCLOSURE,
      metadata: {
        role: "molecule",
        illustrative: true,
        classification: "Vesicle Analogue",
        scaleNote: MODEL_DISCLOSURE,
        floatAmplitude: 0.38,
        spinSpeed: 0.16,
      },
    },
    {
      id: "micro-vesicle-cluster-2",
      label: "Macromolecular Complex",
      category: "artifact",
      geometry: "octahedron",
      transform: {
        position: [6.8, 4.1, -4.8],
        rotation: [0.5, 0.2, 0.7],
        scale: [1.05, 1.05, 1.05],
      },
      material: {
        color: "#a8dadc",
        emissive: "#2c6d73",
        emissiveIntensity: 0.26,
        metalness: 0.12,
        roughness: 0.35,
        opacity: 0.95,
        wireframe: false,
      },
      interactive: true,
      description:
        "Faceted molecular assembly inspired by multi-subunit protein complexes and ribosomes suspended in cytosol. " +
        MODEL_DISCLOSURE,
      metadata: {
        role: "molecule",
        illustrative: true,
        classification: "Protein Complex Analogue",
        scaleNote: MODEL_DISCLOSURE,
        floatAmplitude: 0.32,
        spinSpeed: -0.18,
      },
    },
    {
      id: "micro-ribosome-node",
      label: "Lysosome-Inspired Sphere",
      category: "artifact",
      geometry: "sphere",
      transform: {
        position: [-4.1, -3.5, -2.5],
        rotation: [0, 0, 0],
        scale: [1.2, 1.2, 1.2],
      },
      material: {
        color: "#98c1d9",
        emissive: "#2f5f7a",
        emissiveIntensity: 0.18,
        metalness: 0.08,
        roughness: 0.38,
        opacity: 0.92,
        wireframe: false,
      },
      interactive: true,
      description:
        "Compact rounded compartment symbolizing enzymatic recycling units inside eukaryotic cells. " +
        MODEL_DISCLOSURE,
      metadata: {
        role: "molecule",
        illustrative: true,
        classification: "Vesicle Analogue",
        scaleNote: MODEL_DISCLOSURE,
        textureKind: "organic-stipple",
        floatAmplitude: 0.26,
      },
    },
    {
      id: MICRO_ORIGIN_PORTAL_ENTITY_ID,
      label: "Return Portal to Origin",
      category: "portal-anchor",
      geometry: "ring",
      transform: {
        position: [-9.2, 0.2, 10.6],
        rotation: [0, Math.PI * 0.22, 0],
        scale: [1.9, 1.9, 1.9],
      },
      material: {
        color: "#d4a373",
        emissive: "#d4a373",
        emissiveIntensity: 1.3,
        metalness: 0.55,
        roughness: 0.26,
        opacity: 0.95,
        wireframe: false,
      },
      interactive: true,
      description: "Aperture returning from the microscopic chamber back to The Origin World.",
      metadata: {
        destination: "THE ORIGIN WORLD",
        direction: "Return to Nexus",
      },
    },
  ];

  return {
    schemaVersion: 1,
    id: MICRO_WORLD_ID,
    title: "MICRO WORLD",
    summary:
      "An illustrative cellular and molecular environment inspired by dark-field phase-contrast microscopy. Structures are artistic educational models, not exact biological reconstructions.",
    sourceQuestion: "What living structures emerge inside a single cell?",
    seed,
    themeTags: ["micro", "biology", "cell-inspired", "illustrative-model", "molecules"],
    environment: buildEnvironmentFromMood("mist", {
      fogNear: 24,
      fogFar: 92,
      ambientIntensity: 0.72,
      keyLightIntensity: 1.9,
    }),
    camera: {
      position: [13, 6.2, 26.5],
      target: [0, 0.8, 0],
      fov: 48,
    },
    entities,
    createdAt: DEMO_TIMESTAMP,
    updatedAt: DEMO_TIMESTAMP,
  };
}
