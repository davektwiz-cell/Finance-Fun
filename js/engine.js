/* Compound Quest — pure math and simulation. No DOM here, so it can be tested in Node. */
(function (global) {
  "use strict";

  // Small seeded RNG (mulberry32) so a run can be replayed with the same seed.
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function normal(rand) {
    let u = 0, v = 0;
    while (u === 0) u = rand();
    while (v === 0) v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  /** Future value of a starting balance plus monthly deposits. Returns yearly balances. */
  function compoundSeries({ start, monthly, annualReturn, fee = 0, years }) {
    const r = (annualReturn - fee) / 12;
    let bal = start;
    let contributed = start;
    const out = [{ year: 0, balance: bal, contributed }];
    for (let y = 1; y <= years; y++) {
      for (let m = 0; m < 12; m++) {
        bal = bal * (1 + r) + monthly;
        contributed += monthly;
      }
      out.push({ year: y, balance: bal, contributed });
    }
    return out;
  }

  /**
   * Month-by-month debt payoff. `order` is an array of indexes into debts: the
   * first unpaid debt in the order gets all extra money, and freed-up minimums roll forward.
   */
  function payoffDebts(debts, order, extra) {
    const bal = debts.map((d) => d.balance);
    let months = 0;
    let interest = 0;
    const paidOffMonth = debts.map(() => null);
    const budget = debts.reduce((s, d) => s + d.min, 0) + extra;
    while (bal.some((b) => b > 0.005) && months < 600) {
      months++;
      for (let i = 0; i < bal.length; i++) {
        if (bal[i] > 0) {
          const int = (bal[i] * debts[i].apr) / 12;
          bal[i] += int;
          interest += int;
        }
      }
      let money = budget;
      for (let i = 0; i < bal.length; i++) {
        if (bal[i] > 0) {
          const pay = Math.min(debts[i].min, bal[i], money);
          bal[i] -= pay;
          money -= pay;
        }
      }
      for (const i of order) {
        if (money <= 0) break;
        if (bal[i] > 0) {
          const pay = Math.min(bal[i], money);
          bal[i] -= pay;
          money -= pay;
        }
      }
      for (let i = 0; i < bal.length; i++) {
        if (bal[i] <= 0.005 && paidOffMonth[i] === null) {
          bal[i] = 0;
          paidOffMonth[i] = months;
        }
      }
    }
    return { months, interest, paidOffMonth };
  }

  const avalancheOrder = (debts) => debts.map((_, i) => i).sort((a, b) => debts[b].apr - debts[a].apr);
  const snowballOrder = (debts) => debts.map((_, i) => i).sort((a, b) => debts[a].balance - debts[b].balance);

  /** Storm Run: the shield absorbs costs, the rest goes on a card, paid off over 24 months. */
  function stormCost(shield, costs, apr) {
    let fund = shield;
    let onCard = 0;
    for (const c of costs) {
      const fromFund = Math.min(fund, c);
      fund -= fromFund;
      onCard += c - fromFund;
    }
    // Interest paid clearing the card with a 24-month fixed payment.
    const r = apr / 12;
    const pmt = onCard > 0 ? (onCard * r) / (1 - Math.pow(1 + r, -24)) : 0;
    const interest = pmt * 24 - onCard;
    return { fundLeft: fund, onCard, interest };
  }

  // ---------------------------------------------------------------------------
  // Life simulation: ages 45 → 65 with three kids.
  // ---------------------------------------------------------------------------
  const L = () => global.CQ.LIMITS;

  function defaultFamily() {
    return {
      age: 45,
      salary: 110000,           // household gross
      kids: [14, 11, 7],
      cash: 4000,
      k401: 85000,
      roth: 12000,
      hsa: 3000,
      brokerage: 0,
      k529: [6000, 3000, 1000],
      card: 7000, cardApr: 0.229,
      car: 14000, carApr: 0.075, carPmt: 4200,
      living: 52000,            // annual household spending without kids (ex-debt), today's dollars
      lifestyle: 1.0,
      kidLoans: 0,
      happiness: 70,
      log: [],
      matchMissed: 0,
      totalContrib: 0,
      soldInCrash: false,
      year: 0,
    };
  }

  function defaultPlan() {
    return { k401Pct: 6, rothYr: 0, hsaYr: 0, k529Mo: 150, extraDebtMo: 200, efMonths: 3 };
  }

  const MATCH = { rate: 0.5, upTo: 0.06 };
  const TAX = 0.18;               // simplified effective income + payroll tax after credits for a family of five
  const CASH_RATE = 0.035;
  const INFLATION = 0.03;
  const RAISE = 0.03;
  const COLLEGE_NET = 24000;       // per year, today's dollars, after typical aid
  const COLLEGE_INFL = 0.04;

  function k401Cap(age) {
    const l = L();
    if (age >= 60 && age <= 63) return l.k401 + l.k401Catch60;
    if (age >= 50) return l.k401 + l.k401Catch50;
    return l.k401;
  }
  const iraCap = (age) => L().ira + (age >= 50 ? L().iraCatch50 : 0);
  const hsaCap = (age) => L().hsaFamily + (age >= 55 ? L().hsaCatch55 : 0);

  const KID_COST = 4500;           // extra yearly cost per kid living at home (under 18)

  function annualExpenses(s) {
    const kidsHome = s.kids.filter((k) => k < 18).length;
    return (s.living + KID_COST * kidsHome) * s.lifestyle * Math.pow(1 + INFLATION, s.year);
  }

  function netWorth(s) {
    return s.cash + s.k401 + s.roth + s.hsa + s.brokerage + s.k529.reduce((a, b) => a + b, 0) - s.card - s.car;
  }

  function retirementAssets(s) {
    return s.k401 + s.roth + s.hsa + s.brokerage + Math.max(0, s.cash - annualExpenses(s) / 2);
  }

  // Events can have choices. `apply(state, rand)` mutates and returns a short message.
  const EVENTS = [
    { id: "raise", p: 0.22, icon: "📈", title: "Promotion!", text: "Household income jumps 8%. What do you do with it?",
      choices: [
        { label: "Upgrade the lifestyle", apply: (s) => { s.salary *= 1.08; s.lifestyle *= 1.07; s.happiness += 6; return "New SUV, bigger vacations. Expenses rose almost as much as pay."; } },
        { label: "Save half, enjoy half", apply: (s, r, plan) => { s.salary *= 1.08; s.lifestyle *= 1.03; plan.k401Pct = Math.min(plan.k401Pct + 2, 30); s.happiness += 4; return "Your 401(k) went up 2% of pay and you still got a nicer summer."; }, best: true },
      ] },
    { id: "car", p: 0.14, icon: "🚗", title: "The minivan dies", text: "Repairs won't save it. You need another car.",
      choices: [
        { label: "New SUV, $45k loan", apply: (s) => { s.car += 45000; s.carPmt = 9800; s.carApr = 0.079; s.happiness += 3; return "Shiny, but $9,800/yr in payments for 5+ years."; } },
        { label: "Reliable used car, $16k", apply: (s) => { payCash(s, 16000); return "Bought a 4-year-old car. It'll run for a decade."; }, best: true },
      ] },
    { id: "medical", p: 0.12, icon: "🏥", title: "Medical bills", text: "A surgery hits the out-of-pocket max: $7,500.",
      auto: (s) => { const fromHsa = Math.min(s.hsa, 7500); s.hsa -= fromHsa; payCash(s, 7500 - fromHsa); return fromHsa > 0 ? `HSA covered ${fmt(fromHsa)} tax-free.` : "Paid from cash. An HSA would have helped."; } },
    { id: "layoff", p: 0.07, icon: "📦", title: "Laid off", text: "Your job is cut. It takes 4 months to land a new one.",
      auto: (s) => { const lost = s.salary * 0.33 * (1 - TAX); payCash(s, lost * 0.75); s.happiness -= 8; return `Lost about ${fmt(lost)} of take-home pay. Your emergency fund took the hit.`; } },
    { id: "crash", p: 0.10, icon: "📉", title: "Market crash", text: "Stocks drop 30% in a few weeks. The news is terrifying.",
      choices: [
        { label: "Sell and wait it out in cash", apply: (s) => { s._crash = "sold"; s.soldInCrash = true; s.happiness -= 2; return "You sold low. The rebound happened without you."; } },
        { label: "Hold and keep investing", apply: (s) => { s._crash = "held"; return "You bought shares on sale. Patience pays."; }, best: true },
      ] },
    { id: "braces", p: 0.12, icon: "🦷", title: "Braces", text: "Orthodontist says one of the kids needs braces: $6,000.",
      auto: (s) => { payCash(s, 6000); return "Paid $6,000 for a great smile."; } },
    { id: "inherit", p: 0.05, icon: "🎁", title: "Small inheritance", text: "A relative leaves you $25,000.",
      choices: [
        { label: "Family trip to Europe", apply: (s) => { s.happiness += 10; s.cash += 5000; return "Unforgettable memories, $20k spent."; } },
        { label: "Pay debt, invest the rest", apply: (s) => { let m = 25000; const c = Math.min(s.card, m); s.card -= c; m -= c; s.brokerage += m; s.happiness += 3; return "Debt cut and the rest is compounding."; }, best: true },
      ] },
    { id: "roof", p: 0.10, icon: "🏚️", title: "Home repair", text: "The roof needs replacing: $14,000.",
      auto: (s) => { payCash(s, 14000); return "New roof. Good thing homes don't need those often."; } },
    { id: "bonus", p: 0.12, icon: "💵", title: "Year-end bonus", text: "You get a $6,000 bonus after taxes.",
      choices: [
        { label: "Spend it", apply: (s) => { s.happiness += 4; return "Fun upgrades around the house."; } },
        { label: "Split it: 529s and Roth", apply: (s) => { const each = 4000 / s.k529.length; s.k529 = s.k529.map((v) => v + each); s.roth += 2000; s.happiness += 2; return "Every kid's 529 got a boost."; }, best: true },
      ] },
    { id: "grandparents", p: 0.10, icon: "👵", title: "Grandparents want to help", text: "They offer $3,000 per grandkid.",
      choices: [
        { label: "Ask for 529 deposits", apply: (s) => { s.k529 = s.k529.map((v) => v + 3000); s.happiness += 2; return "529 gifts may also give them a state tax break."; }, best: true },
        { label: "Take it as cash gifts", apply: (s) => { s.cash += 3000; s.happiness += 4; return "Most of it got spent on toys and gadgets."; } },
      ] },
  ];

  function fmt(n) { return (n < 0 ? "-$" : "$") + Math.round(Math.abs(n)).toLocaleString("en-US"); }

  function payCash(s, amt) {
    const fromCash = Math.min(Math.max(s.cash, 0), amt);
    s.cash -= fromCash;
    s.card += amt - fromCash;
  }

  /** Pick this year's event (or none). */
  function rollEvent(s, rand) {
    const x = rand();
    let acc = 0;
    // Scale so roughly 70% of years have an event.
    const total = EVENTS.reduce((a, e) => a + e.p, 0);
    for (const e of EVENTS) {
      acc += (e.p / total) * 0.75;
      if (x < acc) return e;
    }
    return null;
  }

  /**
   * Advance one year. `marketReturn` is the stock return for the year.
   * Returns a report describing where the money went.
   */
  function stepYear(s, plan, marketReturn) {
    const rep = {};
    const age = s.age;

    // Contributions, respecting limits.
    const k401Wanted = (s.salary * plan.k401Pct) / 100;
    const k401 = Math.min(k401Wanted, k401Cap(age));
    const match = Math.min(k401, s.salary * MATCH.upTo) * MATCH.rate;
    s.matchMissed += s.salary * MATCH.upTo * MATCH.rate - match;
    const hsa = Math.min(plan.hsaYr, hsaCap(age));
    const roth = Math.min(plan.rothYr, iraCap(age));
    const activeKids = s.kids.map((k) => k < 22);
    const k529 = activeKids.map((a, i) => (a && s.kids[i] < 18 ? plan.k529Mo * 12 / s.kids.length : 0));

    const takeHome = (s.salary - k401 - hsa) * (1 - TAX);
    const expenses = annualExpenses(s);

    // Debt: interest then payments.
    const cardInt = s.card * s.cardApr;
    s.card += cardInt;
    const carInt = s.car * s.carApr;
    s.car += carInt;
    let carPay = Math.min(s.car, s.carPmt);
    s.car -= carPay;
    let cardMin = Math.min(s.card, Math.max(s.card * 0.25, 0));
    s.card -= cardMin;
    let extra = Math.min(plan.extraDebtMo * 12, s.card + s.car);
    const extraToCard = Math.min(extra, s.card);
    s.card -= extraToCard;
    s.car -= Math.min(extra - extraToCard, s.car);
    const debtPaid = carPay + cardMin + extra;

    let left = takeHome - expenses - debtPaid - roth - k529.reduce((a, b) => a + b, 0);

    // College bills for kids aged 18–21.
    let collegeBill = 0;
    s.kids.forEach((k, i) => {
      if (k >= 18 && k <= 21) {
        let bill = COLLEGE_NET * Math.pow(1 + COLLEGE_INFL, s.year);
        collegeBill += bill;
        s.collegeCost = (s.collegeCost || 0) + bill;
        const from529 = Math.min(s.k529[i], bill);
        s.k529[i] -= from529;
        bill -= from529;
        // Parents chip in up to $6k/yr from cash flow. The student borrows federal loans
        // (dependent undergrad limits are about $5.5k–$7.5k a year, $31k total). Anything
        // left over lands back on the parents' budget.
        const fromParents = Math.min(bill, 6000);
        bill -= fromParents;
        s.kidLoanBy = s.kidLoanBy || s.kids.map(() => 0);
        const yearCap = k === 18 ? 5500 : k === 19 ? 6500 : 7500;
        const loan = Math.min(bill, yearCap, 31000 - s.kidLoanBy[i]);
        s.kidLoanBy[i] += loan;
        s.kidLoans += loan;
        left -= fromParents + (bill - loan);
      }
    });

    // Grow investments.
    let mr = marketReturn;
    if (s._crash) {
      mr = -0.25;               // the crash year hits everyone
      s._rebound = s._crash;
      delete s._crash;
    } else if (s._rebound) {
      mr = s._rebound === "held" ? 0.28 : 0.02; // sellers sit in cash and miss the bounce
      delete s._rebound;
    }
    rep.marketReturn = mr;
    s.k401 = s.k401 * (1 + mr) + k401 + match;
    s.roth = s.roth * (1 + mr) + roth;
    s.hsa = s.hsa * (1 + mr * 0.8) + hsa;
    s.brokerage = s.brokerage * (1 + mr);
    s.k529 = s.k529.map((v, i) => {
      // Age-based glide path: 90% stocks for little kids, down to 20% at 17+.
      const stock = Math.max(0.2, Math.min(0.9, 0.9 - (s.kids[i] - 5) * 0.06));
      return v * (1 + mr * stock + 0.03 * (1 - stock)) + k529[i];
    });
    s.cash *= 1 + CASH_RATE;

    // Leftover cash: fill emergency fund to target, overflow to brokerage. Shortfall drains cash, then card.
    if (left >= 0) {
      s.cash += left;
    } else {
      payCash(s, -left);
    }
    const efTarget = (expenses / 12) * plan.efMonths;
    if (s.cash > efTarget && s.card > 0) {
      const p = Math.min(s.card, s.cash - efTarget);
      s.card -= p;
      s.cash -= p;
    }
    if (s.cash > efTarget * 1.25) {
      // Money that piles up in checking without a plan tends to get spent (lifestyle creep).
      // 70% of the unplanned surplus leaks away and nudges spending up for good; 30% gets invested.
      const over = s.cash - efTarget;
      const leak = over * 0.7;
      s.brokerage += over - leak;
      s.cash -= over;
      s.living += (leak * 0.06) / Math.pow(1 + INFLATION, s.year);
      rep.overflow = over - leak;
      rep.leaked = leak;
      s.leaked = (s.leaked || 0) + leak;
    }

    s.totalContrib += k401 + roth + hsa + k529.reduce((a, b) => a + b, 0);
    s.salary *= 1 + RAISE;
    s.age += 1;
    s.year += 1;
    s.kids = s.kids.map((k) => k + 1);
    // Happiness drifts with security.
    const months = s.cash / (expenses / 12);
    s.happiness += (months >= 3 ? 1 : -2) + (s.card > 0 ? -2 : 1) + (s.lifestyle > 1.05 ? 1 : 0);
    s.happiness = Math.max(0, Math.min(100, s.happiness));

    Object.assign(rep, { takeHome, expenses, k401, match, roth, hsa, k529: k529.reduce((a, b) => a + b, 0), debtPaid, cardInt, collegeBill, left });
    return rep;
  }

  /** Dry-run a year with a flat market to show the player their cash flow before they commit. */
  function previewYear(s, plan) {
    const copy = JSON.parse(JSON.stringify(s));
    return stepYear(copy, plan, 0);
  }

  /** Market return for a year: about 7% average with realistic swings. */
  function marketYear(rand) {
    return Math.max(-0.35, Math.min(0.4, 0.07 + 0.13 * normal(rand)));
  }

  function finalScore(s) {
    const spend = s.living * s.lifestyle * Math.pow(1 + INFLATION, s.year); // kids are grown: household spending
    const ss = 40000 * Math.pow(1 + INFLATION, s.year);  // simplified household Social Security estimate
    const need = Math.max(0, spend - ss) * 25;           // 4% rule: 25x the gap
    const assets = retirementAssets(s);
    const readiness = need > 0 ? assets / need : 2;
    const college = s.collegeCost > 0 ? Math.max(0, 1 - s.kidLoans / s.collegeCost) : 1;
    const debtFree = s.card < 1 && s.car < 1;
    const points =
      Math.min(readiness, 1.2) * 50 +
      college * 20 +
      (debtFree ? 10 : 0) +
      (s.happiness / 100) * 10;
    const grade = points >= 90 ? "S" : points >= 78 ? "A" : points >= 64 ? "B" : points >= 50 ? "C" : "D";
    return { need, assets, readiness, college, debtFree, points: Math.round(points), grade, spend, ss };
  }

  global.CQ = global.CQ || {};
  Object.assign(global.CQ, {
    rng, normal, compoundSeries, payoffDebts, avalancheOrder, snowballOrder, stormCost,
    defaultFamily, defaultPlan, stepYear, previewYear, marketYear, rollEvent, finalScore, netWorth, retirementAssets,
    annualExpenses, k401Cap, iraCap, hsaCap, EVENTS, MATCH, TAX,
  });
})(typeof window !== "undefined" ? window : globalThis);
