# Mashwar

Static, dependency-free scheduler that builds a weekly facility-visit plan in the browser with a native JavaScript solver.

## Entry
- `index.html` — the whole app
- `js/solver.js` — `solvePlan(config)`; runs in a Web Worker, falls back to the main thread
- `js/app.js` — UI, state, persistence
- `css/style.css` — identity, light / dark / system theme, self-hosted `@font-face` rules
- `fonts/` — Readex Pro and Reem Kufi variable fonts (latin, latin-ext, arabic), served locally
- `sw.js` — service worker that precaches every file of the app
- Brand mark (favicon + header): an M drawn as a route between two stops; tapping it in the header returns to the top of the page

## Fast rules and people search
- Rules: pick any number of people and any number of places (or people), then Add once. The button shows how many rules it will create
- Picker: type part of a name and press Enter to pick the highlighted match, repeat, then Enter on the empty field to close. Backspace on the empty field removes the last pick, Tab closes and moves on, arrows walk the list
- Group buttons in the picker: Clinical, Admin, Men, Women for people; Main, Contracted for places; tap again to unselect
- Never with / always with accept groups on both sides; the same group on both sides makes every pair once
- Rules that share the same verb, strictness and target show as one tag. Its x removes all of them, a name's x removes only that person, and strict / loose switches them together
- People: Find a person filters the list as you type; `/` jumps there, Enter opens the best match, Esc clears
- Add visit: the same search, Enter chooses the highlighted person
- Search ignores Arabic diacritics and treats أ إ آ ا, ى ي and ة ه as the same letters
- Rules are still stored one per person, so existing data and backups are unchanged

## Features
- Add visit: pick a day, a class and any people. "Fill the rest" lets the solver complete the team, "Only these people" keeps exactly the chosen team. Chosen people are pinned, the day is fixed, an off day is switched on and the day's max is raised if needed
- Make the most of the days: Strict / Prefer / Off (default Prefer), spreads visits so every active day gets one where possible
- Max visits per person: 2 by default, stepper in People and field in Settings, optional max per person. A higher personal visits target replaces it. When it causes a shortage the plan offers a one-tap raise if that would cover the seats
- Route header: one stop per active day with its number of visits
- Week: switch days on/off, per-day max places (blank = global default)
- Places: count per class (Main / Contracted), Near · Mid · Far toggle, fixed or automatic day, gender mix and seat counts per place
- People: pool, gender, target visits, off days, in/out for the week, general favor (Any · Near · Mid · Far)
- Rules: must go to · never goes to · never with · always with, each one Strict or Loose (tap its tag to switch); is near · is far from override a place's distance for one person
- Tap a name in the plan to pin it, block it from that place, or mark that day off; "fix day" locks a place's day
- Settings, each with its own strictness: back-to-back days (never / avoid / allow), near-only days (strict / prefer / off), distance favors (strict / prefer / off), gender mix (strict / prefer), max places per day (strict / prefer), visit targets (strict / prefer); plus favored class, minimal-change strength, team sizes, effort, live solve
- Re-solving keeps the current plan as a baseline and minimizes changes; Reshuffle produces a different plan
- When a week is impossible the best-effort plan is shown with every broken strict rule listed; unmet loose preferences sit in a collapsed list
- Arabic text output (`اليوم: الموقع — اسم - اسم`) with Copy and Copy without places (`اليوم: اسم - اسم`)
- Export / Import of the whole configuration as a JSON backup, with Undo
- `Ctrl/Cmd + Enter` solves
- No native widgets: custom dropdowns (keyboard: arrows, Home/End, Esc), switches, steppers and a two-tap reset

## Solver
Simulated annealing with restarts over two variable sets (place → day, seat → person). Strict rules cost 1000 each, loose rules 45–50, distance favors 14 per step, other preferences 2–60, so a zero-conflict plan always wins when one exists.

- Exact repair: after annealing, one place at a time, and pairs of places on deeper levels, are re-solved by bounded exhaustive search over days and people
- Proof: a lower bound on the cost is computed first; a plan that reaches it is marked "proven best" and the search stops
- Speed: every move is scored incrementally (only the touched places, people and days are recomputed)
- Effort: Quick = one pass. Auto = first plan shown at once, then the worker keeps digging (ruin-and-rebuild + polish) for up to 1.2 s, or up to 6 s while strict conflicts remain. Deep = up to 5 s / 15 s. Each better plan found replaces the shown one; search stops early when it stalls
- Worker: `js/solver.js` runs in a Web Worker; a new edit cancels the running search. Without workers it runs on the main thread capped at 0.9 s
- Impossible weeks: before searching, seats are compared with what each pool can cover (days off, back-to-back ban, strict targets) and places with the day maxima; a shortfall is listed as a `Why:` line above the broken rules
- Distance: a place is near / mid / far for everyone unless an "is near / is far from" rule overrides it for one person
- Near-only days: far places are out; once any place is near for a person, only near ones count for them
- Changing a favor, a place's distance or a rule's strictness re-solves with the minimal-change weight eased, so the preference shows up without a reshuffle

## Offline
No CDN or third-party requests: fonts, styles and scripts are all in this repository. On the first visit `sw.js` precaches the page, CSS, both scripts and all six font files; after that the app loads and solves with no network. Online, pages and scripts are fetched network-first so updates show immediately, with the cache as fallback; fonts are served cache-first. Service workers need HTTPS or `localhost`, so offline mode does not apply when the file is opened from disk or inside a sandboxed preview frame. When adding a file, list it in `CORE` in `sw.js` and bump the cache suffix (now `v5`).

## Storage
`localStorage` key `mashwar.v1` (configuration, theme, last plan). No server, no tables. Plans saved by the earlier version load unchanged: places default to Mid, people to Any, rules to Strict.

## Testing
Open `t2.html` and read the console: it compares the solver with exhaustive enumeration on small weeks, then checks day spreading, the visit max, added visits and larger weeks. It is not part of the app or the offline cache.

## Not implemented
- Proof for every week: without the "proven best" label the plan is the best one found, and a remaining conflict without a `Why:` line is not proven unavoidable
- `Why:` lines cover seat and day capacity only, not rule combinations
