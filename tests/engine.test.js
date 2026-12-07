// Run with: node tests/engine.test.js
const assert = require("assert");
require("../js/content.js");
require("../js/engine.js");
const CQ = globalThis.CQ;

function run(plan, seed, pickBest) {
  const s = CQ.defaultFamily();
  const rand = CQ.rng(seed);
  for (let y = 0; y < 20; y++) {
    const ev = CQ.rollEvent(s, rand);
    if (ev) {
      if (ev.auto) ev.auto(s, rand);
      else {
        const c = ev.choices.find((c) => !!c.best === pickBest);
        c.apply(s, rand, plan);
      }
    }
    const mr = CQ.marketYear(rand);
    CQ.stepYear(s, plan, mr);
  }
  return { s, score: CQ.finalScore(s) };
}

// Compounding: $1,500/mo for 20 years at 7% ≈ $781k
const fv = CQ.compoundSeries({ start: 0, monthly: 1500, annualReturn: 0.07, years: 20 }).at(-1).balance;
assert(Math.abs(fv - 781000) < 3000, "compound FV " + fv);

// Debt: avalanche never costs more interest than snowball
const debts = CQ.CHAPTERS.find((c) => c.id === "debt").game.debts;
const av = CQ.payoffDebts(debts, CQ.avalancheOrder(debts), 600);
const sb = CQ.payoffDebts(debts, CQ.snowballOrder(debts), 600);
assert(av.interest <= sb.interest + 0.01, "avalanche <= snowball");
assert(av.months > 0 && av.months < 120);
console.log("debt avalanche", Math.round(av.interest), av.months, "snowball", Math.round(sb.interest), sb.months);

// Storm: bigger shield, less interest
assert(CQ.stormCost(36000, [5000, 9000], 0.24).interest === 0);
assert(CQ.stormCost(0, [5000], 0.24).interest > 1000);

// Limits
assert.strictEqual(CQ.k401Cap(45), 25500);
assert.strictEqual(CQ.k401Cap(52), 34000);
assert.strictEqual(CQ.k401Cap(61), 37250);
assert.strictEqual(CQ.k401Cap(64), 34000);

// Sim: a disciplined plan should beat a weak one across seeds
let goodWins = 0;
const grades = { good: [], weak: [] };
for (let seed = 1; seed <= 30; seed++) {
  const good = run({ k401Pct: 12, rothYr: 3000, hsaYr: 3000, k529Mo: 250, extraDebtMo: 300, efMonths: 4 }, seed, true);
  const weak = run({ k401Pct: 2, rothYr: 0, hsaYr: 0, k529Mo: 0, extraDebtMo: 0, efMonths: 1 }, seed, false);
  if (good.score.points > weak.score.points) goodWins++;
  grades.good.push(good.score.grade); grades.weak.push(weak.score.grade);
  for (const r of [good, weak]) for (const k of ["cash", "k401", "roth", "hsa", "brokerage", "card", "car"]) assert(Number.isFinite(r.s[k]), k);
}
console.log("good grades", grades.good.join(""));
console.log("weak grades", grades.weak.join(""));
const d = run(CQ.defaultPlan(), 7, true);
for (const sd of [1,2,3,4,5]) { const r = run(CQ.defaultPlan(), sd, true); console.log("default", sd, r.score.grade, Math.round(r.score.assets), Math.round(r.score.need), Math.round(r.s.card), Math.round(r.s.kidLoans), r.s.happiness); }
console.log("default plan sample", d.score, Math.round(CQ.netWorth(d.s)));
assert(goodWins >= 28, "good plan wins " + goodWins);
console.log("all engine tests passed");
