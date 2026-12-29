import { mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
mkdirSync("node_modules/.qa", { recursive: true });
execFileSync("ffmpeg", [
  "-y",
  "-loglevel",
  "error",
  "-f",
  "lavfi",
  "-i",
  "color=c=orange:s=540x960:d=2:r=30",
  "-c:v",
  "libx264",
  "-pix_fmt",
  "yuv420p",
  "node_modules/.qa/example.mp4",
]);
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  page.on("console", (msg) => {
    if (msg.type() === "error") console.log(msg.text().slice(0, 150));
  });
  page.on("pageerror", (e) => console.error(e));
  let external = [];
  page.on("request", (r) => {
    if (
      /^https?:/.test(r.url()) &&
      !r.url().startsWith("http://localhost:4239/")
    )
      external.push(r.url());
  });
  await page.goto("http://localhost:4239/creative-inspector/");
  for (const label of [
    "Quick tour",
    "Next",
    "Next",
    "Finish",
    "Filipino",
    "Gabay",
    "Susunod",
  ]) {
    await page
      .getByRole("button", { name: label, exact: true })
      .first()
      .click();
  }
  assert.equal(await page.locator("html").getAttribute("lang"), "fil");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "English", exact: true }).click();
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  async function layout(key, width, height = 900) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "node_modules/.qa/" + key + ".png",
      fullPage: true,
    });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const { violations } = await new AxeBuilder({ page }).analyze();
    assert.deepEqual(
      violations.map(
        (v) =>
          v.id +
          " " +
          v.nodes[0].target +
          " " +
          v.nodes[0].failureSummary?.slice(0, 245),
      ),
      [],
      key,
    );
  }
  await layout("desktop", 1280);
  await page.getByLabel("Use light theme").click();
  await layout("mobile", 375, 812);
  await page.getByText("Try a sample creative").click();
  await page.getByText("1200 × 1200").waitFor();
  await page
    .getByLabel("Safe zone", { exact: true })
    .selectOption("Center 80%");
  await layout("image", 320);
  await page.getByLabel("Use dark theme").click();
  await page
    .locator("input[aria-label='Media files']")
    .setInputFiles(["node_modules/.qa/example.mp4", "package.json"]);
  await page.getByText("H.264").waitFor();
  await page.getByLabel("Safe zone", { exact: true }).selectOption("Reels");
  await layout("video", 1280);
  await layout("phone", 390);
  await layout("tablet", 768);
  assert.match(await page.locator(".preview dl").innerText(), /FPS\*\s+30/);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByText("Export CSV").click(),
  ]);
  await download.saveAs("node_modules/.qa/results.csv");
  await page.locator(".queue").getByText("package.json").click();
  await page.getByText(/Could not read/).waitFor();
  await page.getByLabel("Clear all files").click();
  await page.getByText("Choose files").waitFor();
  await page.getByText("Inspect Gifty PH ads").click();
  await page.locator(".preview").getByText("1080 × 1350").waitFor();
  await page.locator(".queue").getByText("gifty-mama.jpg").click();
  await page.locator(".preview").getByText("1080 × 1080").waitFor();
  await page.goto("http://localhost:4239/creative-inspector/?demo=gifty");
  await page.locator(".preview").getByText("1080 × 1350").waitFor();
  await layout("gifty", 390);
  const matrix = page.locator(".matrix");
  await matrix.getByLabel("Placement filter").selectOption("Meta Ads");
  await matrix.getByLabel("Show").selectOption("Flagged");
  assert.equal(await matrix.locator("tbody tr").count(), 1);
  const [subset] = await Promise.all([
    page.waitForEvent("download"),
    matrix.getByText("Filtered CSV").click(),
  ]);
  const { readFileSync } = await import("node:fs");
  const csv = readFileSync(await subset.path(), "utf8");
  assert(
    csv.includes("gifty-mama.jpg") && !csv.includes("gifty-anniversary.jpg"),
  );
  const [html] = await Promise.all([
    page.waitForEvent("download"),
    matrix.getByText("Visual report").click(),
  ]);
  const report = readFileSync(await html.path(), "utf8");
  assert(
    report.includes("data:image/jpeg") &&
      !report.includes("gifty-anniversary.jpg"),
  );
  await matrix.getByText("gifty-mama.jpg").click();
  const preview = page.locator(".preview");
  for (const name of [
    "Facebook Feed",
    "Instagram Feed",
    "LinkedIn",
    "Instagram Stories",
    "YouTube Shorts",
    "Instagram Reels",
    "TikTok",
  ]) {
    await page.getByLabel("Placement preview").selectOption(name);
    await preview.locator(".safe").waitFor();
    await preview.getByLabel("Caption").fill("New creative");
    assert.equal(
      await preview.locator(".sim-caption").innerText(),
      "New creative",
    );
  }
  await layout("simulator", 375);
  await preview.getByLabel("Crop").selectOption("Fit");
  await layout("sim-desktop", 1280);
  await page.getByLabel("Clear all files").click();
  mkdirSync("node_modules/.qa/folder/nested", { recursive: true });
  const { copyFileSync } = await import("node:fs");
  copyFileSync(
    "public/examples/gifty-mama.jpg",
    "node_modules/.qa/folder/nested/photo.JPG",
  );
  copyFileSync("package.json", "node_modules/.qa/folder/notes.json");
  await page
    .locator("input[webkitdirectory]")
    .setInputFiles("node_modules/.qa/folder");
  await matrix.getByText("folder/nested/photo.JPG").waitFor();
  assert.equal(await matrix.locator("tbody tr").count(), 1);
  assert.deepEqual(external, []);
} finally {
  await browser.close();
}
