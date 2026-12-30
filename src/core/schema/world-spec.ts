import { z } from "zod";
import {
  HexColorSchema,
  IsoTimestampSchema,
  PositionVec3Schema,
  WORLD_LIMITS,
  WorldIdSchema,
} from "./primitives";
import { WorldEntitySchema } from "./world-entity";

export const AtmosphereMoodSchema = z.enum(["dawn", "daylight", "dusk", "night", "cosmic", "mist"]);

export const WorldEnvironmentSchema = z
  .strictObject({
    mood: AtmosphereMoodSchema,
    backgroundColor: HexColorSchema,
    fogColor: HexColorSchema,
    fogNear: z.number().finite().min(0).max(WORLD_LIMITS.MAX_WORLD_BOUND),
    fogFar: z
      .number()
      .finite()
      .min(1)
      .max(WORLD_LIMITS.MAX_WORLD_BOUND * 4),
    ambientIntensity: z.number().finite().min(0).max(3).default(0.45),
    keyLightColor: HexColorSchema,
    keyLightIntensity: z.number().finite().min(0).max(10).default(1.4),
  })
  .refine((env) => env.fogFar > env.fogNear, {
    message: "fogFar must be greater than fogNear.",
    path: ["fogFar"],
  });

export const WorldCameraPresetSchema = z.strictObject({
  position: PositionVec3Schema,
  target: PositionVec3Schema,
  fov: z.number().finite().min(25).max(90).default(50),
});

export const WorldSpecSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    id: WorldIdSchema,
    title: z.string().trim().min(1).max(WORLD_LIMITS.MAX_LABEL_LENGTH),
    summary: z.string().trim().min(1).max(WORLD_LIMITS.MAX_DESCRIPTION_LENGTH),
    sourceQuestion: z.string().trim().min(3).max(WORLD_LIMITS.MAX_PROMPT_LENGTH),
    seed: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
    themeTags: z
      .array(z.string().trim().min(1).max(40))
      .max(WORLD_LIMITS.MAX_THEME_TAGS)
      .default([]),
    environment: WorldEnvironmentSchema,
    camera: WorldCameraPresetSchema,
    entities: z.array(WorldEntitySchema).min(1).max(WORLD_LIMITS.MAX_ENTITIES_PER_WORLD),
    createdAt: IsoTimestampSchema,
    updatedAt: IsoTimestampSchema,
  })
  .superRefine((world, ctx) => {
    const seen = new Set<string>();
    world.entities.forEach((entity, index) => {
      if (seen.has(entity.id)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate entity id "${entity.id}" in world "${world.id}".`,
          path: ["entities", index, "id"],
        });
      }
      seen.add(entity.id);
    });
  });

export type AtmosphereMood = z.infer<typeof AtmosphereMoodSchema>;
export type WorldEnvironment = z.infer<typeof WorldEnvironmentSchema>;
export type WorldCameraPreset = z.infer<typeof WorldCameraPresetSchema>;
export type WorldSpec = z.infer<typeof WorldSpecSchema>;
