export {
  detectCycles,
  detectOrphanedWorlds,
  validatePortalEdge,
  validateWorldGraphIntegrity,
} from "./integrity";

export {
  buildWorldLineageMap,
  findWorldPath,
  getChildWorlds,
  getIncomingPortals,
  getOutgoingPortals,
  getParentWorld,
  getRelatedWorlds,
  getWorldBreadcrumbs,
  getWorldById,
  getWorldEntityById,
  traverseWorldGraph,
} from "./traversal";

export type {
  GraphIntegrityReport,
  GraphIssue,
  GraphIssueCode,
  GraphIssueSeverity,
  ResolvedPortalConnection,
  WorldLineage,
} from "./types";
