import type { PortalEdge, WorldSpec } from "@/core/schema";

export type GraphIssueCode =
  | "SCHEMA_INVALID"
  | "DUPLICATE_WORLD_ID"
  | "DUPLICATE_ENTITY_ID"
  | "DUPLICATE_PORTAL_ID"
  | "INVALID_ROOT_WORLD"
  | "PORTAL_SELF_LOOP"
  | "PORTAL_MISSING_SOURCE"
  | "PORTAL_MISSING_TARGET"
  | "PORTAL_MISSING_ANCHOR"
  | "ORPHANED_WORLD"
  | "CYCLE_DETECTED";

export type GraphIssueSeverity = "error" | "warning";

export interface GraphIssue {
  readonly code: GraphIssueCode;
  readonly severity: GraphIssueSeverity;
  readonly message: string;
  readonly path?: string;
  readonly worldId?: string;
  readonly portalId?: string;
}

export interface GraphIntegrityReport {
  readonly valid: boolean;
  readonly issues: GraphIssue[];
  readonly orphanedWorldIds: string[];
  readonly cycles: string[][];
}

export interface ResolvedPortalConnection {
  readonly portal: PortalEdge;
  readonly fromWorldId: string;
  readonly toWorldId: string;
  readonly direction: "forward" | "reverse";
  readonly anchorEntityId?: string;
  readonly targetWorld: WorldSpec;
}

export interface WorldLineage {
  readonly worldId: string;
  readonly parentWorldId: string | null;
  readonly childWorldIds: string[];
  readonly depth: number;
}
