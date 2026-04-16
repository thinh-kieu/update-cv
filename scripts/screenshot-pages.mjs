/**
 * Screenshot each Paged.js page of a built CV to individual PNG files.
 *
 * Usage:  node scripts/screenshot-pages.mjs [url] [outDir]
 *   url    - default http://localhost:4173/cv/sample/
 *   outDir - default tmp/shots/
 *
 * Why this exists:
 *   - Claude (this repo's AI collaborator) can read small PNG files but
 *     stress-test PDFs exceed the 32MB inline-read limit.
 *   - pagedjs-cli only outputs PDF.
 *   - Puppeteer + paged.js polyfill injected in-page = one screenshot per
 *     .pagedjs_page element, small enough to inspect individually.
 */
import puppeteer from "puppeteer";
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";

// Default to astro dev URL — dev mode auto-loads paged.polyfill.js in <head>,
// matching the flow a human gets when running `npm run dev`. This avoids the
// built-dist path that requires manual polyfill injection (which triggers
// different pagedjs quirks).
const url = process.argv[2] ?? "http://localhost:4321/cv/sample/";
const outDir = path.resolve(process.argv[3] ?? "tmp/shots");

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

const browser = await puppeteer.launch({
  headless: "new",
  args: ["--no-sandbox"],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 2000, deviceScaleFactor: 2 });
  // Default screen media matches real-browser behavior (the reference the user
  // verified). `emulateMediaType('print')` triggers a pagedjs 0.4.3 bug where
  // @page :nth(N) { margin-left: X } shrinks page width to X — avoid it.
  await page.goto(url, { waitUntil: "networkidle0" });

  // Polyfill auto-loaded by cv-layout.astro in dev mode — don't inject again.

  await page.waitForFunction(
    () => document.querySelectorAll(".pagedjs_page").length > 0,
    { timeout: 30_000 }
  );
  await new Promise((r) => setTimeout(r, 1200));

  // Measure pagedjs_page element sizes for diagnostics
  const sizes = await page.$$eval(".pagedjs_page", (els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height) };
    })
  );
  console.log("Page sizes:", sizes);

  // Full-page screenshot of the whole viewport — shows all pagedjs_pages
  // stacked as they actually render (so misalignment issues are visible).
  const fullFile = path.join(outDir, "full.png");
  await page.screenshot({ path: fullFile, type: "png", fullPage: true });
  console.log(`  → ${path.relative(process.cwd(), fullFile)} (full stacked)`);

  const pages = await page.$$(".pagedjs_page");
  console.log(`Found ${pages.length} paged page(s) at ${url}`);

  for (let i = 0; i < pages.length; i++) {
    const file = path.join(outDir, `page-${String(i + 1).padStart(2, "0")}.png`);
    await pages[i].screenshot({
      path: file,
      type: "png",
      captureBeyondViewport: true,
    });
    console.log(`  → ${path.relative(process.cwd(), file)}`);
  }
} finally {
  await browser.close();
}
