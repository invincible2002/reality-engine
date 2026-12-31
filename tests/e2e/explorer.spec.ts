import fs from "node:fs";
import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import * as THREE from "three";
import { DEMO_WORLD_GRAPH } from "../../src/core/worlds";
import type { WorldSpec } from "../../src/core/schema";

const SCREENSHOT_DIR = path.resolve(process.cwd(), "test-results/screenshots");

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

function getWorld(worldId: string): WorldSpec {
  const world = DEMO_WORLD_GRAPH.worlds.find((w) => w.id === worldId);
  if (!world) {
    throw new Error(`Missing world "${worldId}" in DEMO_WORLD_GRAPH`);
  }
  return world;
}

async function projectWorldPoint(
  canvas: Locator,
  world: WorldSpec,
  point: readonly [number, number, number],
): Promise<{ x: number; y: number }> {
  const box = await canvas.boundingBox();
  if (!box) {
    throw new Error("Canvas bounding box unavailable");
  }

  const camera = new THREE.PerspectiveCamera(world.camera.fov, box.width / box.height, 0.1, 400);
  camera.position.set(...world.camera.position);
  camera.lookAt(...world.camera.target);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();

  const ndc = new THREE.Vector3(...point).project(camera);
  return {
    x: box.x + ((ndc.x + 1) / 2) * box.width,
    y: box.y + ((-ndc.y + 1) / 2) * box.height,
  };
}

async function waitFrames(page: Page, count = 4): Promise<void> {
  await page.evaluate(async (n) => {
    for (let i = 0; i < n; i += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  }, count);
}

test("real 3D pointer selection, orbit drag guard, raycast portal travel, and multi-world inspection", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });

  const originWorld = getWorld("origin-world");
  const cosmicWorld = getWorld("cosmic-world");
  const microWorld = getWorld("micro-world");

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/explore/origin-world");

  await expect(page.getByTestId("active-world-title")).toHaveText("THE ORIGIN WORLD");
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible({ timeout: 20_000 });
  await waitFrames(page, 6);

  // Pause motion first so every raycast target sits at its exact deterministic schema position
  await page.getByRole("button", { name: "Pause scene motion" }).click();
  await expect(page.getByRole("button", { name: "Play scene motion" })).toBeVisible();
  await waitFrames(page, 4);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "origin-world.png") });

  // 1. Real 3D click on Nexus Core
  const nexusCore = originWorld.entities.find((e) => e.id === "origin-nexus-core")!;
  const nexusPt = await projectWorldPoint(canvas, originWorld, nexusCore.transform.position);
  await page.mouse.click(nexusPt.x, nexusPt.y);

  const inspector = page.getByTestId("object-inspector");
  await expect(inspector).toBeVisible({ timeout: 8_000 });
  await expect(inspector.getByRole("heading", { name: "Nexus Core" })).toBeVisible();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "origin-selected.png") });

  // 2. Dragging to orbit starting over Nexus Core must not clear or break selection
  const beforeDragTitle = await inspector.getByRole("heading").textContent();
  await page.mouse.move(nexusPt.x, nexusPt.y);
  await page.mouse.down();
  await page.mouse.move(nexusPt.x + 85, nexusPt.y + 30, { steps: 5 });
  await page.mouse.up();
  await waitFrames(page, 4);
  await expect(inspector).toBeVisible();
  expect(await inspector.getByRole("heading").textContent()).toBe(beforeDragTitle);

  // Reset camera cleanly with R hotkey before next deterministic click
  await page.keyboard.press("r");
  await waitFrames(page, 4);

  // 3. Real 3D click on a SECOND object (Chronos Spire) updates the inspector
  const spire = originWorld.entities.find((e) => e.id === "origin-monolith-time")!;
  const spirePt = await projectWorldPoint(canvas, originWorld, spire.transform.position);
  await page.mouse.click(spirePt.x, spirePt.y);
  await expect(inspector.getByRole("heading", { name: "Chronos Spire" })).toBeVisible({
    timeout: 8_000,
  });

  // 4. Clicking empty sky clears selection
  await page.mouse.click(120, 320);
  await expect(inspector).toBeHidden({ timeout: 6_000 });

  // 5. Real 3D click directly on the Cosmic World portal aperture travels to Cosmic World
  const cosmicPortalAnchor = originWorld.entities.find((e) => e.id === "origin-portal-cosmic")!;
  const cosmicPortalPt = await projectWorldPoint(
    canvas,
    originWorld,
    cosmicPortalAnchor.transform.position,
  );
  await page.mouse.click(cosmicPortalPt.x, cosmicPortalPt.y);

  await expect(page).toHaveURL(/\/explore\/cosmic-world/, { timeout: 10_000 });
  await expect(page.getByTestId("active-world-title")).toHaveText("COSMIC WORLD");
  await expect(inspector).toBeHidden();
  await waitFrames(page, 6);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "cosmic-world.png") });

  // 6. Real 3D click on Helion (Central Star) in Cosmic World
  const star = cosmicWorld.entities.find((e) => e.id === "cosmic-star-helion")!;
  const starPt = await projectWorldPoint(canvas, cosmicWorld, star.transform.position);
  await page.mouse.click(starPt.x, starPt.y);
  await expect(inspector.getByRole("heading", { name: "Helion (Central Star)" })).toBeVisible({
    timeout: 8_000,
  });
  await expect(inspector).toContainText("not to astronomical scale");

  // 7. Real 3D click on Aurelia (Ringed Giant) updates inspector
  const aurelia = cosmicWorld.entities.find((e) => e.id === "cosmic-planet-aurelia")!;
  const aureliaPt = await projectWorldPoint(canvas, cosmicWorld, aurelia.transform.position);
  await page.mouse.click(aureliaPt.x, aureliaPt.y);
  await expect(inspector.getByRole("heading", { name: "Aurelia (Ringed Giant)" })).toBeVisible({
    timeout: 8_000,
  });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "cosmic-selected.png") });

  // 8. Navigate Cosmic -> Origin via Portals HUD drawer (confirm no stale selection)
  await page.getByRole("button", { name: "Portals" }).click();
  await expect(inspector).toBeHidden();
  await page
    .getByTestId("portal-drawer")
    .getByRole("button", { name: /The Origin World/i })
    .click();
  await expect(page).toHaveURL(/\/explore\/origin-world/, { timeout: 10_000 });
  await expect(page.getByTestId("active-world-title")).toHaveText("THE ORIGIN WORLD");
  await expect(inspector).toBeHidden();

  // 9. Navigate Origin -> Micro World
  await page.getByRole("button", { name: "Portals" }).click();
  await page
    .getByTestId("portal-drawer")
    .getByRole("button", { name: /Micro World/i })
    .click();
  await expect(page).toHaveURL(/\/explore\/micro-world/, { timeout: 10_000 });
  await expect(page.getByTestId("active-world-title")).toHaveText("MICRO WORLD");
  await waitFrames(page, 6);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "micro-world.png") });

  // 10. Real 3D click on Nucleus-Inspired Core THROUGH the translucent lipid membrane
  const nucleus = microWorld.entities.find((e) => e.id === "micro-nucleus")!;
  const nucleusPt = await projectWorldPoint(canvas, microWorld, nucleus.transform.position);
  await page.mouse.click(nucleusPt.x, nucleusPt.y);
  await expect(inspector.getByRole("heading", { name: "Nucleus-Inspired Core" })).toBeVisible({
    timeout: 8_000,
  });
  await expect(inspector).toContainText("not an exact biological model");
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "micro-selected.png") });

  // 11. Real 3D click on Mitochondrion-Inspired Capsule A updates inspector
  const mito = microWorld.entities.find((e) => e.id === "micro-mitochondrion-east")!;
  const mitoPt = await projectWorldPoint(canvas, microWorld, mito.transform.position);
  await page.mouse.click(mitoPt.x, mitoPt.y);
  await expect(
    inspector.getByRole("heading", { name: "Mitochondrion-Inspired Capsule A" }),
  ).toBeVisible({ timeout: 8_000 });

  // Escape closes inspector
  await page.keyboard.press("Escape");
  await expect(inspector).toBeHidden();

  // 12. Resume motion and verify repeated animated portal travel + browser Back/Forward
  await page.getByRole("button", { name: "Play scene motion" }).click();
  await page.getByRole("button", { name: "Portals" }).click();
  await page
    .getByTestId("portal-drawer")
    .getByRole("button", { name: /The Origin World/i })
    .click();
  await expect(page).toHaveURL(/\/explore\/origin-world/, { timeout: 10_000 });

  await page.getByRole("button", { name: "Portals" }).click();
  await page
    .getByTestId("portal-drawer")
    .getByRole("button", { name: /Cosmic World/i })
    .click();
  await expect(page).toHaveURL(/\/explore\/cosmic-world/, { timeout: 10_000 });

  await page.goBack();
  await expect(page).toHaveURL(/\/explore\/origin-world/, { timeout: 10_000 });
  await expect(page.getByTestId("active-world-title")).toHaveText("THE ORIGIN WORLD");

  await page.goForward();
  await expect(page).toHaveURL(/\/explore\/cosmic-world/, { timeout: 10_000 });
  await expect(page.getByTestId("active-world-title")).toHaveText("COSMIC WORLD");

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("direct URL loads, invalid world handling, and reduced-motion navigation", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/explore/cosmic-world");
  await expect(page.getByTestId("active-world-title")).toHaveText("COSMIC WORLD");
  await expect(page.locator("canvas")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: "Play scene motion" })).toBeDisabled();

  // Portal transition snaps immediately under reduced motion
  await page.getByRole("button", { name: "Portals" }).click();
  await page
    .getByTestId("portal-drawer")
    .getByRole("button", { name: /The Origin World/i })
    .click();
  await expect(page).toHaveURL(/\/explore\/origin-world/, { timeout: 5_000 });

  await page.goto("/explore/micro-world");
  await expect(page.getByTestId("active-world-title")).toHaveText("MICRO WORLD");

  await page.goto("/explore/does-not-exist");
  await expect(page.getByRole("heading", { name: "Unknown World Identifier" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Enter The Origin World/i })).toBeVisible();
});

test("WebGL context loss recovers cleanly and WebGL unavailable shows interactive fallback", async ({
  browser,
}) => {
  // 1. Live WebGL context loss + restore
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/explore/origin-world");
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible({ timeout: 20_000 });
  await expect(
    page.locator('[data-testid="reality-canvas-container"][data-webgl-ready="true"]'),
  ).toBeAttached({
    timeout: 20_000,
  });

  await page.evaluate(() => {
    const el = document.querySelector("canvas");
    el?.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
  });
  await expect(page.getByTestId("webgl-fallback")).toBeVisible();

  await page.evaluate(() => {
    const el = document.querySelector("canvas");
    el?.dispatchEvent(new Event("webglcontextrestored"));
  });
  await expect(page.locator("canvas")).toBeVisible({ timeout: 10_000 });
  await context.close();

  // 2. WebGL unavailable fallback mode
  const noGlContext = await browser.newContext();
  const noGlPage = await noGlContext.newPage();
  await noGlPage.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      contextId: string,
      ...args: unknown[]
    ): RenderingContext | null {
      if (contextId === "webgl" || contextId === "webgl2" || contextId === "experimental-webgl") {
        return null;
      }
      return (original as (...a: unknown[]) => RenderingContext | null).call(
        this,
        contextId,
        ...args,
      );
    } as typeof HTMLCanvasElement.prototype.getContext;
  });

  await noGlPage.goto("/explore/origin-world");
  const fallback = noGlPage.getByTestId("webgl-fallback");
  await expect(fallback).toBeVisible();
  await fallback.getByRole("button", { name: "Nexus Core" }).click();
  await expect(noGlPage.getByTestId("object-inspector")).toBeVisible();
  await fallback.getByRole("button", { name: "Cosmic World ↗" }).click();
  await expect(noGlPage).toHaveURL(/\/explore\/cosmic-world/, { timeout: 10_000 });
  await noGlContext.close();
});

test("responsive viewports render cleanly without horizontal overflow or overlapping drawers", async ({
  page,
}) => {
  const viewports = [
    { name: "desktop-1920", width: 1920, height: 1080 },
    { name: "laptop-1366", width: 1366, height: 768 },
    { name: "tablet-768", width: 768, height: 1024 },
    { name: "mobile-390", width: 390, height: 844 },
  ];

  await page.goto("/explore/origin-world");
  await expect(page.locator("canvas")).toBeVisible({ timeout: 20_000 });

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await waitFrames(page, 4);

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow, `horizontal overflow at ${vp.name}`).toBe(false);

    // Open inspector and verify it does not collide with header
    await page.getByRole("button", { name: "Objects" }).click();
    const listBox = await page.getByTestId("object-list-panel").boundingBox();
    const titleBox = await page.getByTestId("active-world-title").boundingBox();
    expect(listBox && titleBox).toBeTruthy();
    if (listBox && titleBox) {
      const overlaps =
        listBox.x < titleBox.x + titleBox.width &&
        listBox.x + listBox.width > titleBox.x &&
        listBox.y < titleBox.y + titleBox.height &&
        listBox.y + listBox.height > titleBox.y;
      expect(overlaps, `drawer overlaps title at ${vp.name}`).toBe(false);
    }

    await page.keyboard.press("Escape");
    await waitFrames(page, 3);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, `origin-${vp.name}.png`) });
  }
});
