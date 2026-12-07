/* Compound Quest — course content.
 * Figures checked December 2026 against IRS releases for tax year 2027
 * (IR-2026-136 / Notice 2026-66 for retirement plans, Rev. Proc. 2026-24 for HSAs).
 * Update LIMITS each November when the IRS announces next year's numbers.
 */
(function (global) {
  "use strict";

  const LIMITS = {
    year: 2027,
    k401: 25500,          // employee elective deferral
    k401Catch50: 8500,    // extra at age 50+
    k401Catch60: 11750,   // extra at ages 60-63 (replaces the 50+ catch-up)
    ira: 7500,
    iraCatch50: 1100,
    hsaSelf: 4500,
    hsaFamily: 9000,
    hsaCatch55: 1000,
    rothPhaseMfj: [250000, 260000],
    rothPhaseSingle: [158000, 173000],
    giftExclusion: 19000, // 2026 annual exclusion; superfunding = 5x
    trumpAccount: 5000,   // per child per year, under 18
    rothFrom529Lifetime: 35000,
  };

  const fmt = (n) => "$" + Math.round(n).toLocaleString("en-US");

  const CHAPTERS = [
    {
      id: "cashflow",
      title: "Cash Flow Canyon",
      icon: "🧭",
      tagline: "Know where every dollar goes before you tell it where to go.",
      lessons: [
        {
          title: "Your money has a job description",
          body: `<p>A budget is not a diet. It is a <b>plan that gives every dollar a job</b> before the month starts: bills, groceries, fun, and future you.</p>
<p>Two simple systems work well for busy families:</p>
<ul><li><b>50 / 30 / 20</b>: about 50% of take-home pay to needs, 30% to wants, 20% to saving and debt payoff. A good first map.</li>
<li><b>Zero-based</b>: income minus every planned dollar equals zero. More effort, more control. Great when money feels tight.</li></ul>
<p>With three kids, "needs" tends to run above 50%. That's normal. The point is to <i>see</i> it, then nudge it.</p>`,
        },
        {
          title: "Pay future you first",
          body: `<p>The most powerful budgeting trick is boring: <b>automate savings on payday</b>, before you can spend it. Money you never see in checking is money you rarely miss.</p>
<p>Then track spending for a month. Most people find a few "leaks": subscriptions nobody uses, takeout on busy nights, the extra streaming service. Plugging a $150/month leak and investing it at 7% for 20 years grows to roughly <b>${fmt(78000)}</b>.</p>`,
        },
        {
          title: "Lifestyle creep: the silent boss",
          body: `<p>When you get a raise, spending tends to rise to meet it. That's <b>lifestyle creep</b>. A simple rule: <b>save at least half of every raise</b> the moment it hits. You still feel the upgrade, and your savings rate climbs every year.</p>`,
        },
      ],
      game: {
        type: "sort",
        title: "Budget Sorter",
        intro: "Sort each expense for a family of five. Needs keep the household running, wants are nice-to-haves, and Future You is saving or paying down debt.",
        bins: [
          { id: "need", label: "Need", icon: "🏠" },
          { id: "want", label: "Want", icon: "🎉" },
          { id: "future", label: "Future You", icon: "🌱" },
        ],
        items: [
          { text: "Mortgage or rent", bin: "need" },
          { text: "Groceries for the week", bin: "need" },
          { text: "Third streaming service", bin: "want" },
          { text: "Auto-transfer to emergency fund", bin: "future" },
          { text: "Car insurance", bin: "need" },
          { text: "New gaming console", bin: "want" },
          { text: "401(k) contribution", bin: "future" },
          { text: "Electric and water bill", bin: "need" },
          { text: "Friday night takeout", bin: "want" },
          { text: "Extra payment on credit card", bin: "future" },
          { text: "Kids' school supplies", bin: "need" },
          { text: "529 college deposit", bin: "future" },
          { text: "Upgraded phone (old one works)", bin: "want" },
          { text: "Health insurance premium", bin: "need" },
        ],
      },
      quiz: [
        { q: "In the 50/30/20 approach, the 20% goes to…", a: ["Wants", "Saving and paying down debt", "Housing", "Taxes"], c: 1, why: "20% is the Future You slice: savings, investing, and extra debt payments." },
        { q: "What's the most reliable way to save consistently?", a: ["Save whatever is left at month end", "Automate a transfer on payday", "Wait for a bonus", "Use cash only"], c: 1, why: "Automating on payday removes willpower from the equation." },
        { q: "You get a $400/month raise. Which move best avoids lifestyle creep?", a: ["Lease a nicer car", "Save at least $200 of it automatically", "Spend it, you earned it", "Keep it in checking"], c: 1, why: "Saving at least half of each raise grows your savings rate while still enjoying some of it." },
        { q: "A zero-based budget means…", a: ["You spend zero on wants", "Income minus planned dollars equals zero", "You have zero debt", "You never use a budget"], c: 1, why: "Every dollar gets a job: spending, saving, or debt payoff." },
      ],
      quests: [
        { id: "cf1", text: "Track every expense for 30 days (an app or a notebook both work).", xp: 60 },
        { id: "cf2", text: "List every subscription and cancel at least one you don't use.", xp: 40 },
        { id: "cf3", text: "Write next month's budget so income minus plan equals $0.", xp: 60 },
        { id: "cf4", text: "Set an automatic transfer to savings the day after payday.", xp: 80 },
        { id: "cf5", text: "Hold a 20-minute family money meeting and pick one shared goal.", xp: 50 },
      ],
    },

    {
      id: "emergency",
      title: "Storm Shelter",
      icon: "🛡️",
      tagline: "Build the shield before the storm, not during it.",
      lessons: [
        {
          title: "Why an emergency fund comes early",
          body: `<p>Without cash on hand, a $1,800 car repair goes on a credit card at 20–25% interest. That turns a bad week into a bad year.</p>
<p>An emergency fund is <b>3–6 months of essential expenses</b> (housing, food, utilities, insurance, minimum debt payments). With three kids, or one income, or a commission job, lean toward 6.</p>
<p>Start with a <b>starter shield of $2,000</b>, then build toward the full amount while you attack high-interest debt.</p>`,
        },
        {
          title: "Where to keep it",
          body: `<p>Emergency money needs to be <b>safe and quick to reach</b>, not maximized for growth.</p>
<ul><li>✅ <b>High-yield savings account</b> (FDIC insured, earns real interest)</li>
<li>✅ Money market account or short Treasury bills</li>
<li>❌ Stocks: they often drop at the same time layoffs happen</li>
<li>❌ Regular checking: too easy to spend, earns almost nothing</li></ul>
<p>Give the account a name like "Emergency Only" and keep it at a different bank from checking. A little friction helps.</p>`,
        },
      ],
      game: {
        type: "storm",
        title: "Storm Run",
        intro: "Your family's essential expenses are $6,000/month. Choose how many months of shield to build, then survive a year of surprises. Anything the shield can't cover goes on a credit card at 24% APR. A bigger shield means less invested, so choose wisely.",
        monthly: 6000,
        apr: 0.24,
        events: [
          { text: "Transmission dies on the minivan", cost: 3200, icon: "🚗" },
          { text: "Kid breaks an arm at soccer (deductible)", cost: 2500, icon: "🩼" },
          { text: "Water heater floods the basement", cost: 1900, icon: "🚿" },
          { text: "Hours cut at work for 2 months", cost: 7000, icon: "📉" },
          { text: "Emergency dental work", cost: 1400, icon: "🦷" },
          { text: "Last-minute flight for a family funeral", cost: 2100, icon: "✈️" },
          { text: "Furnace replacement in January", cost: 5200, icon: "🔥" },
          { text: "Laptop dies, needed for work", cost: 1100, icon: "💻" },
          { text: "Layoff: 3 months until the next job", cost: 18000, icon: "📦" },
          { text: "Roof leak repair", cost: 2800, icon: "🏚️" },
        ],
        rounds: 5,
      },
      quiz: [
        { q: "A full emergency fund usually covers…", a: ["1 week of spending", "3–6 months of essential expenses", "One year of gross income", "Your deductible only"], c: 1, why: "3–6 months of essentials is the standard target. Lean toward 6 with kids or a single income." },
        { q: "Best home for your emergency fund?", a: ["Index fund", "Crypto", "High-yield savings account", "Under the mattress"], c: 2, why: "Safe, insured, earns interest, and is quick to reach." },
        { q: "Why not keep emergency money in stocks?", a: ["Stocks never grow", "Markets often fall when layoffs hit", "It's illegal", "Fees are too high"], c: 1, why: "Recessions bring both market drops and job losses. You'd sell low exactly when you need cash." },
        { q: "You have $0 saved and $6,000 of credit card debt. First step?", a: ["Pay off all debt before saving anything", "Build a small starter fund, then attack the debt", "Invest in stocks", "Skip both"], c: 1, why: "A starter shield stops new debt from piling up while you pay the old debt down." },
      ],
      quests: [
        { id: "ef1", text: "Add up your essential monthly costs (housing, food, utilities, insurance, minimums).", xp: 50 },
        { id: "ef2", text: "Open a high-yield savings account and compare at least 3 APYs.", xp: 60 },
        { id: "ef3", text: "Hit a $2,000 starter shield.", xp: 100 },
        { id: "ef4", text: "Automate a deposit every payday toward 3 months of essentials.", xp: 80 },
        { id: "ef5", text: "Reach 3 months of essentials (then keep going to 6).", xp: 150 },
      ],
    },

    {
      id: "debt",
      title: "Debt Dungeon",
      icon: "⛓️",
      tagline: "Interest you pay is compounding working against you.",
      lessons: [
        {
          title: "APR is the dragon's strength",
          body: `<p>A credit card at 24% APR doubles what you owe in about 3 years if you only pay interest. Compounding works in both directions, and high-interest debt is compounding <b>against</b> you.</p>
<p>Rule of thumb: pay off anything above roughly <b>8% APR</b> before investing beyond your employer match. Paying off a 24% card is a guaranteed, tax-free 24% return.</p>`,
        },
        {
          title: "Avalanche vs. snowball",
          body: `<p>Pay the minimum on everything, then throw every extra dollar at <b>one</b> target:</p>
<ul><li><b>Avalanche</b>: highest interest rate first. Mathematically cheapest.</li>
<li><b>Snowball</b>: smallest balance first. Quick wins build motivation.</li></ul>
<p>When a debt is gone, roll its payment into the next one. Both methods beat spreading extra money evenly. Pick the one you'll stick with.</p>`,
        },
        {
          title: "Good debt, bad debt, and the in-between",
          body: `<p>A fixed-rate mortgage at 3–6% is usually fine to pay on schedule. Car loans are in-between: aim for short terms and cars that are a few years old. Credit cards, payday loans and "buy now, pay later" stacks are the dungeon bosses.</p>
<p>Calling your card issuer to ask for a lower APR works more often than people expect. So does a 0% balance transfer, as long as you have a plan to clear it before the promo ends.</p>`,
        },
      ],
      game: {
        type: "order",
        mode: "debt",
        title: "Dungeon Escape",
        intro: "You have $600/month beyond the minimums. Arrange the debts in the order you'll attack them (top = first). We'll simulate month by month and compare your plan to avalanche and snowball.",
        extra: 600,
        debts: [
          { name: "Store card", balance: 1200, apr: 0.27, min: 40 },
          { name: "Visa", balance: 7800, apr: 0.229, min: 160 },
          { name: "Car loan", balance: 14500, apr: 0.075, min: 330 },
          { name: "Personal loan", balance: 4200, apr: 0.12, min: 140 },
        ],
      },
      quiz: [
        { q: "The avalanche method pays off first the debt with the…", a: ["Smallest balance", "Highest interest rate", "Largest balance", "Newest date"], c: 1, why: "Highest rate first saves the most interest." },
        { q: "Paying off a 22% credit card is like earning…", a: ["2.2%", "A guaranteed 22% return", "Nothing", "Whatever the market does"], c: 1, why: "Every dollar of balance gone stops 22% interest for sure." },
        { q: "When a debt is paid off, you should…", a: ["Spend the freed-up payment", "Roll that payment into the next debt", "Close all your accounts", "Take a new loan"], c: 1, why: "Rolling payments forward is what makes the snowball or avalanche accelerate." },
        { q: "Which debt is usually lowest priority for extra payments?", a: ["Payday loan", "Credit card at 24%", "A 4% fixed mortgage", "Store card at 27%"], c: 2, why: "Low, fixed, tax-advantaged-ish rates are the last to attack. Invest instead." },
      ],
      quests: [
        { id: "db1", text: "List every debt with balance, APR and minimum payment.", xp: 60 },
        { id: "db2", text: "Choose avalanche or snowball and write down your attack order.", xp: 40 },
        { id: "db3", text: "Call your card issuer and ask for a lower APR.", xp: 70 },
        { id: "db4", text: "Turn on autopay for every minimum so you never pay a late fee.", xp: 50 },
        { id: "db5", text: "Pay off your first debt completely.", xp: 150 },
      ],
    },

    {
      id: "compound",
      title: "Compound Peak",
      icon: "⛰️",
      tagline: "Money that earns money that earns money.",
      lessons: [
        {
          title: "The snowball on the mountain",
          body: `<p><b>Compounding</b> means your returns earn returns. $10,000 earning 7% becomes $10,700 after one year. The next year, you earn 7% on $10,700, not $10,000. Over decades, the growth on the growth becomes bigger than what you put in.</p>
<p><b>Rule of 72:</b> divide 72 by the annual return to estimate the years to double. At 7%, money doubles about every 10 years. At 10%, about every 7.</p>`,
        },
        {
          title: "Starting at 45 is not too late",
          body: `<p>At 45, you have about 20 years to 65, and your money keeps compounding well past retirement because you won't spend it all on day one. Twenty years at 7% means each dollar can roughly <b>quadruple</b>.</p>
<p>Investing $1,500/month from 45 to 65 at 7% grows to about <b>${fmt(781000)}</b>. Waiting until 50 to start the same habit gives about <b>${fmt(475000)}</b>. Those five years cost more than ${fmt(300000)}.</p>`,
        },
        {
          title: "Fees: the tiny leak that sinks ships",
          body: `<p>A 1% annual fee sounds small. Over 20 years it can eat roughly <b>a sixth of your final balance</b>. Broad, low-cost index funds often charge under 0.10%.</p>
<p>Check the <b>expense ratio</b> of every fund in your 401(k) and IRA. Choosing a target-date or total-market index fund with low fees is one of the easiest wins in all of personal finance.</p>`,
        },
        {
          title: "Volatility is the price of admission",
          body: `<p>Stocks have averaged around 10% a year historically, but some years fall 20–40%. Diversified investors who <b>kept buying through crashes</b> were rewarded. Those who sold locked in losses.</p>
<p>Your job: pick a sensible mix, automate it, and stop checking it daily.</p>`,
        },
      ],
      game: {
        type: "compound",
        title: "Summit Challenge",
        intro: "Reach $1,000,000 by age 65 starting at 45 with $85,000 already saved. Adjust your monthly investment, expected return and fund fee. Keep fees low to earn 3 stars.",
        startAge: 45,
        endAge: 65,
        startBalance: 85000,
        goal: 1000000,
      },
      quiz: [
        { q: "By the Rule of 72, money at 8% doubles in about…", a: ["4 years", "9 years", "18 years", "72 years"], c: 1, why: "72 ÷ 8 = 9 years." },
        { q: "Which matters most for compounding?", a: ["Picking hot stocks", "Time and consistency", "Checking prices daily", "Timing the market"], c: 1, why: "Compounding needs time and steady contributions." },
        { q: "Two funds hold the same stocks. One charges 0.05%, the other 1.00%. Over 20 years…", a: ["No difference", "The 1% fund can cost tens of thousands more", "The 1% fund is safer", "Fees only matter on bonds"], c: 1, why: "Fees compound against you every year." },
        { q: "The market falls 30%. A long-term investor should usually…", a: ["Sell everything", "Keep investing on schedule", "Move it all to cash", "Stop contributing"], c: 1, why: "Buying during dips means buying shares on sale." },
      ],
      quests: [
        { id: "cp1", text: "Look up the expense ratio of every fund you own.", xp: 60 },
        { id: "cp2", text: "Use the Rule of 72 on your actual portfolio's expected return.", xp: 30 },
        { id: "cp3", text: "Move one high-fee fund into a low-cost index or target-date fund.", xp: 100 },
        { id: "cp4", text: "Raise your automatic investing by 1% of pay.", xp: 80 },
        { id: "cp5", text: "Turn on auto-escalation so it rises 1% every year.", xp: 60 },
      ],
    },

    {
      id: "retirement",
      title: "Retirement Tower",
      icon: "🏰",
      tagline: "Tax-advantaged accounts are compounding with a turbo button.",
      lessons: [
        {
          title: "The 401(k) and the free money",
          body: `<p>Many employers <b>match</b> your 401(k) contributions, for example 50 cents per dollar up to 6% of pay. That's an instant 50% return. <b>Always get the full match.</b> It's the single best deal in personal finance.</p>
<p>${LIMITS.year} limits: you can put in up to <b>${fmt(LIMITS.k401)}</b>. At 50+, add a <b>${fmt(LIMITS.k401Catch50)}</b> catch-up. Ages 60–63 get a bigger <b>${fmt(LIMITS.k401Catch60)}</b> catch-up instead.</p>`,
        },
        {
          title: "Traditional vs. Roth",
          body: `<p><b>Traditional</b>: tax break now, pay tax when you withdraw. <b>Roth</b>: pay tax now, withdrawals in retirement are tax-free.</p>
<p>Roughly: if you expect a <i>higher</i> tax rate later, favor Roth. If you're in your peak earning years now, Traditional often wins. Many people split the difference to hedge.</p>
<p>IRA limit for ${LIMITS.year}: <b>${fmt(LIMITS.ira)}</b>, plus <b>${fmt(LIMITS.iraCatch50)}</b> at 50+. Roth IRA eligibility phases out for married couples at <b>${fmt(LIMITS.rothPhaseMfj[0])}–${fmt(LIMITS.rothPhaseMfj[1])}</b> of income (a "backdoor Roth" is the common workaround above that).</p>`,
        },
        {
          title: "The HSA: the triple-play",
          body: `<p>If you have a high-deductible health plan, a <b>Health Savings Account</b> is the only account with a triple tax break: money goes in pre-tax, grows tax-free, and comes out tax-free for medical costs.</p>
<p>${LIMITS.year} family limit: <b>${fmt(LIMITS.hsaFamily)}</b> (+${fmt(LIMITS.hsaCatch55)} at 55+). The pro move: <b>invest</b> the HSA instead of leaving it in cash, pay small medical bills out of pocket if you can, and let it grow for retirement healthcare.</p>`,
        },
        {
          title: "The order of operations",
          body: `<p>A common priority ladder once your starter emergency fund is set:</p>
<ol><li>401(k) up to the full employer match</li>
<li>Pay off high-interest debt</li>
<li>HSA (if eligible)</li>
<li>Roth or Traditional IRA</li>
<li>Back to the 401(k) toward the max</li>
<li>Taxable brokerage account</li></ol>
<p>Simple investing inside these accounts: a <b>target-date fund</b> close to your retirement year, or a low-cost total-market index fund.</p>`,
        },
      ],
      game: {
        type: "order",
        mode: "priority",
        title: "Tower Climb",
        intro: "You have a starter emergency fund and a 22% credit card. Stack the money moves in the order most planners recommend (top = first).",
        items: [
          { name: "401(k) up to the employer match", rank: 0 },
          { name: "Pay off the 22% credit card", rank: 1 },
          { name: "Fund the HSA (high-deductible plan)", rank: 2 },
          { name: "Roth IRA", rank: 3 },
          { name: "Max out the rest of the 401(k)", rank: 4 },
          { name: "Taxable brokerage account", rank: 5 },
        ],
      },
      quiz: [
        { q: "Your employer matches 50% up to 6% of pay. You should contribute at least…", a: ["0%", "3%", "6%", "50%"], c: 2, why: "Contribute 6% to capture every matching dollar." },
        { q: `The ${LIMITS.year} 401(k) employee limit for someone under 50 is…`, a: [fmt(19500), fmt(23000), fmt(LIMITS.k401), fmt(70000)], c: 2, why: `It's ${fmt(LIMITS.k401)} for ${LIMITS.year}, plus catch-ups at 50+.` },
        { q: "Which account has a triple tax advantage?", a: ["Brokerage", "HSA", "Savings account", "Whole life policy"], c: 1, why: "HSA: deductible in, tax-free growth, tax-free out for medical." },
        { q: "Roth contributions are…", a: ["Taxed now, tax-free later", "Tax-free now, taxed later", "Never taxed at all", "Only for people under 30"], c: 0, why: "You pay tax up front, then qualified withdrawals are tax-free." },
        { q: "A simple, low-maintenance investment choice inside a 401(k) is…", a: ["A single hot stock", "A target-date index fund", "All cash", "Company stock only"], c: 1, why: "Target-date funds diversify and rebalance automatically." },
      ],
      quests: [
        { id: "rt1", text: "Find your employer's match formula and contribute at least enough to get all of it.", xp: 120 },
        { id: "rt2", text: "Check (and update) the beneficiaries on every retirement account.", xp: 60 },
        { id: "rt3", text: "Open or fund a Roth IRA (or a backdoor Roth if your income is above the limit).", xp: 100 },
        { id: "rt4", text: "If you have an HSA, invest part of it instead of leaving it all in cash.", xp: 80 },
        { id: "rt5", text: "Log into your Social Security account at ssa.gov and check your estimate.", xp: 50 },
        { id: "rt6", text: "Put a reminder on your 50th birthday to start catch-up contributions.", xp: 30 },
      ],
    },

    {
      id: "family",
      title: "Family Fortress",
      icon: "👨‍👩‍👧‍👦",
      tagline: "Protect the crew, fund their future, and don't sink your own ship doing it.",
      lessons: [
        {
          title: "Oxygen mask first",
          body: `<p>On a plane, you put your own mask on before helping your kids. Money works the same way: <b>your kids can borrow for college, but nobody lends you money for retirement.</b></p>
<p>Fund retirement at least to the match and keep it growing. Then decide how much college help is realistic. Note that money in parent-owned 529s counts lightly in financial aid formulas, while retirement accounts usually don't count at all.</p>`,
        },
        {
          title: "529 plans",
          body: `<p>A <b>529 plan</b> grows tax-free and comes out tax-free for qualified education (college, and up to $10,000/year of K–12 tuition). Many states give a <b>state income tax deduction</b> for contributing to their own plan.</p>
<ul><li>Use an <b>age-based</b> portfolio that gets more conservative as each kid nears 18.</li>
<li>Grandparents can contribute directly. Send them the plan's gifting link for birthdays.</li>
<li>Gift-tax rules allow up to the annual exclusion (${fmt(LIMITS.giftExclusion)} in 2026) per giver per kid, or 5 years at once ("superfunding").</li>
<li>Leftover money? Up to <b>${fmt(LIMITS.rothFrom529Lifetime)}</b> lifetime can roll into the kid's Roth IRA if the 529 has been open 15+ years.</li></ul>`,
        },
        {
          title: "Kids' investment accounts",
          body: `<p><b>Trump Accounts</b> (new in 2026) are IRA-style accounts for children under 18. Families can add up to <b>${fmt(LIMITS.trumpAccount)}/year</b> per child (employers up to $2,500 of that), and kids born 2025–2028 get a one-time $1,000 government seed. The money is locked until 18.</p>
<p>If a teen has a job, a <b>custodial Roth IRA</b> lets them start compounding 50 years early. That's one of the greatest gifts a parent can give.</p>`,
        },
        {
          title: "Insurance: the fortress walls",
          body: `<ul><li><b>Term life insurance</b>: roughly 10–12× income for each working parent, for a term that lasts until the youngest is independent. It's cheap at 45 if you're healthy. Whole life is usually far more expensive for the same coverage.</li>
<li><b>Disability insurance</b>: your ability to earn is your biggest asset. Check what your employer provides; long-term coverage matters most.</li>
<li><b>Umbrella liability</b>: inexpensive extra protection once you have a home and savings, especially with teen drivers.</li>
<li><b>Will and guardians</b>: without a will, a court picks who raises your kids. Also check every beneficiary designation.</li></ul>`,
        },
      ],
      game: {
        type: "sort",
        title: "Smart Move or Trap?",
        intro: "Decide whether each move strengthens the family fortress or springs a trap.",
        bins: [
          { id: "smart", label: "Smart move", icon: "✅" },
          { id: "trap", label: "Trap", icon: "🪤" },
        ],
        items: [
          { text: "Stop 401(k) contributions to pay full college tuition", bin: "trap" },
          { text: "Buy 20-year term life for 10–12× income", bin: "smart" },
          { text: "Name guardians in a will", bin: "smart" },
          { text: "Buy whole life as a college savings plan", bin: "trap" },
          { text: "Use your state's 529 for the tax deduction", bin: "smart" },
          { text: "Keep a 17-year-old's 529 100% in stocks", bin: "trap" },
          { text: "Ask grandparents to give 529 deposits for birthdays", bin: "smart" },
          { text: "Co-sign a big private student loan without a plan", bin: "trap" },
          { text: "Open a custodial Roth IRA for your teen's summer job earnings", bin: "smart" },
          { text: "Leave an ex-spouse as your 401(k) beneficiary", bin: "trap" },
          { text: "Check what disability coverage your job provides", bin: "smart" },
          { text: "Skip the will because you're 'too young'", bin: "trap" },
        ],
      },
      quiz: [
        { q: "Why prioritize retirement over college savings?", a: ["College is free", "Kids can borrow for school, you can't borrow for retirement", "529s are illegal", "Retirement accounts have no limits"], c: 1, why: "There are loans and aid for college. Retirement has no loans." },
        { q: "529 money comes out tax-free when used for…", a: ["A new car", "Qualified education expenses", "Anything at all", "Only private high school"], c: 1, why: "Qualified higher education (and limited K–12 tuition)." },
        { q: "A reasonable term life amount for a working parent is about…", a: ["1× income", "10–12× income", "$10,000 flat", "None if you have a 401(k)"], c: 1, why: "10–12× income can replace earnings until the kids are grown." },
        { q: "A 529 for a 16-year-old should usually be…", a: ["100% stocks", "More conservative than a toddler's", "All cash from day one", "Closed"], c: 1, why: "Age-based portfolios reduce risk as tuition bills approach." },
        { q: "Without a will, who decides your kids' guardian?", a: ["Your oldest kid", "A court", "Your employer", "Your bank"], c: 1, why: "A judge decides. Name guardians in a will to make the choice yours." },
      ],
      quests: [
        { id: "ff1", text: "Open a 529 for each kid (check your state's tax deduction first).", xp: 100 },
        { id: "ff2", text: "Send grandparents and relatives the 529 gifting link.", xp: 40 },
        { id: "ff3", text: "Get 3 quotes for term life insurance at 10–12× income.", xp: 100 },
        { id: "ff4", text: "Check your employer's disability insurance and fill any gap.", xp: 60 },
        { id: "ff5", text: "Write a will and name guardians for your kids.", xp: 150 },
        { id: "ff6", text: "Teach each kid one money lesson this month (allowance, saving jar, or compounding).", xp: 50 },
        { id: "ff7", text: "If a teen has a job, open a custodial Roth IRA for them.", xp: 80 },
      ],
    },
  ];

  global.CQ = global.CQ || {};
  global.CQ.LIMITS = LIMITS;
  global.CQ.CHAPTERS = CHAPTERS;
  global.CQ.fmt = fmt;
})(typeof window !== "undefined" ? window : globalThis);
