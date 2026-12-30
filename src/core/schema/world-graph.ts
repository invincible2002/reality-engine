import { z } from "zod";
import { PortalEdgeSchema } from "./portal-edge";
import { GraphIdSchema, IsoTimestampSchema, WORLD_LIMITS, WorldIdSchema } from "./primitives";
import { WorldSpecSchema } from "./world-spec";

export const WorldGraphSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    id: GraphIdSchema,
    rootWorldId: WorldIdSchema,
    title: z.string().trim().min(1).max(WORLD_LIMITS.MAX_LABEL_LENGTH),
    worlds: z.array(WorldSpecSchema).min(1).max(WORLD_LIMITS.MAX_WORLDS_PER_GRAPH),
    portals: z.array(PortalEdgeSchema).max(WORLD_LIMITS.MAX_PORTALS_PER_GRAPH).default([]),
    createdAt: IsoTimestampSchema,
    updatedAt: IsoTimestampSchema,
  })
  .superRefine((graph, ctx) => {
    const worldEntities = new Map<string, Set<string>>();

    graph.worlds.forEach((world, index) => {
      if (worldEntities.has(world.id)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate world id "${world.id}" in graph "${graph.id}".`,
          path: ["worlds", index, "id"],
        });
        return;
      }
      worldEntities.set(world.id, new Set(world.entities.map((entity) => entity.id)));
    });

    if (!worldEntities.has(graph.rootWorldId)) {
      ctx.addIssue({
        code: "custom",
        message: `rootWorldId "${graph.rootWorldId}" does not exist in graph worlds.`,
        path: ["rootWorldId"],
      });
    }

    const portalIds = new Set<string>();
    graph.portals.forEach((portal, index) => {
      if (portalIds.has(portal.id)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate portal id "${portal.id}" in graph "${graph.id}".`,
          path: ["portals", index, "id"],
        });
      }
      portalIds.add(portal.id);

      const sourceEntities = worldEntities.get(portal.sourceWorldId);
      if (!sourceEntities) {
        ctx.addIssue({
          code: "custom",
          message: `Portal sourceWorldId "${portal.sourceWorldId}" does not exist in graph worlds.`,
          path: ["portals", index, "sourceWorldId"],
        });
      } else if (portal.sourceEntityId && !sourceEntities.has(portal.sourceEntityId)) {
        ctx.addIssue({
          code: "custom",
          message: `Portal sourceEntityId "${portal.sourceEntityId}" does not exist in world "${portal.sourceWorldId}".`,
          path: ["portals", index, "sourceEntityId"],
        });
      }

      if (!worldEntities.has(portal.targetWorldId)) {
        ctx.addIssue({
          code: "custom",
          message: `Portal targetWorldId "${portal.targetWorldId}" does not exist in graph worlds.`,
          path: ["portals", index, "targetWorldId"],
        });
      }
    });
  });

export type WorldGraph = z.infer<typeof WorldGraphSchema>;
