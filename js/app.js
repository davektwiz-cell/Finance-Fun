/* Compound Quest — UI and game flow. */
(function () {
  "use strict";
  const CQ = window.CQ;
  const { CHAPTERS, LIMITS, fmt } = CQ;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const app = $("#app");

  // ---------------------------------------------------------------- save data
  const SAVE_KEY = "compound-quest-v1";
  const blank = () => ({ xp: 0, chapters: {}, quests: {}, sim: { bestGrade: null, bestPoints: 0, runs: 0 }, unlockAll: false });
  let save;
  try { save = Object.assign(blank(), JSON.parse(localStorage.getItem(SAVE_KEY)) || {}); } catch (e) { save = blank(); }
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } };
  const chap = (id) => (save.chapters[id] = save.chapters[id] || { lessons: 0, stars: 0, quiz: 0, xpQuiz: 0 });

  const RANKS = ["Penny Pincher", "Budget Builder", "Shield Keeper", "Debt Slayer", "Compounder", "Tower Climber", "Wealth Architect", "Legacy Builder"];
  const XP_PER_LEVEL = 300;
  function levelInfo() {
    const level = Math.floor(save.xp / XP_PER_LEVEL) + 1;
    return { level, rank: RANKS[Math.min(level - 1, RANKS.length - 1)], into: save.xp % XP_PER_LEVEL };
  }
  function addXp(n, why) {
    if (n <= 0) return;
    const before = levelInfo().level;
    save.xp += Math.round(n);
    persist();
    renderHud();
    toast(`+${Math.round(n)} XP${why ? " · " + why : ""}`);
    const after = levelInfo();
    if (after.level > before) setTimeout(() => toast(`⭐ Level ${after.level}! You're now a ${after.rank}.`, "big"), 900);
  }

  function renderHud() {
    const li = levelInfo();
    $("#hud-rank").textContent = li.rank;
    $("#hud-level").textContent = li.level;
    $("#hud-xp").textContent = `${save.xp} XP`;
    $("#hud-xpfill").style.width = (li.into / XP_PER_LEVEL) * 100 + "%";
  }

  let toastTimer;
  function toast(msg, kind) {
    const t = $("#toast");
    t.textContent = msg;
    t.className = "show " + (kind || "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.className = ""), 2200);
  }

  function modal(html) {
    $("#modal-card").innerHTML = html;
    $("#modal").hidden = false;
    return $("#modal-card");
  }
  const closeModal = () => ($("#modal").hidden = true);

  const stars = (n, max = 3) => "★".repeat(n) + "☆".repeat(Math.max(0, max - n));

  // ---------------------------------------------------------------- routing
  function go(screen, arg) {
    $("#hud").hidden = screen === "title";
    window.scrollTo(0, 0);
    ({ title: renderTitle, map: renderMap, chapter: renderChapter, quests: renderQuestLog, sim: renderSim })[screen](arg);
    renderHud();
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]");
    if (b) go(b.dataset.go, b.dataset.arg);
  });

  const unlocked = (i) => save.unlockAll || i === 0 || chap(CHAPTERS[i - 1].id).quiz >= 0.6;
  const bossUnlocked = () => save.unlockAll || CHAPTERS.every((c) => chap(c.id).quiz >= 0.6);

  // ---------------------------------------------------------------- title
  function renderTitle() {
    const started = save.xp > 0;
    app.innerHTML = `
      <section class="title-screen">
        <div class="logo">⛰️</div>
        <h1>Compound Quest</h1>
        <p class="sub">A money game for real life. Learn the basics, master compounding, and play out
        twenty years as a 45-year-old parent of three.</p>
        <div class="title-actions">
          <button class="btn primary big" data-go="map">${started ? "Continue" : "Start the quest"}</button>
        </div>
        <ul class="features">
          <li>🧭 6 worlds of lessons, mini-games and quizzes</li>
          <li>📜 Real-life quests you check off for XP</li>
          <li>🎲 Boss level: a 20-year life simulation with your choices, random events and market swings</li>
        </ul>
      </section>`;
  }

  // ---------------------------------------------------------------- map
  function renderMap() {
    const nodes = CHAPTERS.map((c, i) => {
      const st = chap(c.id);
      const open = unlocked(i);
      const done = st.quiz >= 0.6;
      return `
        <button class="node ${open ? "" : "locked"} ${done ? "done" : ""}" ${open ? `data-go="chapter" data-arg="${c.id}"` : "disabled"}>
          <span class="node-icon">${open ? c.icon : "🔒"}</span>
          <span class="node-body">
            <span class="node-num">World ${i + 1}</span>
            <span class="node-title">${c.title}</span>
            <span class="node-tag">${c.tagline}</span>
            <span class="node-meta">${done ? `Quiz ${Math.round(st.quiz * 100)}% · ` : ""}Game ${stars(st.stars)} · Quests ${questCount(c)}</span>
          </span>
        </button>`;
    }).join('<div class="path"></div>');
    const boss = bossUnlocked();
    app.innerHTML = `
      <section class="map">
        <h2>Your journey</h2>
        <p class="muted">Clear each world's quiz to unlock the next. Real-life quests can be done any time.</p>
        <div class="nodes">${nodes}
          <div class="path"></div>
          <button class="node boss ${boss ? "" : "locked"}" ${boss ? 'data-go="sim"' : "disabled"}>
            <span class="node-icon">${boss ? "🐉" : "🔒"}</span>
            <span class="node-body">
              <span class="node-num">Final Boss</span>
              <span class="node-title">Life Run: 45 → 65</span>
              <span class="node-tag">Twenty years, three kids, one family budget. Can you retire ready?</span>
              <span class="node-meta">${save.sim.bestGrade ? `Best grade: ${save.sim.bestGrade} (${save.sim.bestPoints} pts)` : "Not played yet"}</span>
            </span>
          </button>
        </div>
        <div class="map-foot">
          <label class="switch"><input type="checkbox" id="unlock-all" ${save.unlockAll ? "checked" : ""}> Unlock every world (skip ahead)</label>
          <button class="btn ghost small" id="reset">Reset progress</button>
        </div>
      </section>`;
    $("#unlock-all").onchange = (e) => { save.unlockAll = e.target.checked; persist(); renderMap(); };
    $("#reset").onclick = () => {
      const m = modal(`<h3>Reset all progress?</h3><p>This clears XP, quiz scores, quests and boss results on this device.</p>
        <div class="row"><button class="btn" id="m-no">Cancel</button><button class="btn danger" id="m-yes">Reset</button></div>`);
      $("#m-no", m).onclick = closeModal;
      $("#m-yes", m).onclick = () => { save = blank(); persist(); closeModal(); go("title"); };
    };
  }

  function questCount(c) {
    const done = c.quests.filter((q) => save.quests[q.id]).length;
    return `${done}/${c.quests.length}`;
  }

  // ---------------------------------------------------------------- chapter
  const STEPS = [
    { id: "learn", label: "📖 Learn" },
    { id: "play", label: "🎮 Play" },
    { id: "quiz", label: "❓ Quiz" },
    { id: "quests", label: "📜 Real-life quests" },
  ];

  function renderChapter(id, step = "learn") {
    const c = CHAPTERS.find((x) => x.id === id);
    const idx = CHAPTERS.indexOf(c);
    app.innerHTML = `
      <section class="chapter">
        <div class="chapter-head">
          <span class="chapter-icon">${c.icon}</span>
          <div><div class="muted small">World ${idx + 1}</div><h2>${c.title}</h2><p class="muted">${c.tagline}</p></div>
        </div>
        <nav class="steps">${STEPS.map((s) => `<button class="step ${s.id === step ? "active" : ""}" data-step="${s.id}">${s.label}</button>`).join("")}</nav>
        <div id="stage"></div>
      </section>`;
    $$(".step").forEach((b) => (b.onclick = () => renderChapter(id, b.dataset.step)));
    const stage = $("#stage");
    const next = (s) => renderChapter(id, s);
    if (step === "learn") renderLessons(c, stage, () => next("play"));
    if (step === "play") renderGame(c, stage, () => next("quiz"));
    if (step === "quiz") renderQuiz(c, stage, () => next("quests"));
    if (step === "quests") renderChapterQuests(c, stage, idx);
  }

  function renderLessons(c, stage, done) {
    let i = 0;
    const st = chap(c.id);
    const draw = () => {
      const l = c.lessons[i];
      stage.innerHTML = `
        <article class="card lesson">
          <div class="lesson-count">Lesson ${i + 1} of ${c.lessons.length}</div>
          <h3>${l.title}</h3>
          <div class="lesson-body">${l.body}</div>
          <div class="row">
            <button class="btn" id="prev" ${i === 0 ? "disabled" : ""}>← Back</button>
            <button class="btn primary" id="nxt">${i < c.lessons.length - 1 ? "Next →" : "Play the mini-game →"}</button>
          </div>
        </article>`;
      $("#prev").onclick = () => { i--; draw(); };
      $("#nxt").onclick = () => {
        if (i + 1 > st.lessons) { st.lessons = i + 1; persist(); addXp(10, "lesson read"); }
        if (i < c.lessons.length - 1) { i++; draw(); } else done();
      };
    };
    draw();
  }

  function awardStars(c, n) {
    const st = chap(c.id);
    if (n > st.stars) {
      addXp((n - st.stars) * 25, `${stars(n)} in ${c.game.title}`);
      st.stars = n;
      persist();
    }
  }

  function renderGame(c, stage, done) {
    const g = c.game;
    const head = `<div class="card game-head"><h3>🎮 ${g.title}</h3><p>${g.intro}</p></div><div id="game"></div>`;
    stage.innerHTML = head;
    const el = $("#game");
    const finish = (n, html) => {
      awardStars(c, n);
      el.insertAdjacentHTML("beforeend", `
        <div class="card result">
          <div class="big-stars">${stars(n)}</div>
          ${html || ""}
          <div class="row"><button class="btn" id="again">Play again</button><button class="btn primary" id="toquiz">Take the quiz →</button></div>
        </div>`);
      $("#again").onclick = () => renderGame(c, stage, done);
      $("#toquiz").onclick = done;
    };
    ({ sort: gameSort, storm: gameStorm, order: gameOrder, compound: gameCompound })[g.type](g, el, finish);
  }

  // ---- mini-game: sort into bins
  function gameSort(g, el, finish) {
    const items = shuffle(g.items.slice());
    let i = 0, right = 0, streak = 0, best = 0;
    const draw = () => {
      if (i >= items.length) {
        const pct = right / items.length;
        const n = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : 1;
        return finish(n, `<p>You sorted <b>${right} of ${items.length}</b> correctly. Best streak: ${best}.</p>`);
      }
      const it = items[i];
      el.innerHTML = `
        <div class="card sorter">
          <div class="sorter-top"><span>Card ${i + 1}/${items.length}</span><span>🔥 Streak ${streak}</span></div>
          <div class="sort-card pop">${it.text}</div>
          <div class="bins">${g.bins.map((b) => `<button class="bin" data-bin="${b.id}"><span>${b.icon}</span>${b.label}</button>`).join("")}</div>
          <div id="fb" class="fb"></div>
        </div>`;
      $$(".bin", el).forEach((b) => (b.onclick = () => {
        $$(".bin", el).forEach((x) => (x.disabled = true));
        const ok = b.dataset.bin === it.bin;
        const correct = g.bins.find((x) => x.id === it.bin);
        if (ok) { right++; streak++; best = Math.max(best, streak); } else streak = 0;
        b.classList.add(ok ? "ok" : "bad");
        $("#fb", el).innerHTML = ok ? "✅ Nice!" : `❌ That one's <b>${correct.label}</b>.`;
        setTimeout(() => { i++; draw(); }, ok ? 550 : 1300);
      }));
    };
    draw();
  }

  // ---- mini-game: storm run
  function gameStorm(g, el, finish) {
    el.innerHTML = `
      <div class="card">
        <label class="slider-label">Emergency shield: <b id="m-val">3</b> months (<span id="m-amt"></span>)</label>
        <input type="range" id="months" min="0" max="8" step="1" value="3">
        <p class="muted small">Cash in the shield earns about 4% in a high-yield account instead of about 7% invested, so each month of shield "costs" a little growth.</p>
        <button class="btn primary" id="go">Start the year ⛈️</button>
      </div>`;
    const upd = () => {
      $("#m-val", el).textContent = $("#months", el).value;
      $("#m-amt", el).textContent = fmt($("#months", el).value * g.monthly);
    };
    $("#months", el).oninput = upd;
    upd();
    $("#go", el).onclick = () => {
      const months = +$("#months", el).value;
      const shield = months * g.monthly;
      const evs = shuffle(g.events.slice()).slice(0, g.rounds);
      // Guarantee at least one big hit so the lesson lands.
      if (!evs.some((e) => e.cost >= 5000)) evs[evs.length - 1] = g.events.find((e) => e.cost >= 18000);
      let k = 0, fund = shield, card = 0;
      const log = [];
      const step = () => {
        if (k >= evs.length) return wrap();
        const e = evs[k++];
        const fromFund = Math.min(fund, e.cost);
        fund -= fromFund;
        card += e.cost - fromFund;
        log.push(`<li><span>${e.icon} ${e.text}</span><b>${fmt(e.cost)}</b>${e.cost - fromFund > 0 ? `<em class="neg">${fmt(e.cost - fromFund)} on card</em>` : `<em class="pos">shield held</em>`}</li>`);
        el.innerHTML = `
          <div class="card storm">
            <div class="meters">
              <div><div class="muted small">Shield left</div><div class="meter"><div style="width:${shield ? (fund / shield) * 100 : 0}%"></div></div><b>${fmt(fund)}</b></div>
              <div><div class="muted small">Credit card debt</div><b class="neg">${fmt(card)}</b></div>
            </div>
            <ul class="event-log">${log.join("")}</ul>
            <button class="btn primary" id="nx">${k < evs.length ? "Next storm ⚡" : "See the damage"}</button>
          </div>`;
        $("#nx", el).onclick = step;
      };
      const costFor = (m) => {
        const r = CQ.stormCost(m * g.monthly, evs.map((e) => e.cost), g.apr);
        return r.interest + m * g.monthly * 0.03; // interest paid + growth given up
      };
      const wrap = () => {
        const options = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((m) => ({ m, cost: costFor(m) }));
        const min = Math.min(...options.map((o) => o.cost));
        const mine = costFor(months);
        const n = mine <= min + 400 ? 3 : mine <= min * 2 + 600 ? 2 : 1;
        const maxCost = Math.max(...options.map((o) => o.cost));
        const bars = options.map((o) => `<div class="bar ${o.m === months ? "me" : ""}" title="${o.m} months: ${fmt(o.cost)}"><div style="height:${(o.cost / maxCost) * 100}%"></div><span>${o.m}</span></div>`).join("");
        const r = CQ.stormCost(shield, evs.map((e) => e.cost), g.apr);
        finish(n, `
          <p>This year's storms cost <b>${fmt(evs.reduce((a, e) => a + e.cost, 0))}</b>. ${r.onCard > 0 ? `<b>${fmt(r.onCard)}</b> went on a 24% card, costing about <b class="neg">${fmt(r.interest)}</b> in interest to pay off over two years.` : "Your shield covered everything. Zero new debt."}</p>
          <p class="muted small">Total cost of each choice for <i>this</i> year (card interest + growth given up). Shorter is better:</p>
          <div class="bars">${bars}</div><p class="muted small center">Months of shield</p>
          <p>Bad years happen. Planners suggest 3–6 months because it protects you in most years without parking too much money in cash.</p>`);
      };
      step();
    };
  }

  // ---- mini-game: put things in order
  function gameOrder(g, el, finish) {
    const list = g.mode === "debt" ? g.debts.map((d, i) => ({ i, label: `<b>${d.name}</b> <span class="muted">${fmt(d.balance)} · ${(d.apr * 100).toFixed(1)}% APR · min ${fmt(d.min)}</span>` }))
      : shuffle(g.items.map((d, i) => ({ i, label: `<b>${d.name}</b>` })));
    if (g.mode === "debt") shuffle(list);
    const draw = () => {
      el.innerHTML = `
        <div class="card">
          <ol class="order-list">${list.map((x, k) => `
            <li><span class="pos-num">${k + 1}</span><span class="order-label">${x.label}</span>
              <span class="order-btns"><button class="btn tiny" data-up="${k}" ${k === 0 ? "disabled" : ""} aria-label="Move up">▲</button>
              <button class="btn tiny" data-down="${k}" ${k === list.length - 1 ? "disabled" : ""} aria-label="Move down">▼</button></span></li>`).join("")}</ol>
          <button class="btn primary" id="lock">${g.mode === "debt" ? "Run my payoff plan ▶" : "Lock in my order"}</button>
        </div>`;
      $$("[data-up]", el).forEach((b) => (b.onclick = () => { const k = +b.dataset.up; [list[k - 1], list[k]] = [list[k], list[k - 1]]; draw(); }));
      $$("[data-down]", el).forEach((b) => (b.onclick = () => { const k = +b.dataset.down; [list[k + 1], list[k]] = [list[k], list[k + 1]]; draw(); }));
      $("#lock", el).onclick = () => (g.mode === "debt" ? scoreDebt() : scorePriority());
    };
    const scoreDebt = () => {
      const order = list.map((x) => x.i);
      const mine = CQ.payoffDebts(g.debts, order, g.extra);
      const av = CQ.payoffDebts(g.debts, CQ.avalancheOrder(g.debts), g.extra);
      const sb = CQ.payoffDebts(g.debts, CQ.snowballOrder(g.debts), g.extra);
      const n = mine.interest <= av.interest + 1 ? 3 : mine.interest <= sb.interest + 1 ? 2 : 1;
      const row = (name, r, me) => `<tr class="${me ? "me" : ""}"><td>${name}</td><td>${r.months} months</td><td>${fmt(r.interest)}</td></tr>`;
      $("#lock", el).disabled = true;
      $$("[data-up],[data-down]", el).forEach((b) => (b.disabled = true));
      finish(n, `
        <table class="cmp"><tr><th>Plan</th><th>Debt-free in</th><th>Interest paid</th></tr>
          ${row("Your order", mine, true)}${row("Avalanche (highest APR first)", av)}${row("Snowball (smallest balance first)", sb)}
        </table>
        <p>${n === 3 ? "You found the cheapest path: highest APR first." : n === 2 ? "Solid! Snowball-level savings. Avalanche squeezes out a little more." : `Ordering by APR would save you <b>${fmt(mine.interest - av.interest)}</b>.`}
        After that, the money that was going to debt is free to invest.</p>`);
    };
    const scorePriority = () => {
      let correct = 0;
      list.forEach((x, k) => { if (g.items[x.i].rank === k) correct++; });
      const n = correct === list.length ? 3 : correct >= list.length - 2 ? 2 : 1;
      $("#lock", el).disabled = true;
      $$(".order-list li", el).forEach((li, k) => li.classList.add(g.items[list[k].i].rank === k ? "ok" : "bad"));
      const ideal = g.items.slice().sort((a, b) => a.rank - b.rank).map((x) => `<li>${x.name}</li>`).join("");
      finish(n, `<p><b>${correct} of ${list.length}</b> in the recommended spot.</p><p class="muted small">Recommended order:</p><ol class="ideal">${ideal}</ol>
        <p class="muted small">Free match money first, then kill expensive debt, then use the accounts with the best tax breaks.</p>`);
    };
    draw();
  }

  // ---- mini-game: compound sandbox
  function gameCompound(g, el, finish) {
    const years = g.endAge - g.startAge;
    el.innerHTML = `
      <div class="card compound">
        <div class="sliders">
          <label>Monthly investment <b id="v-mo"></b><input type="range" id="mo" min="0" max="3000" step="50" value="500"></label>
          <label>Expected yearly return <b id="v-ret"></b><input type="range" id="ret" min="3" max="12" step="0.5" value="7"></label>
          <label>Fund fee (expense ratio) <b id="v-fee"></b><input type="range" id="fee" min="0.03" max="1.5" step="0.01" value="1"></label>
        </div>
        <canvas id="chart" width="720" height="300" aria-label="Growth chart"></canvas>
        <div class="stats">
          <div><span class="muted small">At ${g.endAge}</span><b id="s-end"></b></div>
          <div><span class="muted small">You put in</span><b id="s-in"></b></div>
          <div><span class="muted small">Growth</span><b id="s-gr" class="pos"></b></div>
          <div><span class="muted small">Lost to fees</span><b id="s-fee" class="neg"></b></div>
        </div>
        <p id="hint" class="muted"></p>
        <button class="btn primary" id="lock" disabled>Plant the flag 🚩</button>
      </div>`;
    const v = () => ({ mo: +$("#mo", el).value, ret: +$("#ret", el).value / 100, fee: +$("#fee", el).value / 100 });
    const draw = () => {
      const { mo, ret, fee } = v();
      $("#v-mo", el).textContent = fmt(mo);
      $("#v-ret", el).textContent = (ret * 100).toFixed(1) + "%";
      $("#v-fee", el).textContent = (fee * 100).toFixed(2) + "%";
      const s = CQ.compoundSeries({ start: g.startBalance, monthly: mo, annualReturn: ret, fee, years });
      const noFee = CQ.compoundSeries({ start: g.startBalance, monthly: mo, annualReturn: ret, fee: 0, years });
      const end = s.at(-1);
      $("#s-end", el).textContent = fmt(end.balance);
      $("#s-in", el).textContent = fmt(end.contributed);
      $("#s-gr", el).textContent = fmt(end.balance - end.contributed);
      $("#s-fee", el).textContent = fmt(noFee.at(-1).balance - end.balance);
      lineChart($("#chart", el), [
        { pts: s.map((p) => p.balance), color: "#3fb68b", label: "Balance" },
        { pts: s.map((p) => p.contributed), color: "#8a94a6", label: "Your deposits" },
      ], { goal: g.goal, xLabels: s.map((p, i) => (i % 5 === 0 ? g.startAge + i : "")) });
      const hit = end.balance >= g.goal;
      $("#lock", el).disabled = !hit;
      $("#hint", el).innerHTML = hit ? (ret > 0.08 ? "⚠️ Summit reached, but above 8% is an optimistic assumption. Try planning with 6–8%." : fee > 0.002 ? "Summit reached! Now drop the fee and watch what happens." : "🏔️ Summit reached with realistic returns and low fees.")
        : `${fmt(g.goal - end.balance)} short of the summit.`;
    };
    $$("input", el).forEach((i) => (i.oninput = draw));
    draw();
    $("#lock", el).onclick = () => {
      const { mo, ret, fee } = v();
      let n = 1;
      if (fee <= 0.002) n++;
      if (ret <= 0.08) n++;
      $$("input", el).forEach((i) => (i.disabled = true));
      $("#lock", el).disabled = true;
      finish(n, `<p>You need about <b>${fmt(mo)}/month</b> at ${(ret * 100).toFixed(1)}% with a ${(fee * 100).toFixed(2)}% fee.
        ${n < 3 ? "For 3 stars: plan with a return of 8% or less <i>and</i> a fee of 0.20% or less." : "Realistic and efficient. That's a plan you can trust."}</p>
        <p class="muted small">Your 401(k) match counts toward the monthly number. A 50% match on 6% of a $110k salary adds about ${fmt(275)}/month for free.</p>`);
    };
  }

  // ---------------------------------------------------------------- quiz
  function renderQuiz(c, stage, done) {
    const qs = c.quiz;
    let i = 0, right = 0;
    const draw = () => {
      if (i >= qs.length) {
        const pct = right / qs.length;
        const st = chap(c.id);
        const gained = Math.max(0, right * 15 - st.xpQuiz);
        if (gained) { st.xpQuiz += gained; addXp(gained, "quiz"); }
        const firstPass = pct >= 0.6 && st.quiz < 0.6;
        st.quiz = Math.max(st.quiz, pct);
        persist();
        const idx = CHAPTERS.indexOf(c);
        stage.innerHTML = `
          <div class="card result">
            <h3>${pct >= 0.6 ? "🏆 World cleared!" : "Almost there"}</h3>
            <p>You got <b>${right} of ${qs.length}</b> (${Math.round(pct * 100)}%). ${pct >= 0.6 ? "" : "Score 60% or more to unlock the next world."}</p>
            ${firstPass && idx < CHAPTERS.length - 1 ? `<p>🔓 Unlocked: <b>${CHAPTERS[idx + 1].title}</b></p>` : ""}
            ${firstPass && bossUnlocked() ? "<p>🐉 The Final Boss is open!</p>" : ""}
            <div class="row"><button class="btn" id="retry">Retry quiz</button><button class="btn primary" id="toq">Real-life quests →</button></div>
          </div>`;
        $("#retry").onclick = () => renderQuiz(c, stage, done);
        $("#toq").onclick = done;
        return;
      }
      const q = qs[i];
      stage.innerHTML = `
        <div class="card quiz">
          <div class="muted small">Question ${i + 1} of ${qs.length}</div>
          <h3>${q.q}</h3>
          <div class="answers">${q.a.map((a, k) => `<button class="answer" data-k="${k}">${a}</button>`).join("")}</div>
          <div id="why"></div>
        </div>`;
      $$(".answer").forEach((b) => (b.onclick = () => {
        const k = +b.dataset.k;
        $$(".answer").forEach((x) => (x.disabled = true));
        $$(".answer")[q.c].classList.add("ok");
        if (k === q.c) right++; else b.classList.add("bad");
        $("#why").innerHTML = `<p class="why">${k === q.c ? "✅ Correct." : "❌ Not quite."} ${q.why}</p><button class="btn primary" id="qn">${i < qs.length - 1 ? "Next →" : "Finish"}</button>`;
        $("#qn").onclick = () => { i++; draw(); };
      }));
    };
    draw();
  }

  // ---------------------------------------------------------------- quests
  function questItem(q) {
    return `<label class="quest ${save.quests[q.id] ? "done" : ""}">
      <input type="checkbox" data-q="${q.id}" ${save.quests[q.id] ? "checked" : ""}>
      <span>${q.text}</span><em>+${q.xp} XP</em></label>`;
  }
  function wireQuests(root, all) {
    $$("[data-q]", root).forEach((cb) => (cb.onchange = () => {
      const q = all.find((x) => x.id === cb.dataset.q);
      if (cb.checked) {
        save.quests[q.id] = new Date().toISOString().slice(0, 10);
        addXp(q.xp, "real-life quest");
      } else {
        delete save.quests[q.id];
        save.xp = Math.max(0, save.xp - q.xp);
        renderHud();
      }
      persist();
      cb.closest(".quest").classList.toggle("done", cb.checked);
    }));
  }
  function renderChapterQuests(c, stage, idx) {
    stage.innerHTML = `
      <div class="card">
        <h3>📜 Do this in real life</h3>
        <p class="muted">These are the moves that actually change your family's future. Check them off as you go; they're saved on this device.</p>
        <div class="quest-list">${c.quests.map(questItem).join("")}</div>
        <div class="row">
          <button class="btn" data-go="map">Back to map</button>
          ${idx < CHAPTERS.length - 1 && unlocked(idx + 1) ? `<button class="btn primary" data-go="chapter" data-arg="${CHAPTERS[idx + 1].id}">Next world: ${CHAPTERS[idx + 1].title} →</button>` : ""}
          ${idx === CHAPTERS.length - 1 && bossUnlocked() ? `<button class="btn primary" data-go="sim">Face the Final Boss 🐉</button>` : ""}
        </div>
      </div>`;
    wireQuests(stage, c.quests);
  }

  function renderQuestLog() {
    const all = CHAPTERS.flatMap((c) => c.quests);
    const done = all.filter((q) => save.quests[q.id]).length;
    app.innerHTML = `
      <section class="questlog">
        <h2>📜 Quest Log</h2>
        <p class="muted">${done} of ${all.length} real-life quests complete. Print this page for the fridge if that helps.</p>
        <div class="meter wide"><div style="width:${(done / all.length) * 100}%"></div></div>
        ${CHAPTERS.map((c) => `<div class="card"><h3>${c.icon} ${c.title}</h3><div class="quest-list">${c.quests.map(questItem).join("")}</div></div>`).join("")}
        <div class="card"><h3>📏 ${LIMITS.year} account limits cheat sheet</h3>
          <table class="cmp">
            <tr><td>401(k) / 403(b) / TSP</td><td>${fmt(LIMITS.k401)} · +${fmt(LIMITS.k401Catch50)} at 50+ · +${fmt(LIMITS.k401Catch60)} at 60–63</td></tr>
            <tr><td>IRA (Roth or Traditional)</td><td>${fmt(LIMITS.ira)} · +${fmt(LIMITS.iraCatch50)} at 50+</td></tr>
            <tr><td>Roth IRA income phase-out (married)</td><td>${fmt(LIMITS.rothPhaseMfj[0])}–${fmt(LIMITS.rothPhaseMfj[1])}</td></tr>
            <tr><td>HSA</td><td>${fmt(LIMITS.hsaSelf)} self · ${fmt(LIMITS.hsaFamily)} family · +${fmt(LIMITS.hsaCatch55)} at 55+</td></tr>
            <tr><td>Trump Account (per child under 18)</td><td>${fmt(LIMITS.trumpAccount)}/year</td></tr>
            <tr><td>529 gift without filing (2026)</td><td>${fmt(LIMITS.giftExclusion)} per giver per child · 5-year superfund ${fmt(LIMITS.giftExclusion * 5)}</td></tr>
          </table>
          <p class="muted small">Sources: IRS IR-2026-136 (retirement, Nov 2026) and Rev. Proc. 2026-24 (HSA). Limits change yearly.</p>
        </div>
      </section>`;
    wireQuests(app, all);
  }

  // ---------------------------------------------------------------- boss: life sim
  let sim = null;

  function newSim() {
    const seed = Math.floor(Math.random() * 1e9);
    sim = { seed, rand: CQ.rng(seed), s: CQ.defaultFamily(), plan: CQ.defaultPlan(), history: [], over: false };
    sim.history.push({ age: sim.s.age, nw: CQ.netWorth(sim.s), ret: CQ.retirementAssets(sim.s) });
  }

  function renderSim() {
    if (!sim) return renderSimIntro();
    const { s, plan } = sim;
    if (s.age >= 65) return renderSimEnd();
    const months = s.cash / (CQ.annualExpenses(s) / 12);
    const kidsIcons = s.kids.map((k) => `<span class="kid" title="Age ${k}">${k < 18 ? "🧒" : k < 22 ? "🎓" : "🧑‍💼"}<small>${k}</small></span>`).join("");
    app.innerHTML = `
      <section class="sim">
        <div class="sim-top">
          <h2>🐉 Life Run · Age ${s.age}</h2>
          <div class="muted small">Year ${s.year + 1} of 20 · Seed ${sim.seed}</div>
        </div>
        <div class="sim-grid">
          <div class="card status">
            <h3>Your family</h3>
            <div class="kids">${kidsIcons}</div>
            <dl>
              <dt>Household pay</dt><dd>${fmt(s.salary)}</dd>
              <dt>Yearly spending</dt><dd>${fmt(CQ.annualExpenses(s))}</dd>
              <dt>Cash (emergency)</dt><dd>${fmt(s.cash)} <small class="${months >= 3 ? "pos" : "neg"}">${months.toFixed(1)} mo</small></dd>
              <dt>401(k)</dt><dd>${fmt(s.k401)}</dd>
              <dt>Roth IRA</dt><dd>${fmt(s.roth)}</dd>
              <dt>HSA</dt><dd>${fmt(s.hsa)}</dd>
              <dt>Brokerage</dt><dd>${fmt(s.brokerage)}</dd>
              <dt>529s</dt><dd>${s.k529.map((v) => fmt(v)).join(" · ")}</dd>
              <dt>Credit card</dt><dd class="${s.card > 0 ? "neg" : ""}">${fmt(s.card)}</dd>
              <dt>Car loan</dt><dd class="${s.car > 0 ? "neg" : ""}">${fmt(s.car)}</dd>
              ${s.kidLoans > 0 ? `<dt>Kids' student loans</dt><dd class="neg">${fmt(s.kidLoans)}</dd>` : ""}
              <dt class="strong">Net worth</dt><dd class="strong">${fmt(CQ.netWorth(s))}</dd>
            </dl>
            <div class="muted small">Happiness</div>
            <div class="meter happy"><div style="width:${s.happiness}%"></div></div>
          </div>
          <div class="card plan">
            <h3>This year's plan</h3>
            ${["k401Pct", "rothYr", "hsaYr", "k529Mo", "extraDebtMo", "efMonths"].map((k) => planSlider(k)).join("")}
            <div id="preview"></div>
            <button class="btn primary big" id="live">Live age ${s.age} ▶</button>
          </div>
        </div>
        <div class="card">
          <h3>Net worth over time</h3>
          <canvas id="nw" width="900" height="220"></canvas>
        </div>
        <div class="card"><h3>Timeline</h3><ul class="timeline">${sim.history.slice(1).reverse().map((h) => `<li><b>${h.age - 1}</b> ${h.msg}</li>`).join("") || "<li class='muted'>Your story starts here. Set your plan and live the first year.</li>"}</ul></div>
      </section>`;
    $$(".plan input[type=range]").forEach((r) => (r.oninput = () => { plan[r.dataset.k] = +r.value; updatePlanUI(); }));
    updatePlanUI();
    $("#live").onclick = liveYear;
    lineChart($("#nw"), [
      { pts: sim.history.map((h) => h.nw), color: "#3fb68b", label: "Net worth" },
      { pts: sim.history.map((h) => h.ret), color: "#f0b429", label: "Retirement assets" },
    ], { xLabels: sim.history.map((h) => h.age), minX: 20 });
  }

  // Plan slider definitions: [label, min, max, step, description]
  function sliderDef(k) {
    const { s, plan } = sim;
    const v = plan[k];
    switch (k) {
      case "k401Pct": return ["401(k) contribution", 0, 30, 1, `${v}% = ${fmt(Math.min(s.salary * v / 100, CQ.k401Cap(s.age)))}/yr ${v >= CQ.MATCH.upTo * 100 ? "· full match ✅" : '· <span class="neg">missing free match!</span>'}`];
      case "rothYr": return ["Roth IRA", 0, CQ.iraCap(s.age), 100, `${fmt(v)}/yr (max ${fmt(CQ.iraCap(s.age))})`];
      case "hsaYr": return ["HSA (family plan)", 0, CQ.hsaCap(s.age), 250, `${fmt(v)}/yr (max ${fmt(CQ.hsaCap(s.age))})`];
      case "k529Mo": return ["529s (split across kids under 18)", 0, 1500, 25, `${fmt(v)}/mo`];
      case "extraDebtMo": return ["Extra debt payoff", 0, 1500, 25, `${fmt(v)}/mo${s.card + s.car <= 0 ? " · no debt left" : ""}`];
      case "efMonths": return ["Emergency fund target", 1, 9, 1, `${v} months of spending`];
    }
  }

  function planSlider(k) {
    const [label, min, max, step, desc] = sliderDef(k);
    return `<label class="pslider"><span>${label}</span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${sim.plan[k]}"><small id="d-${k}">${desc}</small></label>`;
  }

  function updatePlanUI() {
    for (const k of Object.keys(sim.plan)) { const d = $("#d-" + k); if (d) d.innerHTML = sliderDef(k)[4]; }
    const pv = CQ.previewYear(sim.s, sim.plan);
    $("#preview").className = "preview " + (pv.left >= 0 ? "pos" : "neg");
    $("#preview").innerHTML = `Projected cash flow this year: <b>${fmt(pv.left)}</b>
      <div class="small">${pv.left >= 0 ? "Surplus refills your emergency fund first. Beyond your target, unplanned money mostly drifts into spending, so put it to work." : "You're spending more than you make. The gap comes out of savings, then goes on the credit card at 23%."}</div>`;
  }

  function renderSimIntro() {
    app.innerHTML = `
      <section class="card sim-intro">
        <h2>🐉 Final Boss: Life Run</h2>
        <p>You're 45 with three kids (14, 11 and 7). Household pay is ${fmt(110000)}. You have ${fmt(85000)} in a 401(k), a little cash,
        a ${fmt(7000)} credit card balance and a car loan. Your employer matches 50% of your 401(k) contributions up to 6% of pay.</p>
        <p>Each year you set a plan, then life happens: raises, broken cars, braces, market crashes. Kids head to college at 18
        (about ${fmt(24000)}/year after typical aid, rising 4% a year). At 65, you're graded on:</p>
        <ul>
          <li><b>Retirement readiness (60 pts)</b>: savings versus 25× the gap between your spending and Social Security</li>
          <li><b>College funded (20 pts)</b>: how much was paid without student loans</li>
          <li><b>Debt-free (10 pts)</b> and <b>happiness (10 pts)</b></li>
        </ul>
        <p class="muted small">Simplified on purpose: one blended tax rate, made-up market returns averaging about 7%, ${LIMITS.year} contribution limits held flat.</p>
        <button class="btn primary big" id="start">Begin at age 45</button>
      </section>`;
    $("#start").onclick = () => { newSim(); renderSim(); };
  }

  function liveYear() {
    const { s, plan, rand } = sim;
    const ev = CQ.rollEvent(s, rand);
    const proceed = (evMsg, ev) => {
      const mr = CQ.marketYear(rand);
      const rep = CQ.stepYear(s, plan, mr);
      const bits = [];
      if (ev) bits.push(`${ev.icon} <b>${ev.title}.</b> ${evMsg}`);
      bits.push(`Market ${rep.marketReturn >= 0 ? "+" : ""}${(rep.marketReturn * 100).toFixed(0)}%.`);
      if (rep.collegeBill > 0) bits.push(`🎓 College bills: ${fmt(rep.collegeBill)}.`);
      if (rep.left < 0) bits.push(`<span class="neg">Short ${fmt(-rep.left)}: covered by savings or the card.</span>`);
      if (rep.leaked > 500) bits.push(`<span class="muted">${fmt(rep.leaked)} of unplanned surplus drifted into spending.</span>`);
      if (s.card <= 0 && rep.cardInt > 0) bits.push("💳 Credit card paid off!");
      sim.history.push({ age: s.age, nw: CQ.netWorth(s), ret: CQ.retirementAssets(s), msg: bits.join(" ") });
      closeModal();
      renderSim();
    };
    if (!ev) return proceed("", null);
    if (ev.auto) {
      const msg = ev.auto(s, rand);
      const m = modal(`<div class="ev-icon">${ev.icon}</div><h3>${ev.title}</h3><p>${ev.text}</p><p class="muted">${msg}</p><button class="btn primary" id="ok">Continue</button>`);
      $("#ok", m).onclick = () => proceed(msg, ev);
    } else {
      const m = modal(`<div class="ev-icon">${ev.icon}</div><h3>${ev.title}</h3><p>${ev.text}</p>
        <div class="choices">${ev.choices.map((c, k) => `<button class="btn choice" data-k="${k}">${c.label}</button>`).join("")}</div>`);
      $$(".choice", m).forEach((b) => (b.onclick = () => {
        const c = ev.choices[+b.dataset.k];
        const msg = c.apply(s, rand, plan);
        proceed(`You chose "${c.label}". ${msg}`, ev);
      }));
    }
  }

  function renderSimEnd() {
    const { s } = sim;
    const sc = CQ.finalScore(s);
    if (!sim.over) {
      sim.over = true;
      save.sim.runs++;
      if (sc.points > save.sim.bestPoints) { save.sim.bestPoints = sc.points; save.sim.bestGrade = sc.grade; }
      persist();
      addXp(sc.points * 3, `Life Run grade ${sc.grade}`);
    }
    const tips = [];
    if (s.matchMissed > 1) tips.push(`You left <b>${fmt(s.matchMissed)}</b> of free employer match on the table. Always contribute at least to the match.`);
    if (s.leaked > 20000) tips.push(`<b>${fmt(s.leaked)}</b> of surplus drifted into spending. Raising automatic contributions as the kids leave home captures it.`);
    if (s.soldInCrash) tips.push("Selling during the crash meant missing the rebound. Staying invested is usually the winning move.");
    if (s.kidLoans > 0) tips.push(`The kids borrowed <b>${fmt(s.kidLoans)}</b>. Earlier, steadier 529 deposits (and grandparent gifts) shrink that.`);
    if (s.card > 0) tips.push("You retired with credit card debt. Paying it down early frees up cash flow for decades.");
    if (sc.readiness >= 1) tips.push("Your retirement savings cover the gap. Nice work.");
    app.innerHTML = `
      <section class="card sim-end">
        <div class="grade grade-${sc.grade}">${sc.grade}</div>
        <h2>Age 65: you made it!</h2>
        <p class="muted">${sc.points} points · best ${save.sim.bestGrade} (${save.sim.bestPoints})</p>
        <div class="stats">
          <div><span class="muted small">Retirement savings</span><b>${fmt(sc.assets)}</b></div>
          <div><span class="muted small">Target (25× the gap)</span><b>${fmt(sc.need)}</b></div>
          <div><span class="muted small">Readiness</span><b class="${sc.readiness >= 1 ? "pos" : "neg"}">${Math.round(sc.readiness * 100)}%</b></div>
          <div><span class="muted small">College paid without loans</span><b>${Math.round(sc.college * 100)}%</b></div>
          <div><span class="muted small">Debt-free</span><b>${sc.debtFree ? "Yes ✅" : "No"}</b></div>
          <div><span class="muted small">Happiness</span><b>${Math.round(s.happiness)}/100</b></div>
        </div>
        <p class="muted small">Yearly spending in retirement about ${fmt(sc.spend)}; estimated Social Security ${fmt(sc.ss)}. Figures are in future dollars, after 20 years of 3% inflation.</p>
        <h3>What made the difference</h3>
        <ul>${tips.map((t) => `<li>${t}</li>`).join("")}</ul>
        <canvas id="nw" width="900" height="220"></canvas>
        <div class="row"><button class="btn" data-go="map">Back to map</button><button class="btn primary" id="again">Play again (new life)</button></div>
      </section>`;
    lineChart($("#nw"), [
      { pts: sim.history.map((h) => h.nw), color: "#3fb68b", label: "Net worth" },
      { pts: sim.history.map((h) => h.ret), color: "#f0b429", label: "Retirement assets" },
    ], { xLabels: sim.history.map((h) => h.age), minX: 20 });
    $("#again").onclick = () => { newSim(); renderSim(); };
  }

  // ---------------------------------------------------------------- helpers
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function lineChart(canvas, series, opts = {}) {
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.width, H = canvas.height;
    if (!canvas.dataset.scaled) {
      canvas.style.width = "100%";
      canvas.style.aspectRatio = `${W} / ${H}`;
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.dataset.scaled = "1";
      canvas.dataset.w = W; canvas.dataset.h = H;
    }
    const w = +canvas.dataset.w, h = +canvas.dataset.h;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const pad = { l: 70, r: 14, t: 14, b: 28 };
    const n = Math.max(opts.minX || 0, ...series.map((s) => s.pts.length - 1));
    const all = series.flatMap((s) => s.pts).concat(opts.goal ? [opts.goal] : []);
    const maxY = Math.max(1, ...all) * 1.08;
    const minY = Math.min(0, ...all);
    const X = (i) => pad.l + (i / Math.max(1, n)) * (w - pad.l - pad.r);
    const Y = (v) => pad.t + (1 - (v - minY) / (maxY - minY)) * (h - pad.t - pad.b);
    const css = getComputedStyle(document.body);
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillStyle = css.getPropertyValue("--muted") || "#888";
    ctx.strokeStyle = css.getPropertyValue("--grid") || "#333";
    ctx.lineWidth = 1;
    for (let k = 0; k <= 4; k++) {
      const v = minY + ((maxY - minY) * k) / 4;
      const y = Y(v);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      ctx.fillText(v >= 1e6 ? "$" + (v / 1e6).toFixed(1) + "M" : "$" + Math.round(v / 1000) + "k", 6, y + 4);
    }
    (opts.xLabels || []).forEach((l, i) => { if (l !== "") ctx.fillText(String(l), X(i) - 8, h - 8); });
    if (opts.goal) {
      ctx.setLineDash([6, 5]); ctx.strokeStyle = "#e5735c";
      ctx.beginPath(); ctx.moveTo(pad.l, Y(opts.goal)); ctx.lineTo(w - pad.r, Y(opts.goal)); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = "#e5735c"; ctx.fillText("Summit " + fmt(opts.goal), w - pad.r - 120, Y(opts.goal) - 6);
    }
    series.forEach((s, si) => {
      ctx.strokeStyle = s.color; ctx.lineWidth = 2.5;
      ctx.beginPath();
      s.pts.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))));
      ctx.stroke();
      ctx.fillStyle = s.color;
      ctx.fillText("● " + s.label, pad.l + 8 + si * 150, pad.t + 12);
    });
  }

  // ---------------------------------------------------------------- boot
  go("title");
})();
