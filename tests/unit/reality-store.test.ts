import { describe, expect, it } from "vitest";
import { COSMIC_WORLD_ID, DEMO_WORLD_GRAPH, MICRO_WORLD_ID, ORIGIN_WORLD_ID } from "@/core/worlds";
import { createRealityStore } from "@/store";

describe("RealityStore state management", () => {
  it("loads valid graphs and rejects invalid worlds/graphs cleanly", () => {
    const store = createRealityStore();
    expect(store.getState().loadWorldGraph({ bad: true })).toBe(false);
    expect(store.getState().worldGraph).toBeNull();
    expect(store.getState().lastError).toBeTruthy();

    expect(store.getState().loadWorldGraph(DEMO_WORLD_GRAPH, ORIGIN_WORLD_ID)).toBe(true);
    expect(store.getState().activeWorldId).toBe(ORIGIN_WORLD_ID);
    expect(store.getState().history).toEqual([ORIGIN_WORLD_ID]);
    expect(store.getState().setActiveWorld("does-not-exist")).toBe(false);
    expect(store.getState().activeWorldId).toBe(ORIGIN_WORLD_ID);
    expect(store.getState().lastError).toContain("does-not-exist");
  });

  it("handles entity selection, focus camera commands, and reset cleanly", () => {
    const store = createRealityStore();
    store.getState().loadWorldGraph(DEMO_WORLD_GRAPH, ORIGIN_WORLD_ID);

    store.getState().selectEntity("origin-nexus-core");
    expect(store.getState().selectedEntityId).toBe("origin-nexus-core");
    expect(store.getState().inspectorOpen).toBe(true);

    // Unknown entity id is safely ignored
    store.getState().selectEntity("non-existent-entity");
    expect(store.getState().selectedEntityId).toBe("origin-nexus-core");

    const originWorld = DEMO_WORLD_GRAPH.worlds.find((w) => w.id === ORIGIN_WORLD_ID);
    const nexusCore = originWorld?.entities.find((e) => e.id === "origin-nexus-core");
    store.getState().focusSelectedEntity();
    expect(store.getState().cameraCommand?.kind).toBe("focus-entity");
    expect(store.getState().cameraCommand?.target).toEqual(nexusCore?.transform.position);

    store.getState().resetSelection();
    expect(store.getState().selectedEntityId).toBeNull();
    expect(store.getState().inspectorOpen).toBe(false);

    store.getState().resetCamera();
    expect(store.getState().cameraCommand?.kind).toBe("reset");
  });

  it("travels through validated portals in both animated and reduced-motion modes", () => {
    const store = createRealityStore();
    store.getState().loadWorldGraph(DEMO_WORLD_GRAPH, ORIGIN_WORLD_ID);

    // Unreachable portal from origin
    expect(store.getState().travelThroughPortal("portal-cosmic-to-origin")).toBe(false);
    expect(store.getState().activeWorldId).toBe(ORIGIN_WORLD_ID);

    // Animated two-phase transition
    expect(store.getState().travelThroughPortal("portal-origin-to-cosmic")).toBe(true);
    expect(store.getState().activeTransition?.phase).toBe("exiting");
    expect(store.getState().activeWorldId).toBe(ORIGIN_WORLD_ID);

    store.getState().completePortalTransition();
    expect(store.getState().activeWorldId).toBe(COSMIC_WORLD_ID);
    expect(store.getState().activeTransition?.phase).toBe("entering");

    store.getState().completePortalTransition();
    expect(store.getState().activeTransition).toBeNull();

    // Instant transition under reducedMotion
    store.getState().setReducedMotion(true);
    expect(store.getState().travelThroughPortal("portal-cosmic-to-origin")).toBe(true);
    expect(store.getState().activeWorldId).toBe(ORIGIN_WORLD_ID);
    expect(store.getState().travelThroughPortal("portal-origin-to-micro")).toBe(true);
    expect(store.getState().activeWorldId).toBe(MICRO_WORLD_ID);

    // Back / forward consistency
    expect(store.getState().navigateBack()).toBe(ORIGIN_WORLD_ID);
    expect(store.getState().navigateBack()).toBe(COSMIC_WORLD_ID);
    expect(store.getState().navigateForward()).toBe(ORIGIN_WORLD_ID);
  });

  it("keeps drawer toggles mutually exclusive and updates motion/quality flags", () => {
    const store = createRealityStore();
    store.getState().loadWorldGraph(DEMO_WORLD_GRAPH, ORIGIN_WORLD_ID);

    store.getState().setPortalDrawerOpen(true);
    expect(store.getState().portalDrawerOpen).toBe(true);
    store.getState().setObjectListOpen(true);
    expect(store.getState().objectListOpen).toBe(true);
    expect(store.getState().portalDrawerOpen).toBe(false);

    // Selecting an entity closes portal/object drawers so panels never stack
    store.getState().selectEntity("origin-nexus-core", { openInspector: true });
    expect(store.getState().inspectorOpen).toBe(true);
    expect(store.getState().objectListOpen).toBe(false);
    expect(store.getState().portalDrawerOpen).toBe(false);

    // Opening portal drawer collapses inspector without crashing
    store.getState().setPortalDrawerOpen(true);
    expect(store.getState().portalDrawerOpen).toBe(true);
    expect(store.getState().inspectorOpen).toBe(false);

    store.getState().setQualityTier("low");
    expect(store.getState().qualityTier).toBe("low");
    store.getState().toggleMotionPaused();
    expect(store.getState().motionPaused).toBe(true);
  });

  it("snaps camera immediately on world switches and clears stale selection", () => {
    const store = createRealityStore();
    store.getState().loadWorldGraph(DEMO_WORLD_GRAPH, ORIGIN_WORLD_ID);
    expect(store.getState().cameraCommand?.immediate).toBe(true);

    store.getState().resetCamera();
    expect(store.getState().cameraCommand?.immediate).toBeUndefined();

    store.getState().selectEntity("origin-nexus-core");
    store.getState().focusSelectedEntity();
    expect(store.getState().cameraCommand?.immediate).toBeUndefined();

    store.getState().travelThroughPortal("portal-origin-to-cosmic");
    store.getState().completePortalTransition();
    expect(store.getState().activeWorldId).toBe(COSMIC_WORLD_ID);
    expect(store.getState().selectedEntityId).toBeNull();
    expect(store.getState().inspectorOpen).toBe(false);
    expect(store.getState().cameraCommand?.immediate).toBe(true);

    store.getState().selectEntity("cosmic-star-helion");
    store.getState().navigateBack();
    expect(store.getState().activeWorldId).toBe(ORIGIN_WORLD_ID);
    expect(store.getState().selectedEntityId).toBeNull();
    expect(store.getState().cameraCommand?.immediate).toBe(true);
  });
});
