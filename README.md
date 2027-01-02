# botle

A daily robot, in pieces, in a bottle. Tilt the bottle; everything loose slides until it hits something; put the robot back together and meet it. One bottle a day. Everyone gets the same robot for the same calendar date.

<p>
  <img src="docs/practice.png" width="280" alt="The practice bottle: a blue robot's head, body and legs lie apart among rocks, with an arrow showing the first tilt.">
  <img src="docs/awake.png" width="280" alt="The finish screen: Ziggy, a cat-eared robot, is awake after 6 tilts, the shortest possible, above Share and Try again buttons and a countdown to the next robot.">
</p>

Plain HTML, CSS and JavaScript. No build step, no dependencies, no backend, no network requests. The thinking behind it is in [PRD.md](PRD.md).

## Run it

```sh
python3 -m http.server 4183 --bind 127.0.0.1 --directory dist
```

Then open <http://127.0.0.1:4183>. Run every check with `npm run check` (Node only, nothing to install; a few seconds).

## How to play

1. Tilt left, right, up or down. Everything loose slides at once until it meets rock, glass or another piece.
2. A body that stops right under a head snaps on. So do legs right under a body. Joined parts slide as one.
3. Head, body and legs together, and the robot wakes up.

| Do this | Touch or mouse | Keyboard |
| --- | --- | --- |
| Tilt | Swipe or drag the bottle, or the yellow arrows | Arrow keys or WASD |
| Go back one tilt | ↩ | Z or Backspace |
| Start over | Start over | R |
| Nudge: lean toward a shortest route | Nudge | N |

Going back and starting over are free. No position is a dead end. Some bottles hold a stowaway crab, which slides like everything else and joins nothing.

The first time you wake a robot is that day's result. For the rest of that day you can try for a gentler (shorter) trip. The week climbs from about 4 tilts on Monday to about 13 on Sunday, and each week's seven robots are one crew.

## One bottle a day

Today's bottle is the only one that can be opened. The day changes at midnight in the player's own time zone.

- A day that was not finished is missed. It shows as water with the word "missed", is not a button, and a link to it opens today instead.
- Robots you have woken stay in the week strip and on the shelf. You can visit them, but not tilt their bottles again.
- If the date changes while you are part way through a bottle, you can finish it in that open page and it counts for its own day. Leaving or reloading gives it up. An untouched bottle simply changes to the new one.
- Travelling west can move your date back. Nothing is lost: a finished robot stays finished, including one from a date that has not come round again yet. Travelling east can skip a date, and that day is then missed.
- The practice bottle in Help can be played at any time and is not a daily bottle.

## Files

| File | What it does |
| --- | --- |
| `dist/engine.js` | The rules: parse, tilt, join, solve, replay. Pure functions. |
| `dist/bottles.js` | 56 bottles for each weekday, chosen offline. Data only. |
| `dist/daily.js` | The local date, and dates to bottles, weeks and random seeds. |
| `dist/crews.js` | Names, 26 crews, jobs and lines. Edit the writing here. |
| `dist/robots.js` | Who each robot is, and the SVG for every part and expression. |
| `dist/session.js` | One play-through, saved progress, results and share text. |
| `dist/sound.js` | Synthesised sound effects. |
| `dist/app.js` | The page: drawing, animation, input. |
| `tools/` | Offline search and difficulty checks. Never deployed. |

## Daily bottles

Bottle No. 1 was Monday 28 December 2026. The date picks a bottle by arithmetic from the bank for that weekday. After 56 weeks the bank repeats mirrored left to right, so an exact bottle returns after 784 days. Crews return after 26 weeks with new names, faces and bottles.

The tests solve every bottle for all 784 dates and walk every reachable position to prove that none is a dead end.

To make more bottles, search one weekday (0 is Monday) and pack the results:

```sh
node tools/find-bottles.cjs 6 60 60 1 > /tmp/sunday     # weekday, how many, seconds, seed
node tools/pack-bottles.cjs 0:/tmp/monday … 6:/tmp/sunday
node tools/rate-bottles.cjs 6                           # simulated difficulty
```

Packing rewrites the whole bank and needs at least 56 usable bottles for all seven weekdays. The search is limited by time, so the same seed can give different bottles on a different machine; `dist/bottles.js` is the record. Changing it changes which bottle belongs to which date. Saved routes that no longer fit are dropped safely.

## Saved progress

One localStorage record, `botle:v2`, holds each day's current route, first result and best route. Saved routes are replayed before they are trusted. If storage is blocked or full, the game keeps progress in memory until the page closes. Days that were started but never finished stay in the record and are shown as missed. Data from the old game (`daily-bot:*`) is left alone and not used. Progress belongs to one browser and one web address.

Dates, bottles and results all live on the player's device and can be inspected or changed there, including by changing the device's clock. That is fine for a daily puzzle among friends and not for prizes or rankings.

## Publishing

After changing any script or style in `dist/`, run `node tools/stamp.cjs`. It updates the version on their links in `index.html` so browsers never mix old and new files. `npm run check` fails if you forget. GitHub runs the same check on every pull request and on every push to `main`.

On Vercel, `vercel.json` serves `dist/` with no build step and sets the content policy, HSTS and other response headers. For other static HTTPS hosts, upload the contents of `dist/`; `_headers` sets the same headers where that file is supported, such as Cloudflare. The content policy is also in `index.html` as a fallback, and tests keep all three in agreement. It blocks inline scripts, inline style attributes and all connections, and the page cannot be embedded in a frame.

## What the tests do not cover

The tests run the date rules in zones from UTC+14 to UTC-11, across both daylight saving changes. The controller tests use a small DOM double, so layout, animation, sound and policy enforcement need a real browser. The game has been played in Chromium at 375px, 768px and 1280px. It has not been tried on a physical phone, in Safari or Firefox, or with a screen reader.
