# botle: a robot in a bottle

Status: shipped. This document was written before the build and updated to match what shipped. Since then: one level per day, and the day now changes at local midnight (see the end).

## In one paragraph

Every day a bottle washes up with a little robot inside, shaken to pieces. You tilt the bottle; everything loose slides until it hits something; parts snap together when they come to rest in the right order. When the robot is whole it wakes up, tells you who it is, and joins its crew of seven for the week. There is one bottle a day, and everyone gets the same robot for the same calendar date. The name finally means something: bot + bottle.

## What is wrong with today's botle

I played all three levels at desktop size and at 375px, and read the code.

1. **You are programming, not playing.** You queue up to 32 Forward / Turn left / Turn right commands, then watch. Nothing on the board responds while you think. Feedback arrives at the end, as "Obstacle at step 7."
2. **The puzzle is mostly bookkeeping.** On an open grid the route is visible at a glance. The work is translating it into turns without miscounting, which is transcription and not insight.
3. **The robot is a cursor.** It has a face, but no name, no reaction beyond a red outline, and it is identical every day.
4. **On a phone the main button is off screen.** At 375 × 740 the board, tabs, headings and palette push the route and Run button below the fold.
5. **Nothing carries over to tomorrow.** Three ticks reset at midnight. There is no collection, history or story, and the share text ("9 commands to home") says nothing about how it went.

## Research

I opened and used enclose.horse, Clues by Sam and LinkedIn's Zip in a browser, and read the pages below. Items marked † I saw only as search summaries, so treat them as leads.

| Finding | Source | What it means here |
| --- | --- | --- |
| Good puzzles have "a clear aha moment" and are never unfair; "variety matters more than difficulty". | [enclose.horse, How we design daily puzzles](https://enclose.horse/blog/how-we-design-daily-puzzles) | Choose boards for quality offline instead of taking whatever a generator emits at midnight. Vary the ingredients across the week. |
| Committing to one answer "creates real stakes"; medals are measured against a computed optimum. | [enclose.horse, By the numbers](https://enclose.horse/blog/enclose-horse-by-the-numbers) | Lock in the first finish as the day's result. Reveal the shortest possible route only afterwards. |
| The horse has opinions, and players click it to hear them. | [enclose.horse, Lovebirds](https://enclose.horse/blog/introducing-the-lovebirds-bonus-round) | Personality can live inside the puzzle and not only around it. |
| Clues by Sam: every step is provable, difficulty climbs through the week, and incidental character quips are singled out as "delightful". | [cluesbysam.com](https://cluesbysam.com/), [Room Escape Artist guide](https://roomescapeartist.com/2025/09/06/daily-puzzle-game-recommendations-guide/) | A weekly climb, a fairness guarantee stated in plain words, and good small writing. |
| Zip puts its rules under the board as two pictures and six words. | [LinkedIn Zip](https://www.linkedin.com/games/zip/) | Teach by doing, then keep a tiny picture rule available. |
| Wordle works because the goal is instantly clear, failing is expected, there are many routes to one answer, and the result shows your path without spoiling it. | [Dan Meyer / Desmos](https://danmeyer.substack.com/p/why-wordle-works-according-to-desmos) | Share the rhythm of the solve, never the directions. |
| Separating the easy daily action from the harder goal raised day-14 retention by 3.3% (relative). | [Duolingo, Improving the streak](https://blog.duolingo.com/improving-the-streak) | Waking the robot is always achievable. The shortest route is a separate, optional goal. |
| Streaks run on fear of loss, and a broken one is a natural exit. | [Mobbin, 859 streak designs](https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs); Zach Gage in [Axios](https://www.axios.com/2022/02/11/snapping-wordle-streak) † | The headline number only ever goes up, and a missed day is shown once, quietly, with nothing to repair. |
| Finch: a pet with a life of its own, plus an appointment ("what did it find?"), brings people back. | [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl) | Today's robot names tomorrow's. The return is about someone, not a counter. |
| Neko Atsume: collecting distinct characters with no punishment. | [Wikipedia](https://www.wikipedia.org/wiki/Neko_Atsume) † | A shelf of individuals, each with a name and a job. |

**Overused already:** guess-in-six word grids, "-dle" trivia, group-the-sixteen, Queens/Tango-style latin-square logic, draw-one-path-through-every-cell. The Room Escape Artist list covers dozens of each.

**Known relatives of this mechanic:** tilting everything at once is an old and good idea ([synchronised-tilt mazes](https://clickmazes.com/newtilt/new-ixtilt.htm) †, [Tilt & Sort](https://playgama.com/game/tilt--sort) †). I did not find a daily one, or one where the loose pieces assemble into a character and change shape as they join. I cannot rule out that one exists.

## Concepts considered

1. **Slide home.** The robot slides until it hits a wall, collecting parts on the way (Ricochet Robots). Good feel, proven depth, but the robot is still a token on a board and every day ends the same way.
2. **Terrarium.** A persistent robot asks for one thing a day and you solve a small puzzle to provide it. Strong attachment, but the puzzle and the caring are separate, so one becomes a chore gate for the other.
3. **Robot in a bottle (chosen).** The puzzle *is* the act of care: every tilt moves the patient, every snap visibly makes someone more whole, and winning is meeting them. It is one gesture, it explains the name, and it produces a new character daily to talk about.

I checked concept 3 for depth before committing. With three parts on a 5 × 5 to 6 × 6 board, shortest solutions run from 4 to 15 tilts while aimless tilting typically needs 60 to 400. It is a puzzle and not a fidget toy.

## Rules

1. Tilt the bottle left, right, up or down. Everything loose slides at once until it meets rock, glass or another piece.
2. When things stop, a head resting directly **above** a body snaps on. So does a body directly above legs. Snapped parts stay together and slide as one.
3. Head, body and legs together: the robot wakes up. That is the whole goal.

Details:

- Snapping is only checked once everything has stopped. Parts sliding past each other do not join.
- A tilt that moves nothing does not count.
- Some bottles have a **stowaway crab**. It slides like everything else and joins nothing. It is sometimes in the way and sometimes exactly the stopper you need.
- **Back** and **Start over** are free and unlimited. The score is the number of tilts in the route that woke the robot.
- **Nudge** leans the bottle in the direction of a shortest route from wherever you are. Nudges are counted, once per position, and shown in the shared result.
- **You cannot get stuck.** Every position you can reach in every bottle can still be finished.
- The first wake-up is the day's result and never changes. You can then try for a shorter route, which is saved as your best.

How the robot feels shows on its face: happy within 3 tilts of the shortest route, steady up to 9 over, and visibly seasick beyond that.

## Daily bottle and difficulty

Boards are found offline by `tools/find-bottles.cjs` and stored in `dist/bottles.js`: 56 per weekday, 392 in all. The date picks the board by arithmetic, so everyone gets the same one with no waiting and no midnight generator failure. After 56 weeks the bank repeats mirrored left to right, giving 784 days (over two years) before an exact repeat. Mirroring keeps every bottle solvable because robots assemble vertically.

A board is accepted only if a full search of its reachable positions shows that:

- it is solvable, and its shortest route is within the weekday's band;
- every reachable position can still be finished;
- on its shortest route the two snaps happen on different tilts, and not on the first one;
- all open cells are connected;
- the head does not start directly on top of the legs, which looks joined but is not.

Among accepted boards the search prefers few alternative shortest routes, and a target amount of "wander" (the median number of random tilts needed), so bottles are neither trivial nor needles in haystacks.

As a check on how that feels, `tools/rate-bottles.cjs` plays the whole bank as someone who looks two tilts ahead and takes any join they see. Typical (median) results climb steadily: roughly 5 to 7 tilts on Monday, 16 to 19 on Tuesday, 25 to 43 from Wednesday to Saturday, and 60 on Sunday. That is a simulation and not data from real players.

| Day | Board | Pieces | Shortest route |
| --- | --- | --- | --- |
| Monday | 5 × 5 | 3 parts | 4–5 |
| Tuesday | 5 × 5 | 3 parts | 6–7 |
| Wednesday | 5 × 5 | 3 parts + crab | 6–7 |
| Thursday | 5 × 6 | 3 parts | 8–9 |
| Friday | 5 × 6 | 3 parts | 10–11 |
| Saturday | 5 × 6 | 3 parts + crab | 9–11 |
| Sunday | 6 × 6 | 3 parts | 12–14 |

## One level per day

- Today's bottle is the only level. Undo, starting over and trying again for a shorter route are free until the day ends.
- The day changes at midnight in the player's own time zone. A calendar date means the same bottle, robot and number everywhere; only the moment it begins differs.
- A past day that was not finished is **missed**: water where the bottle was, the word "missed", and nothing to press. A link to it leads to today.
- A robot already awake can be visited for good. Its bottle cannot be tilted again.
- A bottle in progress when the date changes can be finished in the open page and counts for its own day. After that, or after leaving or reloading, only the new day's bottle opens. A bottle nobody has tilted yet changes to the new day.
- If a player's date moves back (flying west), saved results are untouched and a finished bottle stays finished. If it jumps ahead (flying east over the date line), the skipped day is missed.
- The practice bottle is a tutorial and not a level.

## The robots

- **Look** is assembled from the date: head, eyes, topper, body, chest emblem, legs and enamel colours. Within a crew, no two share a colour scheme or topper.
- **Name, job and first words.** Crews of seven share a theme for the week (The Night Kitchen, The Lost Property Office). Twenty-six crews are written by hand, 182 robots, before themes come round again with new names, faces and bottles.
- **In the bottle** the head is awake. It watches your finger, braces when it slides, winces when it hits something, looks for its body, and comments. This is the feedback channel for the puzzle as well as the charm.
- **Botle** is the robot in the practice bottle and the host of the shelf.

## Onboarding

First visit opens a tiny practice bottle containing Botle. It is three guided tilts: one instruction at a time, an arrow for the suggested tilt, and the snap rule explained at the moment it happens. It takes about ten seconds and can be skipped. Then today's bottle. Help repeats the rules as three pictures.

## Finish and share

The last part snaps, the eyes open, the cork pops, and the robot stands up out of the bottle and introduces itself. The card is deliberately short: its name, one line in its own words, the tilts beside the shortest possible, Share, Try again, and when tomorrow's robot arrives. "Done for today" sits above it. The robot's job is on the shelf and in the share text.

Share text shows the rhythm of the solve and not the directions:

```
botle 2 · Pim, night baker
🌊🌊🌊🔩🌊🌊💡
7 tilts · shortest is 6
```

🌊 is a tilt, 🔩 a tilt that joined something, 💡 the one that woke it.

## Reasons to come back

1. **Someone specific is next.** The finish names tomorrow's robot and when it arrives, and tomorrow's really is that robot.
2. **The crew.** Seven slots, Monday to Sunday, always in view. Wake all seven, each on its own day, for a crew photo.
3. **The weekly climb.** Monday is a warm-up and Sunday is a proper knot.
4. **The shelf.** Every robot you have woken stays, standing with its crew, and responds when tapped.
5. **No nagging.** A missed day is marked and left alone, and weeks with nobody in them are left off the shelf. "Robots awake" never goes down. Days in a row is shown quietly, when it is two or more.

## Look, sound and feel

- **Place:** looking down on the sea, a bottle bobbing in it, sand inside. The sea colour changes with each crew. Robots are bright enamel toys with dark outlines, so shape reads before colour.
- **Tilt:** the bottle leans in 3D with your finger before you commit, and pieces strain toward the low side. Pieces accelerate, land at different moments, squash, and clink. Snaps flash and climb a scale: first joint, second joint, wake-up tune.
- **Sound** is synthesised with Web Audio, starts only after you interact, and has a visible switch. Each robot has its own five-note tune.
- **Reduced motion:** no lean, bobbing, bubbles or bounce; pieces move quickly and plainly.

## Accessibility

Swipe, mouse drag, four on-screen tilt buttons, arrow keys or WASD. Backspace or Z goes back, R starts over, N nudges. The bottle has a text description, and each tilt is announced with positions and snaps. Parts differ by shape, not colour, and so do the connectors: one brass peg at the neck, two steel ones at the hips. Focus is always visible.

## Scope

In: everything above; works offline from any static host once loaded; progress in localStorage with an in-memory fallback.

Left out, on purpose:

- **Leaderboards, player counts, "x% solved it".** There is no backend, so any number would be invented.
- **Tilting the phone itself.** Sensor permission prompts and accidental tilts would spoil a puzzle about careful tilts.
- **A timer.** It punishes looking, which is the good part.
- **An archive of missed bottles.** It shipped at first and was removed: it turned one level a day into a backlog.
- **Difficulty tabs or a second daily bottle.** One robot a day keeps "did you meet Pim?" a shared question. One is also the whole point: it is a daily thing.
- **Streak freezes, currencies, unlockable cosmetics.**

## Acceptance criteria

Checked by `npm run check`, in a real browser, or both. Not checked: real phones, Safari and Firefox, and screen readers with a person listening.

- [x] `npm run check` passes.
- [x] For all 784 dates in the cycle: the bottle is deterministic, solvable, within its weekday band, and never strands the player from any reachable position.
- [x] Robots do not repeat a look within 365 consecutive days; each crew has seven different names, colour schemes and toppers.
- [x] The robot named as tomorrow's is the one that arrives tomorrow.
- [x] A new visitor sees the practice bottle, can finish or skip it, and reaches today's bottle.
- [x] At 375 × 667 the bottle and its controls fit without scrolling, and nothing scrolls sideways at 375px or desktop.
- [x] Today's bottle can be completed by swipe, by button and by keyboard alone.
- [x] Finishing shows the robot, result, share text and tomorrow; a reload keeps them.
- [x] An unfinished route survives a reload. With localStorage blocked the game still plays. Old `daily-bot:*` data and malformed saves do no harm.
- [x] A past day that was not finished cannot be opened from the week strip, shelf, finish screen or a link; robots already awake can be visited but not replayed.
- [x] The day changes at local midnight, from UTC+14 to UTC-11, and the countdown is right on 23 and 25 hour days. Moving the date back loses nothing.
- [x] A bottle in progress at midnight can be finished and counts for its own day.
- [x] No console errors, no external requests, no inline script or style attributes; the page and header CSP agree.
- [x] With reduced motion set, there is no lean, bob or bounce.

## Changed while building

- The bottle's limpets first looked like googly eyes, which made rocks look alive. Redrawn.
- **Start over** moved up beside the tilt count so that everything fits at 375 x 667 without scrolling.
- Neck and hip connectors were identical, so a head resting on legs looked finished. They now differ.
- The share marks went from plain circles to waves, which read better on light and dark backgrounds.
- The search first chased the most confusing boards it could find. It now aims for a target per weekday.

## Changed after the first version

- **One level per day**, at the owner's request. Missed bottles used to stay openable from the week strip, the shelf, the finish screen and links.
- **Midnight is the player's own.** It used to be midnight UTC, which fell in the middle of the afternoon or evening for many players. The cost is that a friend in another time zone may meet the same robot some hours earlier or later.
- **A shorter finish card**, at the owner's request. The rhythm of waves (now only in the share text), the mood word, the job, and a second quote about tomorrow were removed.
