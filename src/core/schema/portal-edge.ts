import { z } from "zod";
import {
  EntityIdSchema,
  HexColorSchema,
  PortalIdSchema,
  PositionVec3Schema,
  WORLD_LIMITS,
  WorldIdSchema,
} from "./primitives";

export const PortalTransitionKindSchema = z.enum(["warp", "fly-through", "fade", "instant"]);

export const PortalEdgeSchema = z
  .strictObject({
    id: PortalIdSchema,
    sourceWorldId: WorldIdSchema,
    targetWorldId: WorldIdSchema,
    sourceEntityId: EntityIdSchema.optional(),
    targetSpawnPosition: PositionVec3Schema.optional(),
    label: z.string().trim().min(1).max(WORLD_LIMITS.MAX_LABEL_LENGTH),
    relationship: z.string().trim().min(1).max(64),
    bidirectional: z.boolean().default(true),
    transition: PortalTransitionKindSchema.default("fly-through"),
    color: HexColorSchema.optional(),
  })
  .refine((edge) => edge.sourceWorldId !== edge.targetWorldId, {
    message: "Portal edge cannot connect a world to itself.",
    path: ["targetWorldId"],
  });

export type PortalTransitionKind = z.infer<typeof PortalTransitionKindSchema>;
export type PortalEdge = z.infer<typeof PortalEdgeSchema>;
