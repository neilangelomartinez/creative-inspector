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
  await page.locator("select").selectOption("Center 80%");
  await layout("image", 320);
  await page.getByLabel("Use dark theme").click();
  await page
    .locator("input")
    .setInputFiles(["node_modules/.qa/example.mp4", "package.json"]);
  await page.getByText("H.264").waitFor();
  await page.locator("select").selectOption("Reels");
  await layout("video", 1280);
  await layout("phone", 390);
  await layout("tablet", 768);
  assert.match(await page.locator("dl").innerText(), /FPS\*\s+30/);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByText("Export CSV").click(),
  ]);
  await download.saveAs("node_modules/.qa/results.csv");
  await page.getByText("package.json").click();
  await page.getByText(/Could not read/).waitFor();
  await page.getByLabel("Clear all files").click();
  await page.getByText("Choose files").waitFor();
  await page.getByText('Inspect Gifty PH ads').click();
  await page.getByText('1080 × 1350').waitFor();
  await page.getByText('gifty-mama.jpg').click();
  await page.getByText('1080 × 1080').waitFor();
  await page.goto("http://localhost:4239/creative-inspector/?demo=gifty");
  await page.getByText('1080 × 1350').waitFor();
  await layout("gifty", 390);
  assert.deepEqual(external, []);
} finally {
  await browser.close();
}
