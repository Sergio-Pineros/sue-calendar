import { test, expect, type Page } from "@playwright/test";
import { stat } from "node:fs/promises";
import { resolve, sep } from "node:path";

const root = resolve("out");
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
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
  // Serve the exact exported assets on a secure origin, without a dev server.
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.protocol === "blob:" || url.protocol === "data:")
      return route.continue();
    if (url.origin !== "https://sue.test") {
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
  await page.goto("https://sue.test/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(button(page, "Vibes")).toBeVisible();
  await expect(page.locator(".home .day-spiral [role=button]")).toHaveCount(28);
  await expect(page.locator(".flame-link")).toBeInViewport();
  expect(outbound).toEqual([]);
  page.on("request", (r) => {
    if (r.url().startsWith("http"))
      expect(new URL(r.url()).origin).toBe("https://sue.test");
  });
});
test("spiral, independent readings, curve, image, reload and deletion", async ({
  page: p,
}) => {
  await p.locator('.home [data-offset="0"]').press("Enter");
  await expect(p.locator(".day-sheet")).toBeVisible();
  await p.keyboard.press("Escape");
  await expect(p.locator(".day-sheet")).toHaveCount(0);
  await p.locator(".flame-link").tap();
  await button(p, "Morning").tap();
  await expect(p.locator(".meter button, .meter output")).toHaveCount(0);
  await expect(p.locator(".sheet")).not.toContainText("%");
  await drag(p, ".flame-gesture", [
    [0.5, 0.5],
    [0.5, 0.02],
  ]);
  await expect(p.getByRole("slider")).toHaveAttribute("aria-valuenow", "100");
  await p.locator("textarea").fill("Una tarde en la montaña");
  await p.locator("input[type=file]").setInputFiles("public/coro/paramo.webp");
  await expect(p.locator(".journal-photo")).toBeVisible();
  await button(p, "Save morning").tap();
  await p.locator(".flame-link").tap();
  await button(p, "Evening").tap();
  await p.getByRole("slider").press("End");
  await p.getByRole("slider").press("ArrowDown");
  await expect(p.getByRole("slider")).toHaveAttribute("aria-valuenow", "95");
  await expect(p.locator(".meter button, .meter output")).toHaveCount(0);
  await expect(p.locator(".sheet")).not.toContainText("%");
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
  await button(p, "Save evening").tap();
  await expect(p.locator("dialog")).toHaveCount(0);
  expect(await p.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "montaña",
  );
  await p.reload();
  await button(p, "Journal").tap();
  const readings = p.locator(".sheet .line-item .readings");
  await expect(readings).not.toContainText("%");
  await expect(readings.getByRole("img", { name: "Full flame" })).toBeVisible();
  await expect(readings.getByRole("img", { name: "High flame" })).toBeVisible();
  await p.locator(".sheet .line-item").tap();
  await expect(p.locator(".sheet blockquote")).toHaveText(
    "Una tarde en la montaña",
  );
  await expect(p.locator(".sheet .journal-photo")).toBeVisible();
  await expect(p.locator(".sheet .mood-graph circle")).toHaveCount(2);
  await button(p, "Delete page").tap();
  await button(p, "Confirm deletion").tap();
  await expect(p.getByText("Your journal starts here")).toBeVisible();
});
test("blocks resume after reload and preserve a project cue", async ({
  page: p,
}) => {
  await button(p, "Workshop").tap();
  await p.getByLabel("Project or task").fill("Corto");
  await button(p, "5 min").tap();
  await button(p, "Start 5 min").tap();
  await button(p, "Pause").tap();
  await expect(button(p, "Resume")).toBeVisible();
  await p.reload();
  await button(p, "Workshop").tap();
  await button(p, "Resume").tap();
  await p.locator("textarea").fill("Volver a la toma tres");
  await button(p, "It helped").tap();
  await button(p, "Save cue and finish").tap();
  await expect(p.locator(".continue-link")).toContainText("Resume Corto");
  await p.locator(".continue-link").tap();
  await expect(p.locator("blockquote")).toHaveText("Volver a la toma tres");
});
test("Vibes never autoplays and stays active across sheets", async ({
  page: p,
}) => {
  await button(p, "Vibes").tap();
  await button(p, "Play").tap();
  await expect(button(p, "Pause music")).toBeVisible();
  await button(p, "Next track").tap();
  await expect(p.getByRole("heading", { name: "Studio Light" })).toBeVisible();
  await button(p, "Close").tap();
  await p.locator(".continue-link").tap();
  await button(p, "Pause music").tap();
  await expect(button(p, "Play")).toBeVisible();
});
test("encrypted copy can replace a deleted entry", async ({ page: p }) => {
  await p.locator(".flame-link").tap();
  await button(p, "Morning").tap();
  await button(p, "Save morning").tap();
  await button(p, "Explore Sué").tap();
  await button(p, "Privacy, backups & voice").tap();
  const pw = p.getByLabel("Backup password");
  await pw.fill("una-clave-ficticia");
  const pending = p.waitForEvent("download");
  await button(p, "Export").tap();
  const path = await (await pending).path();
  await button(p, "Delete journal and workshop").tap();
  await button(p, "Confirm deletion").tap();
  await button(p, "Journal").tap();
  await expect(p.getByText("Your journal starts here")).toBeVisible();
  await button(p, "Privacy & backups").tap();
  await pw.fill("una-clave-ficticia");
  await p.locator("input[type=file]").setInputFiles(path!);
  await button(p, "Replace").tap();
  await button(p, "Journal").tap();
  await expect(p.getByRole("img", { name: "Steady flame" })).toBeVisible();
});

test("the year controls stay accessible while scrubbing and return to the spiral", async ({
  page: p,
}) => {
  await p.locator(".year-link").tap();
  await expect(p.locator(".year-sink")).toBeInViewport();
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
  await expect(button(p, "Next year")).toBeInViewport();
  await expect(p.locator(".year-sink")).toBeInViewport({ ratio: 0.45 });
  await p.locator(".brand").tap();
  await expect(p.locator(".home .day-spiral [role=button]")).toHaveCount(28);
});
