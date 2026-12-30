import { expect, test } from "@playwright/test";

test("landing page loads with REALITY ENGINE branding and realm launchers", async ({ page }) => {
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

  await page.goto("/");

  await expect(page.getByRole("heading", { name: "REALITY ENGINE" })).toBeVisible();
  await expect(page.getByText("Explore Anything. Understand Everything.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Enter The Origin World/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "System Health" })).toBeVisible();
  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("health endpoint reports ok status and mock foundation providers", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe("no-store");

  const body = (await response.json()) as {
    status: string;
    service: string;
    providers: { generator: string; repository: string };
  };

  expect(body.status).toBe("ok");
  expect(body.service).toBe("reality-engine");
  expect(body.providers).toEqual({
    generator: "mock",
    repository: "memory",
  });
});
