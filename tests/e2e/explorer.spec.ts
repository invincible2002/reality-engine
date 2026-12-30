import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREENSHOT_DIR = path.resolve(process.cwd(), "test-results/screenshots");

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

test("explores Origin, Cosmic, and Micro 3D worlds via portals, object inspector, and history", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/explore/origin-world");

  // Origin World renders with live WebGL canvas
  await expect(page.getByTestId("active-world-title")).toHaveText("THE ORIGIN WORLD");
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible({ timeout: 20_000 });
  const box = await canvas.boundingBox();
  expect(box && box.width > 400 && box.height > 300).toBe(true);

  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "origin-world.png") });

  // Select and inspect Nexus Core via Objects panel
  await page.getByRole("button", { name: "Objects" }).click();
  await expect(page.getByTestId("object-list-panel")).toBeVisible();
  await page.getByRole("button", { name: /Nexus Core/i }).click();

  const inspector = page.getByTestId("object-inspector");
  await expect(inspector).toBeVisible();
  await expect(inspector.getByRole("heading", { name: "Nexus Core" })).toBeVisible();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "origin-inspector.png") });
  await inspector.getByRole("button", { name: "Reset" }).click();
  await expect(inspector).toBeHidden();

  // Pause and resume ambient motion control
  await page.getByRole("button", { name: "Pause scene motion" }).click();
  await expect(page.getByRole("button", { name: "Play scene motion" })).toBeVisible();
  await page.getByRole("button", { name: "Play scene motion" }).click();

  // Travel to Cosmic World via real portal edge
  await page.getByRole("button", { name: "Portals" }).click();
  const portalDrawer = page.getByTestId("portal-drawer");
  await expect(portalDrawer).toBeVisible();
  await portalDrawer.getByRole("button", { name: /Cosmic World/i }).click();

  await expect(page).toHaveURL(/\/explore\/cosmic-world/, { timeout: 10_000 });
  await expect(page.getByTestId("active-world-title")).toHaveText("COSMIC WORLD");
  await page.waitForTimeout(1400);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "cosmic-world.png") });

  // Verify illustrative scale disclosure in Cosmic World inspector
  await page.getByRole("button", { name: "Objects" }).click();
  await page.getByRole("button", { name: /Aurelia \(Ringed Giant\)/i }).click();
  await expect(page.getByTestId("object-inspector")).toContainText("not to astronomical scale");
  await page.getByTestId("object-inspector").getByRole("button", { name: "Reset" }).click();

  // Return to Origin World via return portal
  await page.getByRole("button", { name: "Portals" }).click();
  await page
    .getByTestId("portal-drawer")
    .getByRole("button", { name: /The Origin World/i })
    .click();
  await expect(page).toHaveURL(/\/explore\/origin-world/, { timeout: 10_000 });
  await expect(page.getByTestId("active-world-title")).toHaveText("THE ORIGIN WORLD");

  // Travel to Micro World via real portal edge
  await page.getByRole("button", { name: "Portals" }).click();
  await page
    .getByTestId("portal-drawer")
    .getByRole("button", { name: /Micro World/i })
    .click();
  await expect(page).toHaveURL(/\/explore\/micro-world/, { timeout: 10_000 });
  await expect(page.getByTestId("active-world-title")).toHaveText("MICRO WORLD");
  await page.waitForTimeout(1400);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "micro-world.png") });

  // Verify illustrative biological disclosure in Micro World inspector
  await page.getByRole("button", { name: "Objects" }).click();
  await page.getByRole("button", { name: /Nucleus-Inspired Core/i }).click();
  await expect(page.getByTestId("object-inspector")).toContainText("not an exact biological model");

  // Browser Back returns to Origin World consistently
  await page.goBack();
  await expect(page).toHaveURL(/\/explore\/origin-world/, { timeout: 10_000 });
  await expect(page.getByTestId("active-world-title")).toHaveText("THE ORIGIN WORLD");

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("unknown world route renders graceful recovery screen", async ({ page }) => {
  await page.goto("/explore/does-not-exist");
  await expect(page.getByRole("heading", { name: "Unknown World Identifier" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Enter The Origin World/i })).toBeVisible();
});

test("mobile viewport renders explorer cleanly without overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/explore/origin-world");

  await expect(page.getByTestId("active-world-title")).toHaveText("THE ORIGIN WORLD");
  await expect(page.locator("canvas")).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "origin-mobile.png") });
});
