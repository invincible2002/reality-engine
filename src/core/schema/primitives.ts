import { z } from "zod";

export const WORLD_LIMITS = {
  MAX_ENTITIES_PER_WORLD: 200,
  MAX_WORLDS_PER_GRAPH: 50,
  MAX_PORTALS_PER_GRAPH: 200,
  MAX_WORLD_BOUND: 500,
  MIN_ENTITY_SCALE: 0.05,
  MAX_ENTITY_SCALE: 50,
  MAX_PROMPT_LENGTH: 1000,
  MAX_LABEL_LENGTH: 120,
  MAX_DESCRIPTION_LENGTH: 2000,
  MAX_THEME_TAGS: 10,
  MAX_METADATA_KEYS: 20,
} as const;

const IDENTIFIER_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export const IdentifierSchema = z
  .string()
  .trim()
  .regex(
    IDENTIFIER_PATTERN,
    "Identifier must start with an alphanumeric character and contain only letters, numbers, underscores, or hyphens (max 64 chars).",
  );

export const WorldIdSchema = IdentifierSchema;
export const EntityIdSchema = IdentifierSchema;
export const PortalIdSchema = IdentifierSchema;
export const GraphIdSchema = IdentifierSchema;
export const JobIdSchema = IdentifierSchema;

export const IsoTimestampSchema = z.iso.datetime({ offset: true });

export const HexColorSchema = z
  .string()
  .trim()
  .regex(HEX_COLOR_PATTERN, "Color must be a 6-digit hex value like #1a2b3c.");

export const Vec3Schema = z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]);

export const PositionVec3Schema = z.tuple([
  z.number().finite().min(-WORLD_LIMITS.MAX_WORLD_BOUND).max(WORLD_LIMITS.MAX_WORLD_BOUND),
  z.number().finite().min(-WORLD_LIMITS.MAX_WORLD_BOUND).max(WORLD_LIMITS.MAX_WORLD_BOUND),
  z.number().finite().min(-WORLD_LIMITS.MAX_WORLD_BOUND).max(WORLD_LIMITS.MAX_WORLD_BOUND),
]);

export const ScaleVec3Schema = z.tuple([
  z.number().finite().min(WORLD_LIMITS.MIN_ENTITY_SCALE).max(WORLD_LIMITS.MAX_ENTITY_SCALE),
  z.number().finite().min(WORLD_LIMITS.MIN_ENTITY_SCALE).max(WORLD_LIMITS.MAX_ENTITY_SCALE),
  z.number().finite().min(WORLD_LIMITS.MIN_ENTITY_SCALE).max(WORLD_LIMITS.MAX_ENTITY_SCALE),
]);

export const MetadataValueSchema = z.union([z.string().max(256), z.number().finite(), z.boolean()]);

export type Vec3 = z.infer<typeof Vec3Schema>;
export type MetadataValue = z.infer<typeof MetadataValueSchema>;
