import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { unzipSync } from "fflate";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(16000);
  const external = [],
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (req) => {
    if (
      /^http/.test(req.url()) &&
      !req.url().startsWith("http://localhost:4239/")
    )
      external.push(req.url());
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 160));
  });
  await page.goto("http://localhost:4239/creative-inspector/?demo=gifty");
  const studio = page.locator(".studio");
  const click = (name) =>
    studio.getByRole("button", { name, exact: true }).click();
  await studio.locator("canvas").waitFor();
  await studio.getByLabel("Brand").fill("Brand");
  await studio.getByLabel("Export size").selectOption("9x16");
  await studio.getByLabel("Fit").selectOption("Blur");
  await click("Find similar images");
  await studio.locator("ol li").first().waitFor();
  await click("Mark logo");
  await studio.getByText("Logo crosses the guide", { exact: false }).waitFor();
  await click("Scan text");
  await studio.getByText("Detected text and method").waitFor();
  console.log(await studio.locator(".st-check").innerText());
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "overflow at " + width,
    );
    if (width === 375 || width === 1440) {
      await studio.screenshot({
        path: "node_modules/.qa/studio-" + width + ".png",
      });
      const { violations } = await new AxeBuilder({ page })
        .include(".studio")
        .analyze();
      assert.deepEqual(
        violations.map((x) => [
          x.id,
          x.nodes[0].target,
          x.nodes[0].failureSummary,
        ]),
        [],
      );
    }
  }
  const [zip] = await Promise.all([
    page.waitForEvent("download"),
    click("ZIP all four sizes"),
  ]);
  const files = unzipSync(readFileSync(await zip.path()));
  assert.equal(Object.keys(files).length, 8);
  for (const [name, data] of Object.entries(files)) {
    assert(name.startsWith("brand_static_v01_"));
    assert.equal(data[0], 255);
  }
  assert.deepEqual(external, []);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
