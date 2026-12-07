// End-to-end smoke test: plays every world and a full Life Run in headless Chromium.
// Run with: node tests/playthrough.js   (needs Playwright installed)
const { chromium } = require("playwright");
const path = require("path");

(async () => {
  const shots = process.env.SHOTS || "";
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("file://" + path.resolve(__dirname, "../index.html"));
  const snap = async (name) => shots && page.screenshot({ path: `${shots}/${name}.png`, fullPage: true });

  await snap("01-title");
  await page.click("text=Start the quest");
  await snap("02-map");

  for (let w = 0; w < 6; w++) {
    await page.locator(".node").nth(w).click();
    // Lessons
    while (await page.locator("#nxt").count()) {
      const label = await page.locator("#nxt").innerText();
      await page.click("#nxt");
      if (label.includes("mini-game")) break;
    }
    if (w === 0) await snap("03-sort");
    // Mini-game
    const type = await page.evaluate((i) => CQ.CHAPTERS[i].game.type, w);
    if (type === "sort") {
      const items = await page.evaluate((i) => CQ.CHAPTERS[i].game.items, w);
      for (let k = 0; k < items.length; k++) {
        const text = await page.locator(".sort-card").innerText();
        const it = items.find((x) => x.text === text);
        await page.click(`.bin[data-bin="${it.bin}"]`);
        await page.waitForTimeout(650);
      }
    } else if (type === "storm") {
      await page.locator("#months").fill("4");
      await page.click("#go");
      while (!(await page.locator("#toquiz").count())) await page.click("#nx");
      await snap("04-storm");
    } else if (type === "order") {
      const mode = await page.evaluate((i) => CQ.CHAPTERS[i].game.mode, w);
      // Bubble into the ideal order using the up buttons.
      const want = await page.evaluate((i) => {
        const g = CQ.CHAPTERS[i].game;
        return g.mode === "debt" ? CQ.avalancheOrder(g.debts).map((k) => g.debts[k].name) : g.items.slice().sort((a, b) => a.rank - b.rank).map((x) => x.name);
      }, w);
      for (let target = 0; target < want.length; target++) {
        const labels = await page.locator(".order-label b").allInnerTexts();
        let at = labels.indexOf(want[target]);
        while (at > target) { await page.click(`[data-up="${at}"]`); at--; }
      }
      await page.click("#lock");
      if (mode === "debt") await snap("05-debt");
    } else if (type === "compound") {
      await page.locator("#fee").fill("0.05");
      await page.locator("#ret").fill("7");
      await page.locator("#mo").fill("1500");
      await page.waitForTimeout(100);
      await snap("06-compound");
      await page.click("#lock");
    }
    const starsText = await page.locator(".big-stars").innerText();
    console.log(`world ${w + 1} ${type}: ${starsText}`);
    await page.click("#toquiz");
    // Quiz: answer all correctly
    const quiz = await page.evaluate((i) => CQ.CHAPTERS[i].quiz, w);
    for (const q of quiz) {
      await page.click(`.answer[data-k="${q.c}"]`);
      await page.click("#qn");
    }
    console.log("  quiz:", (await page.locator(".result p").first().innerText()).trim());
    await page.click("#toq");
    await page.locator("[data-q]").first().check();
    await page.click(".row >> text=Back to map");
  }
  await snap("07-map-done");

  // Quest log
  await page.click("text=📜 Quest Log");
  await snap("08-questlog");
  await page.click(".hud-home");

  // Boss
  await page.click(".node.boss");
  await page.click("#start");
  await page.locator('input[data-k="rothYr"]').fill("3000");
  await page.locator('input[data-k="k529Mo"]').fill("200");
  await page.dispatchEvent('input[data-k="k529Mo"]', "input");
  await snap("09-sim");
  for (let y = 0; y < 20; y++) {
    await page.click("#live");
    if (await page.locator("#modal:not([hidden])").count()) {
      if (await page.locator(".choice").count()) await page.locator(".choice").last().click();
      else await page.click("#ok");
    }
  }
  await snap("10-sim-end");
  const grade = await page.locator(".grade").innerText();
  console.log("Life Run grade:", grade, "|", await page.locator(".sim-end .muted").first().innerText());
  console.log("XP:", await page.locator("#hud-xp").innerText(), "| rank:", await page.locator("#hud-rank").innerText());

  // Reload keeps progress
  await page.reload();
  await page.click("text=Continue");
  const doneNodes = await page.locator(".node.done").count();
  console.log("cleared worlds after reload:", doneNodes);

  // Mobile layout check
  await page.setViewportSize({ width: 390, height: 844 });
  await snap("11-mobile-map");

  await browser.close();
  if (errors.length) { console.error("ERRORS:\n" + errors.join("\n")); process.exit(1); }
  if (doneNodes !== 6) { console.error("progress not saved"); process.exit(1); }
  console.log("playthrough passed");
})();
