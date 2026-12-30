import { z } from "zod";
import {
  EntityIdSchema,
  HexColorSchema,
  MetadataValueSchema,
  PositionVec3Schema,
  ScaleVec3Schema,
  Vec3Schema,
  WORLD_LIMITS,
} from "./primitives";

export const EntityGeometryKindSchema = z.enum([
  "box",
  "sphere",
  "cylinder",
  "cone",
  "torus",
  "torus-knot",
  "icosahedron",
  "octahedron",
  "dodecahedron",
  "capsule",
  "plane",
  "ring",
]);

export const EntityCategorySchema = z.enum([
  "structure",
  "terrain",
  "landmark",
  "artifact",
  "flora",
  "celestial",
  "portal-anchor",
]);

export const EntityMaterialSchema = z.strictObject({
  color: HexColorSchema,
  emissive: HexColorSchema.optional(),
  emissiveIntensity: z.number().finite().min(0).max(5).default(0),
  metalness: z.number().finite().min(0).max(1).default(0.1),
  roughness: z.number().finite().min(0).max(1).default(0.7),
  opacity: z.number().finite().min(0.05).max(1).default(1),
  wireframe: z.boolean().default(false),
});

export const EntityTransformSchema = z.strictObject({
  position: PositionVec3Schema,
  rotation: Vec3Schema.default([0, 0, 0]),
  scale: ScaleVec3Schema.default([1, 1, 1]),
});

export const WorldEntitySchema = z.strictObject({
  id: EntityIdSchema,
  label: z.string().trim().min(1).max(WORLD_LIMITS.MAX_LABEL_LENGTH),
  category: EntityCategorySchema,
  geometry: EntityGeometryKindSchema,
  transform: EntityTransformSchema,
  material: EntityMaterialSchema,
  interactive: z.boolean().default(false),
  description: z.string().trim().max(WORLD_LIMITS.MAX_DESCRIPTION_LENGTH).optional(),
  metadata: z
    .record(z.string().trim().min(1).max(64), MetadataValueSchema)
    .refine(
      (record) => Object.keys(record).length <= WORLD_LIMITS.MAX_METADATA_KEYS,
      `Metadata cannot exceed ${WORLD_LIMITS.MAX_METADATA_KEYS} keys.`,
    )
    .optional(),
});

export type EntityGeometryKind = z.infer<typeof EntityGeometryKindSchema>;
export type EntityCategory = z.infer<typeof EntityCategorySchema>;
export type EntityMaterial = z.infer<typeof EntityMaterialSchema>;
export type EntityTransform = z.infer<typeof EntityTransformSchema>;
export type WorldEntity = z.infer<typeof WorldEntitySchema>;
