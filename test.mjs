import { preview } from "vite";
const server = process.env.URL
  ? null
  : await preview({
      preview: { host: "127.0.0.1", port: 4281, strictPort: true },
    });
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  page.setDefaultTimeout(10000);
  page.on("pageerror", console.error);
  page.on("console", (msg) => {
    if (msg.type() === "error") console.error(msg.text());
  });
  const click = (name) => page.getByRole("button", { name }).first().click();
  async function snap(name) {
    await page.waitForTimeout(1100);
    await page.screenshot({ path: name + ".test.png" });
  }
  await page.goto(process.env.URL || "http://127.0.0.1:4281", {
    waitUntil: "networkidle",
  });
  await snap("desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await snap("mobile");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator("input").first().fill("Dan");
  await page.locator("select").selectOption("Male");
  await page.locator("input").last().fill("25");
  await click("Begin journey");
  await click("Skip landing");
  await click("Walk to shop");
  await snap("door");
  await click("Open door");
  await click("Explore collection");
  await snap("shop");
  await page.mouse.click(660, 530);
  await click("Step back");
  await page.waitForTimeout(900);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.mouse.move(195, 400);
  await page.mouse.down();
  await page.mouse.move(195, 100, { steps: 12 });
  await page.mouse.up();
  await click("Step back");
  await page.setViewportSize({ width: 1440, height: 900 });
  assert.equal(
    await page.getByText("3D is unavailable", { exact: false }).count(),
    0,
  );
  for (let i = 0; i < 6; i++) await page.keyboard.press("w");
  await snap("model");
  await page.mouse.move(600, 400);
  await page.mouse.down();
  await page.mouse.move(750, 420);
  await page.mouse.up();
  await click("View details");
  await click("Add to cart");
  await click("Skip and continue");
  await click("Continue shopping");
  await click("Exit");
  await click("Checkout");
  await click("Pay $");
  await page.getByText("Ready for pickup").waitFor();
  await click("Finish visit");
  await click("Fly again");
  console.log("Journey passed");
} finally {
  await browser.close();
  await server?.close();
}
