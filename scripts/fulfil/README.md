# fulfil: one command per Fiverr order

Replaces copying the previous order's folder (analyze/lines/claims/audit/run/edit.py/render, ~800 lines each time).
Order folders live in `scripts/relocation-report/output/<slug>/` and are gitignored (client birth data).

```bash
npx tsx scripts/fulfil/fulfil.ts init    kprato-2026-11 --gig love-astro --price 30   # or --gig relocation --price 55
# fill order.json: client (Fiverr display name), birth (24h time, real birthplace coords), themes,
# motivations, currentCity, candidates; paste the intake
npx tsx scripts/fulfil/fulfil.ts analyze kprato-2026-11   # free: chart, edge warnings, suggestions, city lines + houses
# pick cities into order.json
npx tsx scripts/fulfil/fulfil.ts audit   kprato-2026-11   # free: engine-free check of every distance and rising sign
npx tsx scripts/fulfil/fulfil.ts run     kprato-2026-11 --yes   # PAID, ~6 min, never emails anyone
# write content.ts (letter, notes, ranking...) and, if needed, edits.ts (judgment fixes to generated prose)
npx tsx scripts/fulfil/fulfil.ts render  kprato-2026-11   # free, repeatable: PDF + final.txt
npx tsx scripts/fulfil/fulfil.ts qa      kprato-2026-11   # free: FAIL = don't deliver, CHECK = glance at it
```

## What each file in an order folder is

| File | Written by | Purpose |
|---|---|---|
| `order.json` | you | everything about the order; the only input |
| `analysis.json` | analyze | chart, per-city lines/rising/houses, 40-line atlas, suggestions; `content.ts` imports it |
| `prose.json`, `base.content.json` | run | generated prose (paid); `styleWarnings` lists what the narrator couldn't fix |
| `edits.ts` | you | small fixes to generated prose (same facts) |
| `content.ts` | you, from the gig scaffold | hand-written pages; must have no `TODO` left |
| `edited.content.json`, `final.html`, `final.txt`, `<client> - <title>.pdf` | render | output |

## Gig presets (`order.ts`)

- `love-astro`: up to 7 cities; requires letter, love blueprint, line atlas, love lines, city notes, ranking/affirmations/journal (the listing promises these).
- `relocation`: $30 up to 6 cities (letter, notes, ranking); $55 and $105 up to 7 and add the atlas.
  The $105 relocated-chart wheel from `client-2026-10/premium.ts` is not ported; inject it via `content.ts` if needed.

## Rules the tools enforce, and why

- **order.json**: 24h time, real birthplace coordinates (timezone comes from them; "Dothan, GA" is in AL).
  `motivations: ['relationship']` only if they're moving *for a partner*: the narrator builds on that label.
- **analyze** shows relocated houses as well as lines. A client's "heavy" current city can have good lines
  and still put Saturn in the 1st house (kprato/Edmonton). Always include the current city if they mention it.
- **qa** fails on: TODOs, missing gig pages, dashes in prose, decimal miles, markup, placeholder name,
  "Swiss Ephemeris", invented intent, a faint line sold as strong, and any typed `Venus DC 27` distance
  that doesn't match the engine. It also reruns the audit.
- The narration pipeline itself (src/lib/narrative/houseStyle.ts) now prevents most prose problems, so
  `edits.ts` should usually be short or empty.
