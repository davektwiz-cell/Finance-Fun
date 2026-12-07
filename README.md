# Finance Fun: Compound Quest

An interactive personal finance class that plays like a game. It covers the basics (budgeting, emergency funds, debt) and the
concepts and real-world moves that matter most for a mid-career parent: compounding, retirement accounts, HSAs, 529s,
kids' accounts and insurance.

## Play it

It's plain HTML, CSS and JavaScript with no build step and no backend.

- **Locally:** download the repo and double-click `index.html`.
- **Online:** turn on GitHub Pages (Settings → Pages → deploy from the `main` branch, root folder) and open the link it gives you.

Progress (XP, quiz scores, quests, best boss grade) is saved in the browser on that device.

## How it plays

| World | Topic | Mini-game |
| --- | --- | --- |
| 1. Cash Flow Canyon | Budgeting, paying yourself first, lifestyle creep | **Budget Sorter**: sort expenses into Need, Want or Future You |
| 2. Storm Shelter | Emergency fund size and where to keep it | **Storm Run**: pick a shield size, survive a year of surprises |
| 3. Debt Dungeon | APR, avalanche vs. snowball | **Dungeon Escape**: order your debts, see months and interest vs. both methods |
| 4. Compound Peak | Compounding, Rule of 72, fees, volatility | **Summit Challenge**: reach $1M by 65 with sliders and a live chart |
| 5. Retirement Tower | 401(k) match, Roth vs. Traditional, HSA, order of operations | **Tower Climb**: stack money moves in priority order |
| 6. Family Fortress | 529s, Trump Accounts, custodial Roth, term life, disability, wills | **Smart Move or Trap?** |
| Final Boss | **Life Run: 45 → 65** | 20-year simulation with three kids, yearly plans, random life events, market swings and college bills, graded at 65 |

Each world has short lessons, the mini-game (1–3 stars), a quiz (60% unlocks the next world) and **real-life quests**: concrete
tasks like "find your employer's match formula" or "write a will and name guardians" that earn XP when you check them off.
The Quest Log gathers them all, plus a cheat sheet of current account limits.

## Keeping numbers current

All contribution limits live in one place: `LIMITS` at the top of `js/content.js`. They're set to the IRS figures for **2027**
(IR-2026-136 for retirement plans, Rev. Proc. 2026-24 for HSAs). Update them each fall when the IRS announces the next year's numbers.

## Files

- `index.html`: page shell
- `css/style.css`: styling
- `js/content.js`: lessons, quizzes, mini-game data, quests and limits
- `js/engine.js`: pure math (compounding, debt payoff, the life simulation), no DOM
- `js/app.js`: screens and game flow
- `tests/engine.test.js`: `node tests/engine.test.js` checks the math and that a disciplined plan beats a weak one
- `tests/playthrough.js`: `node tests/playthrough.js` plays every world and a full Life Run in headless Chromium (needs Playwright)

## Disclaimer

Educational game, not personal financial, tax or legal advice. The simulation uses a simplified blended tax rate and made-up market returns.
