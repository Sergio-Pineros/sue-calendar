import { test, expect, type Page } from "@playwright/test";
import { stat } from "node:fs/promises";
import { resolve, sep } from "node:path";

const root = resolve("out");
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const tab = (page: Page, name: string) =>
  page.getByRole("navigation").getByRole("link", { name, exact: true });
async function go(page: Page, name: string) {
  await tab(page, name).tap();
  await expect(tab(page, name)).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

async function drag(page: Page, selector: string, points: number[][]) {
  const el = page.locator(selector);
  await el.scrollIntoViewIfNeeded();
  const bounds = (await el.boundingBox())!;
  for (const [i, [x, y]] of points.entries()) {
    await page.mouse.move(
      bounds.x + bounds.width * x,
      bounds.y + bounds.height * y,
      { steps: i ? 8 : 1 },
    );
    if (!i) await page.mouse.down();
  }
  await page.mouse.up();
}
test.beforeEach(async ({ page }) => {
  const outbound: string[] = [];
  page.on("pageerror", (e) => {
    throw e;
  });
  // Serve the exact exported assets on loopback, without a dev server.
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.protocol === "blob:" || url.protocol === "data:")
      return route.continue();
    if (url.origin !== "http://127.0.0.1:8765") {
      outbound.push(url.origin);
      return route.abort();
    }
    const path = resolve(root, "." + decodeURIComponent(url.pathname));
    if (path !== root && !path.startsWith(root + sep)) return route.abort();
    try {
      await route.fulfill({
        path: (await stat(path)).isDirectory()
          ? resolve(path, "index.html")
          : path,
      });
    } catch {
      await route.abort();
    }
  });
  await page.goto("http://127.0.0.1:8765/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(tab(page, "Today")).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("navigation").getByRole("link")).toHaveCount(3);
  await expect(page.getByRole("slider")).toBeInViewport();
  await expect(page.getByRole("slider")).toHaveAttribute(
    "aria-valuetext",
    "Not set",
  );
  expect(outbound).toEqual([]);
  page.on("request", (r) => {
    if (r.url().startsWith("http"))
      expect(new URL(r.url()).origin).toBe("http://127.0.0.1:8765");
  });
});
test("spiral, independent readings, curve, image, reload and deletion", async ({
  page: p,
}) => {
  await button(p, "Morning").tap();
  await expect(p.locator(".meter button, .meter output")).toHaveCount(0);
  await expect(p.locator("main")).not.toContainText("%");
  await drag(p, ".flame-gesture", [
    [0.5, 0.5],
    [0.5, 0.02],
  ]);
  await expect(p.getByRole("slider")).toHaveAttribute("aria-valuenow", "100");
  await button(p, "Add a note or photo").tap();
  await p.locator("textarea").fill("Una tarde en la montaña");
  await p.locator("input[type=file]").setInputFiles("public/coro/paramo.webp");
  await expect(p.locator(".journal-photo")).toBeVisible();
  await button(p, "Save page").tap();
  await button(p, "Evening").tap();
  await p.getByRole("slider").press("End");
  await expect(p.getByRole("slider")).toHaveAttribute("aria-disabled", "false");
  await p.getByRole("slider").press("ArrowDown");
  await expect(p.getByRole("slider")).toHaveAttribute("aria-valuenow", "95");
  await expect(p.locator(".meter button, .meter output")).toHaveCount(0);
  await expect(p.locator("main")).not.toContainText("%");
  await button(p, "Draw your day").tap();
  await drag(p, ".trace", [
    [0.02, 0.57],
    [0.45, 0.16],
    [0.67, 0.85],
    [0.98, 0.3],
  ]);
  await expect(button(p, "Undo stroke")).toBeEnabled();
  await button(p, "Undo stroke").tap();
  await expect(button(p, "Undo stroke")).toBeDisabled();
  await drag(p, ".trace", [
    [0.05, 0.87],
    [0.75, 0.18],
    [0.97, 0.4],
  ]);
  await button(p, "Rest").tap();
  await button(p, "Save page").tap();
  await expect(p.locator("dialog")).toHaveCount(0);
  expect(await p.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "montaña",
  );
  await p.reload();
  await go(p, "Journal");
  const readings = p.locator(".archive .line-item .readings");
  await expect(readings).not.toContainText("%");
  await expect(readings.getByRole("img", { name: "Full flame" })).toBeVisible();
  await expect(readings.getByRole("img", { name: "High flame" })).toBeVisible();
  await p.locator(".archive .line-item").tap();
  await expect(p.locator(".sheet blockquote")).toHaveText(
    "Una tarde en la montaña",
  );
  await expect(p.locator(".sheet .journal-photo")).toBeVisible();
  await expect(p.locator(".sheet .mood-graph circle")).toHaveCount(2);
  await button(p, "Delete page").tap();
  await button(p, "Confirm deletion").tap();
  await expect(p.getByText("Your journal starts here")).toBeVisible();
});
test("the timer pauses and resumes across tabs and reloads", async ({
  page: p,
}) => {
  await go(p, "Vibes");
  await p.getByLabel("Timer length").selectOption("5");
  await button(p, "Start timer").tap();
  await button(p, "Pause").tap();
  await expect(button(p, "Resume")).toBeEnabled();
  await go(p, "Today");
  await p.reload();
  await go(p, "Vibes");
  await button(p, "Resume").tap();
  await expect(button(p, "Pause")).toBeEnabled();
  await button(p, "End").tap();
  await expect(button(p, "Start timer")).toBeEnabled();
});
test("Vibes never autoplays and stays active across tabs", async ({
  page: p,
}) => {
  await go(p, "Vibes");
  await button(p, "Play").tap();
  await expect(button(p, "Pause music")).toBeVisible();
  await button(p, "Next track").tap();
  await expect(p.getByRole("heading", { name: "Studio Light" })).toBeVisible();
  await go(p, "Journal");
  await go(p, "Today");
  await go(p, "Vibes");
  await button(p, "Pause music").tap();
  await expect(button(p, "Play")).toBeVisible();
});
test("encrypted copy can replace a deleted entry", async ({ page: p }) => {
  await button(p, "Morning").tap();
  await p.getByRole("slider").press("End");
  await expect(p.getByRole("status")).toContainText("Saved");
  await button(p, "Settings").tap();
  const pw = p.getByLabel("Backup password");
  await pw.fill("una-clave-ficticia");
  const pending = p.waitForEvent("download");
  await button(p, "Export").tap();
  const path = await (await pending).path();
  await button(p, "Delete journal").tap();
  await button(p, "Confirm deletion").tap();
  await go(p, "Journal");
  await expect(p.getByText("Your journal starts here")).toBeVisible();
  await button(p, "Settings").tap();
  await pw.fill("una-clave-ficticia");
  await p.locator("input[type=file]").setInputFiles(path!);
  await button(p, "Replace").tap();
  await expect(p.getByRole("img", { name: "Full flame" })).toBeVisible();
});

test("the spiral opens a past day and keeps its place after editing", async ({
  page: p,
}) => {
  await go(p, "Journal");
  await expect(p.locator(".day-spiral [role=button]")).toHaveCount(28);
  await p.locator('[data-offset="1"]').press("Enter");
  await button(p, "Add morning").tap();
  await p.getByRole("slider").press("End");
  await button(p, "Save morning").tap();
  await expect(
    p
      .getByRole("dialog", { name: "Journal" })
      .getByRole("img", { name: "Full flame" }),
  ).toBeVisible();
  await p.keyboard.press("Escape");
  await expect(p.locator("dialog")).toHaveCount(0);
  await expect(p.locator(".archive .line-item")).toHaveCount(1);
  await go(p, "Today");
  await expect(p.getByRole("slider")).toHaveAttribute(
    "aria-valuetext",
    "Not set",
  );
});

test("a note alone never sets an energy value", async ({ page: p }) => {
  await button(p, "Morning").tap();
  await button(p, "Add a note or photo").tap();
  await p.locator("textarea").fill("Ocean air");
  await button(p, "Save page").tap();
  await go(p, "Journal");
  await expect(p.locator(".archive .line-item")).toHaveCount(1);
  await expect(p.locator(".archive .readings [role=img]")).toHaveCount(0);
  await button(p, "Previous 28 days").tap();
  await go(p, "Today");
  await expect(button(p, "Morning")).toHaveAttribute("aria-pressed", "true");
  await expect(p.getByRole("slider")).toHaveAttribute(
    "aria-valuetext",
    "Not set",
  );
  await go(p, "Journal");
  await button(p, "Back to today").tap();
  await expect(p.locator(".archive .line-item")).toHaveCount(1);
});
