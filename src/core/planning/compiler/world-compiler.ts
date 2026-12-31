import { validateWorldGraphIntegrity } from "@/core/graph";
import {
  buildEnvironmentFromMood,
  clampVec3,
  createSeededRandom,
  generateOrbitalPosition,
  generateRingPositions,
  hashSeed,
  roundCoord,
} from "@/core/procedural";
import {
  EntityGeometryKindSchema,
  WORLD_LIMITS,
  WorldGraphSchema,
  type EntityGeometryKind,
  type EntityMaterial,
  type MetadataValue,
  type PortalEdge,
  type Vec3,
  type WorldEntity,
  type WorldGraph,
  type WorldSpec,
} from "@/core/schema";
import {
  SemanticWorldPlanSchema,
  type MaterialSuggestion,
  type ScaleHint,
  type SemanticEntityPlan,
  type SemanticWorldPlan,
} from "../schema/plan";
import type {
  CompilationIssue,
  CompilationResult,
  CompilationWarning,
  CompileOptions,
  WorldCompiler,
} from "../types";

const SCALE_PRESETS: Readonly<Record<ScaleHint, number>> = {
  micro: 0.45,
  small: 0.85,
  medium: 1.35,
  large: 2.15,
  dominant: 3.1,
};

const FINISH_DEFAULTS: Readonly<
  Record<MaterialSuggestion["finish"], { metalness: number; roughness: number; emissive: number }>
> = {
  matte: { metalness: 0.05, roughness: 0.88, emissive: 0 },
  metallic: { metalness: 0.78, roughness: 0.28, emissive: 0 },
  glass: { metalness: 0.12, roughness: 0.14, emissive: 0.08 },
  emissive: { metalness: 0.25, roughness: 0.35, emissive: 0.55 },
  organic: { metalness: 0.06, roughness: 0.72, emissive: 0.05 },
  mineral: { metalness: 0.15, roughness: 0.82, emissive: 0 },
  "luminous-core": { metalness: 0.1, roughness: 0.25, emissive: 1.2 },
};

const URL_PATTERN = /https?:\/\/|javascript:|data:/i;

function safeMetaString(value: string, warnings: CompilationWarning[], entityId: string): string {
  const cleaned = value.trim();
  if (cleaned.length <= 256) {
    return cleaned;
  }
  warnings.push({
    code: "METADATA_TRUNCATED",
    entityId,
    message: `Metadata value on entity "${entityId}" was truncated to 256 characters.`,
  });
  return cleaned.slice(0, 256);
}

function toMaterial(suggestion: MaterialSuggestion): EntityMaterial {
  const defaults = FINISH_DEFAULTS[suggestion.finish];
  const emissiveIntensity =
    suggestion.emissiveIntensity ?? (suggestion.emissive ? defaults.emissive : 0);
  return {
    color: suggestion.color,
    ...(suggestion.emissive ? { emissive: suggestion.emissive } : {}),
    emissiveIntensity: Math.max(0, Math.min(5, emissiveIntensity)),
    metalness: defaults.metalness,
    roughness: defaults.roughness,
    opacity: suggestion.opacity ?? 1,
    wireframe: suggestion.wireframe ?? false,
  };
}

function toScaleVec3(
  entity: SemanticEntityPlan,
  geometry: EntityGeometryKind,
  plan: SemanticWorldPlan,
): Vec3 {
  const base = SCALE_PRESETS[entity.scaleHint];

  if (plan.layoutStrategy === "layered-vertical" && geometry === "box") {
    return clampVec3([base * 3.4, Math.max(0.45, base * 0.35), base * 2.4]);
  }
  if (plan.layoutStrategy === "grid" && entity.id === plan.entities[0]?.id && geometry === "box") {
    return clampVec3([13.5, 0.38, 12.5]);
  }
  if (plan.layoutStrategy === "layered-vertical" && geometry === "plane") {
    return clampVec3([base * 1.15, base * 2.2, base * 1.15]);
  }
  if (geometry === "ring") {
    const ringRadius =
      entity.orbitIndex !== undefined ? 2.4 + entity.orbitIndex * 1.85 : base * 2.2;
    return clampVec3([ringRadius, ringRadius, 1]);
  }
  if (geometry === "torus") {
    if (entity.placementIntent === "ring") {
      const torusRadius =
        entity.orbitIndex !== undefined ? 2.2 + entity.orbitIndex * 1.7 : base * 1.45;
      return clampVec3([torusRadius, torusRadius, 0.65]);
    }
    return clampVec3([base * 0.9, base * 0.9, base * 0.9]);
  }
  if (geometry === "capsule") {
    return clampVec3([base * 0.62, base * 0.85, base * 0.62]);
  }
  if (geometry === "cylinder") {
    return clampVec3([base * 0.65, base * 1.05, base * 0.65]);
  }
  if (geometry === "box" && plan.layoutStrategy === "grid") {
    return clampVec3([base * 1.25, Math.max(0.5, base * 0.52), base * 1.05]);
  }
  return clampVec3([base, base, base]);
}

function toRotationVec3(
  geometry: EntityGeometryKind,
  plan: SemanticWorldPlan,
  entity: SemanticEntityPlan,
  index: number,
): Vec3 {
  if (geometry === "ring") {
    const tilt = entity.animationHint?.orbitInclination ?? (entity.orbitIndex ?? 0) * 0.14;
    return [roundCoord(Math.PI / 2 + tilt), 0, 0];
  }
  if (geometry === "torus" && entity.placementIntent === "ring") {
    return [roundCoord(Math.PI / 2 + (entity.animationHint?.orbitInclination ?? 0)), 0, 0];
  }
  if (plan.layoutStrategy === "layered-vertical" && geometry === "plane") {
    return [0, roundCoord(Math.PI * 0.12), roundCoord(0.18)];
  }
  return [0, roundCoord(index * 0.25), 0];
}

function computeEntityDepthMap(entities: readonly SemanticEntityPlan[]): Map<string, number> {
  const parentMap = new Map<string, string>();
  for (const entity of entities) {
    if (entity.parentId) {
      parentMap.set(entity.id, entity.parentId);
    }
  }

  const depthMap = new Map<string, number>();
  for (const entity of entities) {
    let depth = 0;
    let current = parentMap.get(entity.id);
    const seen = new Set<string>([entity.id]);
    while (current && !seen.has(current)) {
      seen.add(current);
      depth += 1;
      current = parentMap.get(current);
    }
    depthMap.set(entity.id, depth);
  }
  return depthMap;
}

function computeLayoutPositions(plan: SemanticWorldPlan, seed: number): Map<string, Vec3> {
  const rng = createSeededRandom(`layout:${plan.id}:${seed}`);
  const positions = new Map<string, Vec3>();
  const entities = plan.entities;

  switch (plan.layoutStrategy) {
    case "spiral": {
      entities.forEach((entity, idx) => {
        if (idx === 0 || entity.placementIntent === "center") {
          positions.set(entity.id, [0, 0, 0]);
          return;
        }
        if (entity.placementIntent === "ring" && entity.geometrySuggestion === "torus") {
          positions.set(entity.id, [0, 0, 0]);
          return;
        }
        if (entity.placementIntent === "orbit" && entity.geometrySuggestion === "ring") {
          positions.set(entity.id, [0, 0, 0]);
          return;
        }
        const arm = idx % 2;
        const step = Math.ceil(idx / 2);
        const radius = 3.2 + (entity.orbitIndex ?? step) * 2.15;
        const angle = arm * Math.PI + step * 0.85 + rng.range(-0.18, 0.18);
        const y = entity.placementIntent === "cluster" ? rng.range(2.2, 3.6) : rng.range(-0.8, 0.9);
        positions.set(
          entity.id,
          clampVec3([Math.cos(angle) * radius, y, Math.sin(angle) * radius]),
        );
      });
      break;
    }

    case "orbital": {
      entities.forEach((entity, idx) => {
        if (idx === 0 || entity.placementIntent === "center") {
          positions.set(entity.id, [0, 0, 0]);
          return;
        }
        if (entity.placementIntent === "cluster") {
          const angle = idx * 2.2 + rng.range(-0.2, 0.2);
          const dist = 1.15;
          positions.set(
            entity.id,
            clampVec3([Math.cos(angle) * dist, rng.range(-0.55, 0.55), Math.sin(angle) * dist]),
          );
          return;
        }
        if (entity.geometrySuggestion === "ring" || entity.geometrySuggestion === "torus") {
          positions.set(entity.id, [0, 0, 0]);
          return;
        }
        const orbitRadius = 3.0 + (entity.orbitIndex ?? idx) * 2.15;
        const angle = rng.range(0, Math.PI * 2);
        const inclination = entity.animationHint?.orbitInclination ?? 0;
        positions.set(entity.id, generateOrbitalPosition(orbitRadius, angle, inclination));
      });
      break;
    }

    case "layered-vertical": {
      entities.forEach((entity, idx) => {
        const layer = entity.layerIndex ?? 0;
        const baseY = layer * 2.15;
        if (entity.geometrySuggestion === "ring" || entity.geometrySuggestion === "torus") {
          positions.set(entity.id, clampVec3([0, 0.25, 0]));
          return;
        }
        if (entity.geometrySuggestion === "box" && layer === 0) {
          const side = entity.id.endsWith("-a") ? -4.1 : entity.id.endsWith("-b") ? 4.1 : 0;
          positions.set(entity.id, clampVec3([side, baseY, 0]));
          return;
        }
        if (entity.geometrySuggestion === "plane") {
          positions.set(entity.id, clampVec3([0, baseY + 0.35, 0]));
          return;
        }
        if (entity.geometrySuggestion === "cone") {
          positions.set(entity.id, clampVec3([0, baseY + 0.85, 0]));
          return;
        }
        const jitterX = idx === 0 || entity.placementIntent === "center" ? 0 : rng.range(-0.4, 0.4);
        positions.set(entity.id, clampVec3([jitterX, baseY, 0]));
      });
      break;
    }

    case "grid": {
      const root = entities[0];
      if (root) {
        positions.set(root.id, [0, -0.75, 0]);
      }
      const gridItems = entities.slice(1);
      const cols = Math.max(2, Math.ceil(Math.sqrt(gridItems.length)));
      const rows = Math.ceil(gridItems.length / cols);
      const spacingX = 3.9;
      const spacingZ = 3.5;

      gridItems.forEach((entity, idx) => {
        const row = Math.floor(idx / cols);
        const col = idx % cols;
        const x = (col - (cols - 1) / 2) * spacingX;
        const z = (row - (rows - 1) / 2) * spacingZ;
        const y = entity.scaleHint === "large" ? 0.55 : entity.scaleHint === "medium" ? 0.4 : 0.25;
        positions.set(entity.id, clampVec3([x, y, z]));
      });
      break;
    }

    case "linear-flow": {
      const flowItems = entities.filter((entity) => entity.placementIntent === "linear-flow");
      const companions = entities.filter((entity) => entity.placementIntent !== "linear-flow");
      const span = Math.max(1, flowItems.length - 1);

      flowItems.forEach((entity, idx) => {
        const t = flowItems.length === 1 ? 0.5 : idx / span;
        const x = (t - 0.5) * 14.4;
        const z = Math.sin(t * Math.PI) * -1.8;
        const y = 0.7 + Math.sin(t * Math.PI) * 0.65;
        positions.set(entity.id, clampVec3([x, y, z]));
      });

      companions.forEach((entity, idx) => {
        const x = idx % 2 === 0 ? -4.2 : 4.2;
        const z = 4.0 + Math.floor(idx / 2) * 2.2;
        positions.set(entity.id, clampVec3([x, 0.2, z]));
      });
      break;
    }

    case "cluster": {
      const root = entities[0];
      if (root) {
        positions.set(root.id, [0, 0.2, 0]);
      }
      const quadrantOffsets: readonly Vec3[] = [
        [-2.8, 1.8, 0.6],
        [-2.4, -1.6, 0.9],
        [2.8, 1.8, 0.6],
        [2.5, -1.7, 0.8],
        [-5.6, 2.7, -0.5],
        [-5.4, -2.5, -0.3],
        [5.7, 2.5, -0.4],
        [5.1, 3.6, 1.2],
      ];
      entities.slice(1).forEach((entity, idx) => {
        const slot = quadrantOffsets[idx % quadrantOffsets.length];
        if (slot) {
          positions.set(
            entity.id,
            clampVec3([
              slot[0] + rng.range(-0.25, 0.25),
              slot[1] + rng.range(-0.2, 0.2),
              slot[2] + rng.range(-0.25, 0.25),
            ]),
          );
        } else {
          const angle = (idx / Math.max(1, entities.length - 1)) * Math.PI * 2;
          positions.set(
            entity.id,
            clampVec3([Math.cos(angle) * 6.5, rng.range(-1, 2), Math.sin(angle) * 4.5]),
          );
        }
      });
      break;
    }

    case "branching": {
      const depths = computeEntityDepthMap(entities);
      const groups = new Map<number, SemanticEntityPlan[]>();
      for (const entity of entities) {
        const d = depths.get(entity.id) ?? 0;
        const bucket = groups.get(d) ?? [];
        bucket.push(entity);
        groups.set(d, bucket);
      }

      for (const [depth, bucket] of groups.entries()) {
        const y = 4.2 - depth * 2.55;
        const width = Math.max(0, (bucket.length - 1) * 4.2);
        bucket.forEach((entity, idx) => {
          const x = bucket.length === 1 ? 0 : idx * 4.2 - width / 2;
          const z = depth === 0 ? 0 : rng.range(-0.9, 0.9);
          positions.set(entity.id, clampVec3([x, y, z]));
        });
      }
      break;
    }

    case "ring":
    default: {
      const root = entities[0];
      if (root) {
        positions.set(root.id, [0, 0.3, 0]);
      }
      const outer = entities.slice(1);
      const ringPositions = generateRingPositions({
        count: outer.length,
        radius: 7.2,
        seed: `${plan.id}:${seed}`,
        baseY: 0.4,
        yJitter: 0.7,
        startAngle: Math.PI * 0.2,
      });
      outer.forEach((entity, idx) => {
        positions.set(entity.id, ringPositions[idx] ?? [0, 0.4, 7.2]);
      });
      break;
    }
  }

  return positions;
}

function buildRelationshipCounts(plan: SemanticWorldPlan): Map<string, number> {
  const counts = new Map<string, number>();
  for (const rel of plan.relationships) {
    counts.set(rel.sourceEntityId, (counts.get(rel.sourceEntityId) ?? 0) + 1);
    counts.set(rel.targetEntityId, (counts.get(rel.targetEntityId) ?? 0) + 1);
  }
  return counts;
}

function computeBoundingRadius(entities: readonly WorldEntity[]): number {
  let maxDist = 6;
  for (const entity of entities) {
    const [x, y, z] = entity.transform.position;
    const scaleMax = Math.max(...entity.transform.scale);
    const dist = Math.sqrt(x * x + y * y + z * z) + scaleMax * 0.6;
    if (dist > maxDist) {
      maxDist = dist;
    }
  }
  return Math.min(WORLD_LIMITS.MAX_WORLD_BOUND * 0.4, maxDist);
}

function toSafeId(prefix: string, seed: number, suffix: string): string {
  const cleaned = `${prefix}-${seed.toString(16).slice(0, 8)}-${suffix}`
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "");
  return cleaned.length > 0 ? cleaned : `world-${suffix}`;
}

function containsUnsafeUrl(value: string | undefined): boolean {
  return typeof value === "string" && URL_PATTERN.test(value);
}

/**
 * Deterministic compiler transforming a validated SemanticWorldPlan into a WorldGraph IR
 * consumable directly by the existing RealityCanvas and WorldRenderer.
 */
export class DeterministicWorldCompiler implements WorldCompiler {
  compile(rawPlan: SemanticWorldPlan, options: CompileOptions = {}): CompilationResult {
    const strictGeometry = options.strictGeometry ?? true;
    const includeCompanionWorld = options.includeCompanionWorld ?? true;
    const clock = options.clock ?? (() => new Date());
    const warnings: CompilationWarning[] = [];
    const errors: CompilationIssue[] = [];

    const parsedPlan = SemanticWorldPlanSchema.safeParse(rawPlan);
    if (!parsedPlan.success) {
      return {
        ok: false,
        errors: parsedPlan.error.issues.map((issue) => ({
          code: "INVALID_PLAN",
          path: issue.path.join("."),
          message: issue.message,
        })),
        warnings,
      };
    }

    const plan = parsedPlan.data;
    const seed = options.seedOverride ?? hashSeed(`${plan.id}:${plan.originalQuestion}`);

    if (
      containsUnsafeUrl(plan.worldDescription) ||
      plan.entities.some(
        (entity) =>
          containsUnsafeUrl(entity.sourceNote) ||
          containsUnsafeUrl(entity.description) ||
          containsUnsafeUrl(entity.educationalInfo),
      )
    ) {
      return {
        ok: false,
        errors: [
          {
            code: "INVALID_PLAN",
            message: "External URLs are not permitted inside semantic world plans.",
          },
        ],
        warnings,
      };
    }

    const positions = computeLayoutPositions(plan, seed);
    const relationshipCounts = buildRelationshipCounts(plan);
    const compiledEntities: WorldEntity[] = [];

    plan.entities.forEach((entityPlan, index) => {
      const geoCheck = EntityGeometryKindSchema.safeParse(entityPlan.geometrySuggestion);
      let geometry: EntityGeometryKind;

      if (geoCheck.success) {
        geometry = geoCheck.data;
      } else if (strictGeometry) {
        errors.push({
          code: "UNSUPPORTED_GEOMETRY",
          entityId: entityPlan.id,
          path: `entities.${index}.geometrySuggestion`,
          message: `Entity "${entityPlan.id}" requests unsupported geometry "${entityPlan.geometrySuggestion}".`,
        });
        return;
      } else {
        geometry = "octahedron";
        warnings.push({
          code: "GEOMETRY_FALLBACK",
          entityId: entityPlan.id,
          message: `Unsupported geometry "${entityPlan.geometrySuggestion}" mapped to safe fallback "octahedron".`,
        });
      }

      const position = positions.get(entityPlan.id) ?? [0, 0, 0];
      const metadata: Record<string, MetadataValue> = {
        classification: safeMetaString(entityPlan.classification, warnings, entityPlan.id),
        epistemicStatus: entityPlan.epistemicStatus,
        confidence: entityPlan.confidence,
        placementIntent: entityPlan.placementIntent,
        relationshipCount: relationshipCounts.get(entityPlan.id) ?? 0,
        illustrative:
          entityPlan.epistemicStatus === "illustrative-model" || plan.disclosure.isIllustrative,
      };

      if (entityPlan.parentId) {
        metadata.parentId = entityPlan.parentId;
      }
      if (entityPlan.illustrativeDisclosure) {
        metadata.disclosure = safeMetaString(
          entityPlan.illustrativeDisclosure,
          warnings,
          entityPlan.id,
        );
      }
      if (entityPlan.educationalInfo) {
        metadata.educationalInfo = safeMetaString(
          entityPlan.educationalInfo,
          warnings,
          entityPlan.id,
        );
      }
      if (entityPlan.animationHint?.floatAmplitude !== undefined) {
        metadata.floatAmplitude = entityPlan.animationHint.floatAmplitude;
      }
      if (entityPlan.animationHint?.floatSpeed !== undefined) {
        metadata.floatSpeed = entityPlan.animationHint.floatSpeed;
      }
      if (entityPlan.animationHint?.spinSpeed !== undefined) {
        metadata.spinSpeed = entityPlan.animationHint.spinSpeed;
      }
      if (
        plan.layoutStrategy === "orbital" &&
        entityPlan.placementIntent === "orbit" &&
        geometry !== "ring" &&
        geometry !== "torus"
      ) {
        const orbitRadius = roundCoord(Math.sqrt(position[0] ** 2 + position[2] ** 2));
        metadata.orbitRadius = Math.max(1.5, orbitRadius);
        metadata.orbitSpeed = entityPlan.animationHint?.orbitSpeed ?? 0.25;
        metadata.orbitPhase = roundCoord(Math.atan2(position[2], position[0]));
        metadata.orbitInclination = entityPlan.animationHint?.orbitInclination ?? 0;
      }
      if (entityPlan.animationHint?.hasRings) {
        metadata.hasRings = true;
        if (entityPlan.animationHint.ringColor) {
          metadata.ringColor = entityPlan.animationHint.ringColor;
        }
        if (entityPlan.animationHint.ringInnerScale !== undefined) {
          metadata.ringInnerScale = entityPlan.animationHint.ringInnerScale;
        }
        if (entityPlan.animationHint.ringOuterScale !== undefined) {
          metadata.ringOuterScale = entityPlan.animationHint.ringOuterScale;
        }
      }

      compiledEntities.push({
        id: entityPlan.id,
        label: entityPlan.name,
        category: entityPlan.category,
        geometry,
        transform: {
          position,
          rotation: toRotationVec3(geometry, plan, entityPlan, index),
          scale: toScaleVec3(entityPlan, geometry, plan),
        },
        material: toMaterial(entityPlan.materialSuggestion),
        interactive: entityPlan.interactive,
        description: entityPlan.description,
        metadata,
      });
    });

    if (errors.length > 0) {
      return {
        ok: false,
        errors,
        warnings,
      };
    }

    const nowIso = clock().toISOString();
    const graphId = toSafeId("graph", seed, plan.subjectCategory.slice(0, 12));
    const rootWorldId = toSafeId("world", seed, "root");
    const boundingRadius = computeBoundingRadius(compiledEntities);

    const worlds: WorldSpec[] = [];
    const portals: PortalEdge[] = [];

    const buildRootWorld = (): WorldSpec => ({
      schemaVersion: 1,
      id: rootWorldId,
      title: plan.worldTitle,
      summary: plan.worldDescription,
      sourceQuestion: plan.originalQuestion,
      seed,
      themeTags: Array.from(
        new Set([
          plan.subjectCategory,
          plan.layoutStrategy,
          plan.atmosphereMood,
          plan.disclosure.isIllustrative ? "illustrative" : "factual",
          "planned",
        ]),
      ).slice(0, WORLD_LIMITS.MAX_THEME_TAGS),
      environment: buildEnvironmentFromMood(plan.atmosphereMood, {
        backgroundColor: plan.colorPalette.background,
        fogColor: plan.colorPalette.fog,
      }),
      camera: {
        position: clampVec3([
          boundingRadius * 0.32,
          Math.max(6.2, boundingRadius * 0.56),
          Math.max(15, boundingRadius * 1.65),
        ]),
        target: [0, plan.layoutStrategy === "branching" ? 0.8 : 0.4, 0],
        fov: 48,
      },
      entities: compiledEntities,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    const maxCompanionWorlds = Math.max(1, Math.min(3, options.maxCompanionWorlds ?? 3));
    const portalsToCompile = includeCompanionWorld
      ? plan.portalSuggestions.slice(0, maxCompanionWorlds)
      : [];

    const companionWorlds: WorldSpec[] = [];

    for (let pIdx = 0; pIdx < portalsToCompile.length; pIdx += 1) {
      const suggestion = portalsToCompile[pIdx];
      if (!suggestion) continue;

      if (compiledEntities.length >= WORLD_LIMITS.MAX_ENTITIES_PER_WORLD) {
        warnings.push({
          code: "COMPANION_SKIPPED",
          message: `Companion portal "${suggestion.label}" skipped because primary world reached entity limit.`,
        });
        break;
      }

      const anchorId = `portal-${suggestion.id}`.slice(0, 64).replace(/-+$/g, "");
      const uniqueAnchorId = compiledEntities.some((e) => e.id === anchorId)
        ? `${anchorId}-${pIdx + 1}`.slice(0, 64)
        : anchorId;
      const angle = pIdx === 0 ? 0.14 : -0.45 + pIdx * 0.72;
      const anchorRadius = Math.min(boundingRadius + 1.8, WORLD_LIMITS.MAX_WORLD_BOUND - 10);
      const anchorPos: Vec3 = [
        roundCoord(Math.cos(angle) * anchorRadius),
        1.8,
        roundCoord(Math.sin(angle) * anchorRadius + (pIdx === 0 ? 0.8 : 0)),
      ];

      compiledEntities.push({
        id: uniqueAnchorId,
        label: suggestion.label,
        category: "portal-anchor",
        geometry: "torus",
        transform: {
          position: anchorPos,
          rotation: [0, roundCoord(-angle - Math.PI * 0.25), 0],
          scale: [1.4, 1.4, 1.4],
        },
        material: {
          color: suggestion.color,
          emissive: suggestion.color,
          emissiveIntensity: 1.0,
          metalness: 0.45,
          roughness: 0.25,
          opacity: 1,
          wireframe: false,
        },
        interactive: true,
        description: suggestion.summary,
        metadata: {
          classification: "Portal Anchor",
          epistemicStatus: "proposed-visual",
          targetConcept: safeMetaString(suggestion.targetConcept, warnings, uniqueAnchorId),
        },
      });

      const companionSeed = (seed + 7919 * (pIdx + 1)) >>> 0;
      const linkedWorldId = toSafeId(
        "world",
        companionSeed,
        pIdx === 0 ? "companion" : `companion-${pIdx + 1}`,
      );
      portals.push({
        id: toSafeId("portal", seed, String(pIdx + 1).padStart(2, "0")),
        sourceWorldId: rootWorldId,
        targetWorldId: linkedWorldId,
        sourceEntityId: uniqueAnchorId,
        targetSpawnPosition: [0, 2, 11],
        label: suggestion.label,
        relationship: suggestion.relationship,
        bidirectional: true,
        transition: suggestion.transition,
        color: suggestion.color,
      });

      const companionConcepts = plan.relatedConcepts.slice(0, 5);
      const companionPositions = generateRingPositions({
        count: Math.max(1, companionConcepts.length),
        radius: 6.2,
        seed: `companion:${companionSeed}`,
        baseY: 0.6,
        yJitter: 0.5,
      });

      const companionEntities: WorldEntity[] = companionConcepts.map((concept, idx) => ({
        id: `concept-${idx + 1}`,
        label: concept.slice(0, WORLD_LIMITS.MAX_LABEL_LENGTH),
        category: idx === 0 ? "landmark" : "artifact",
        geometry: idx === 0 ? "dodecahedron" : idx % 2 === 0 ? "icosahedron" : "octahedron",
        transform: {
          position: companionPositions[idx] ?? [0, 0.6, 0],
          rotation: [0, roundCoord(idx * 0.4), 0],
          scale: idx === 0 ? [1.6, 1.6, 1.6] : [1.05, 1.05, 1.05],
        },
        material: {
          color: idx === 0 ? plan.colorPalette.primary : suggestion.color,
          emissive: idx === 0 ? plan.colorPalette.primary : undefined,
          emissiveIntensity: idx === 0 ? 0.35 : 0,
          metalness: 0.25,
          roughness: 0.5,
          opacity: 1,
          wireframe: false,
        },
        interactive: true,
        description: `Related concept placeholder linked to ${plan.mainSubject}.`,
        metadata: {
          classification: "Related Concept",
          epistemicStatus: "proposed-visual",
          illustrative: true,
        },
      }));

      if (companionEntities.length === 0) {
        companionEntities.push({
          id: "companion-overview",
          label: suggestion.targetConcept,
          category: "landmark",
          geometry: "icosahedron",
          transform: { position: [0, 0.6, 0], rotation: [0, 0, 0], scale: [1.6, 1.6, 1.6] },
          material: {
            color: suggestion.color,
            emissive: suggestion.color,
            emissiveIntensity: 0.3,
            metalness: 0.2,
            roughness: 0.5,
            opacity: 1,
            wireframe: false,
          },
          interactive: true,
          description: suggestion.summary,
          metadata: {
            classification: "Companion Context",
            epistemicStatus: "illustrative-model",
            illustrative: true,
          },
        });
      }

      companionWorlds.push({
        schemaVersion: 1,
        id: linkedWorldId,
        title: suggestion.label,
        summary: suggestion.summary,
        sourceQuestion: plan.originalQuestion,
        seed: companionSeed,
        themeTags: [plan.subjectCategory, "companion", "illustrative"],
        environment: buildEnvironmentFromMood(suggestion.targetMood),
        camera: {
          position: [0, 6.4, 15.5],
          target: [0, 0.5, 0],
          fov: 48,
        },
        entities: companionEntities,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }

    worlds.push(buildRootWorld(), ...companionWorlds);

    const candidateGraph = {
      schemaVersion: 1 as const,
      id: graphId,
      rootWorldId,
      title: plan.worldTitle,
      worlds,
      portals,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const parsedGraph = WorldGraphSchema.safeParse(candidateGraph);
    if (!parsedGraph.success) {
      return {
        ok: false,
        errors: parsedGraph.error.issues.map((issue) => ({
          code: "COMPILATION_FAILED",
          path: issue.path.join("."),
          message: issue.message,
        })),
        warnings,
      };
    }

    const integrity = validateWorldGraphIntegrity(parsedGraph.data, {
      treatOrphansAsErrors: true,
    });
    if (!integrity.valid) {
      return {
        ok: false,
        errors: integrity.issues
          .filter((issue) => issue.severity === "error")
          .map((issue) => ({
            code: "COMPILATION_FAILED",
            path: issue.path,
            message: issue.message,
          })),
        warnings,
      };
    }

    for (const issue of integrity.issues) {
      if (issue.code === "CYCLE_DETECTED") {
        warnings.push({ code: "CYCLE_WARNING", message: issue.message });
      }
    }

    const graph: WorldGraph = parsedGraph.data;
    return {
      ok: true,
      graph,
      warnings,
      metrics: {
        worldCount: graph.worlds.length,
        entityCount: graph.worlds.reduce((sum, world) => sum + world.entities.length, 0),
        portalCount: graph.portals.length,
        relationshipCount: plan.relationships.length,
      },
    };
  }
}
