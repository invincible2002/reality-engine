import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const SCREENSHOT_DIR = path.resolve(process.cwd(), "test-results/screenshots");

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

async function waitFrames(page: import("@playwright/test").Page, count = 4): Promise<void> {
  await page.evaluate(async (n) => {
    for (let i = 0; i < n; i += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  }, count);
}

test("prototype flow: landing hero, example prompt -> 5-stage mock generation -> live 3D generated world", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const hydrationWarnings: string[] = [];

  page.on("console", (msg) => {
    const text = msg.text();
    if (msg.type() === "error") consoleErrors.push(text);
    if (/hydrat/i.test(text)) hydrationWarnings.push(text);
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  // Verify hero visual renders (either live WebGL canvas or graceful SVG fallback)
  const heroVisual = page
    .getByTestId("hero-scene-canvas")
    .or(page.getByTestId("hero-scene-fallback"));
  await expect(heroVisual).toBeVisible({ timeout: 20_000 });
  await waitFrames(page, 6);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "landing-desktop.png"), fullPage: true });

  // Verify header navigation links exist
  const headerNav = page.getByRole("navigation", { name: "Primary" });
  await expect(headerNav.getByRole("link", { name: "Explore" })).toBeVisible();
  await expect(headerNav.getByRole("link", { name: "Discover" })).toBeVisible();
  await expect(headerNav.getByRole("link", { name: "How it works" })).toBeVisible();
  await expect(headerNav.getByRole("link", { name: "About" })).toBeVisible();
  await expect(headerNav.getByRole("link", { name: "Enter Experience" })).toBeVisible();

  // Click discovery example prompt -> navigates to /explore?q=... and starts mock generation
  await page.getByRole("link", { name: /Discover the structure of an atom\./i }).click();
  await expect(page).toHaveURL(/\/explore\?q=/, { timeout: 10_000 });
  await expect(page.getByTestId("generation-flow-panel")).toBeVisible({ timeout: 10_000 });

  // Capture either progress panel or completed result
  await expect(page.getByTestId("generation-result")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("generation-result")).toContainText("Inside an Atom");
  await expect(page.getByTestId("generation-flow-panel")).toContainText("Deterministic");
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "explore-result.png") });

  // Launch the generated 3D world right inside the existing Three.js engine
  await page.getByRole("button", { name: /Launch Interactive 3D World/i }).click();
  await expect(page).toHaveURL(/\/explore\/world-/, { timeout: 10_000 });
  await expect(page.getByTestId("active-world-title")).toContainText("Inside an Atom");
  await expect(page.locator("canvas")).toBeVisible({ timeout: 20_000 });
  await waitFrames(page, 6);

  // Open left World Navigation drawer and test Overview/Related Concepts + Objects
  await page.getByRole("button", { name: "Objects" }).click();
  const navPanel = page.getByTestId("object-list-panel");
  await expect(navPanel).toBeVisible();
  await navPanel.getByRole("tab", { name: "Overview" }).click();
  await expect(navPanel).toContainText("Related Concepts");
  await navPanel.getByRole("tab", { name: "Objects" }).click();
  await navPanel.getByRole("button", { name: /Central Nucleus/i }).click();

  // Inspector displays relationships from SemanticWorldPlan
  const inspector = page.getByTestId("object-inspector");
  await expect(inspector).toBeVisible();
  await expect(inspector).toContainText("Relationships");
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "generated-world-3d.png") });

  // Exercise Guided Tour controls (start -> next -> exit)
  await page.getByTestId("guided-tour-start").click();
  await expect(page.getByTestId("guided-tour-bar")).toBeVisible();
  await expect(page.getByTestId("guided-tour-bar")).toContainText("Stop 1 /");
  await page.getByRole("button", { name: "Next tour stop" }).click();
  await expect(page.getByTestId("guided-tour-bar")).toContainText("Stop 2 /");
  await page.getByRole("button", { name: "Exit guided tour" }).click();
  await expect(page.getByTestId("guided-tour-bar")).toBeHidden();

  // Reloading the generated world URL resolves cleanly from server persistence
  await page.reload();
  await expect(page.getByTestId("active-world-title")).toContainText("Inside an Atom", {
    timeout: 15_000,
  });

  // Return to discovery hub via top bar link
  await page.getByRole("link", { name: "Back to discovery" }).click();
  await expect(page).toHaveURL(/\/explore$/, { timeout: 10_000 });

  expect(hydrationWarnings).toEqual([]);
  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("explore hub validates empty input, handles unsupported subjects honestly, and supports clear", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/explore");
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "explore-hub.png"), fullPage: true });

  const input = page.getByLabel("What would you like to explore?");
  await page.getByRole("button", { name: /Generate Preview/i }).click();
  await expect(page.locator("#explore-prompt-error")).toContainText(
    "Please enter a topic or question",
  );

  await input.fill("What is the stock price today?");
  await page.getByRole("button", { name: "Clear input" }).click();
  await expect(input).toHaveValue("");

  await input.fill("What is the stock price today?");
  await page.getByRole("button", { name: /Generate Preview/i }).click();
  await expect(page.getByTestId("generation-error")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId("generation-error")).toContainText(
    "outside the offline prototype catalog",
  );
  await expect(page.getByTestId("generation-result")).toHaveCount(0);
});

test("landing and explore pages are responsive across desktop, laptop, tablet, and mobile viewports", async ({
  page,
}) => {
  const viewports = [
    { name: "desktop-1920", width: 1920, height: 1080 },
    { name: "laptop-1366", width: 1366, height: 768 },
    { name: "tablet-768", width: 768, height: 1024 },
    { name: "mobile-390", width: 390, height: 844 },
  ];

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const route of ["/", "/explore"]) {
      await page.goto(route);
      await waitFrames(page, 3);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasOverflow, `horizontal overflow on ${route} at ${vp.name}`).toBe(false);
    }

    if (vp.name === "mobile-390") {
      await page.goto("/");
      await waitFrames(page, 4);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, "landing-mobile.png"),
        fullPage: true,
      });
      // Open mobile menu drawer and confirm links work
      await page.getByRole("button", { name: "Open menu" }).click();
      await expect(page.locator("#mobile-site-menu")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.locator("#mobile-site-menu")).toBeHidden();
    }
  }
});
