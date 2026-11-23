# botle

A minimal daily robot puzzle built with HTML, CSS, and JavaScript. No build step or backend required.

The clean home screen introduces the game and offers Play/Continue plus direct difficulty choices. Play opens a separate, centered game view with difficulty tabs above the board and compact command controls below it. The Home button and browser back return to the welcome screen without losing a route. A difficulty hash such as `#hard` opens directly into that puzzle.

Serve `dist/` with a static HTTP server, for example `python3 -m http.server 4173 --directory dist`.

Three original puzzles arrive each UTC day, with Easy, Medium, and Hard tabs. Each level has a different board, its own saved route and solved state, and a daily completion checkmark. You can switch levels mid-run without losing a route. Share links include the level; the browser also remembers your last selected level.

| Level | Board | Obstacles | Shortest route | Command budget |
| --- | --- | --- | --- | --- |
| Easy | 4 × 4 | 3 | 7–9 commands | 16 |
| Medium | 5 × 5 | 6 | 12–16 commands | 24 |
| Hard | 6 × 6 | 11 | 19–24 commands | 32 |

The UTC date and difficulty seed deterministic board generators. An orientation-aware breadth-first search validates every board and finds a shortest command sequence. Everyone sees the same three boards on the same UTC date. Difficulty bands do not overlap. Original single-puzzle progress is preserved under Medium. The game works without local storage, too.

Controls: W = forward, A = left turn, D = right turn, Backspace = undo. Buttons work on desktop and mobile. Turns rotate in place. The route stops on reaching home, hitting an obstacle, or leaving the board. Difficulty tabs support arrow keys, Home, and End.

The game piece has an upright robot face, antenna, and ears. A separate triangular direction marker rotates around it; the Facing label below the board updates with each turn. Turns animate by a quarter turn, including when crossing the up/left boundary.

Run all syntax and regression checks with `npm run check` (no dependency installation required). Tests cover 2,190 generated daily boards, navigation, cancellation, date rollover, storage failures, malformed saves, clipboard failures, and release configuration. Controller tests use a small DOM test double; they do not substitute for browser or HTTP-header verification.

## Publishing

Upload only the contents of `dist/` to a static HTTPS host. The root must contain `index.html`, `style.css`, `icon.svg`, `puzzle.js`, `progress.js`, `app.js`, and `_headers`. There is no backend, database, API key, build step, or runtime package dependency.

`_headers` configures CSP, clickjacking protection, MIME sniffing protection, referrer policy, restricted browser permissions, HSTS, and asset revalidation on hosts that support that format, including Cloudflare Workers static assets. On another host, configure equivalent HTTP response headers. The HTML CSP meta tag is a fallback; frame restrictions and HSTS require actual HTTP headers. Verify the live response headers after deployment. See the [Cloudflare header documentation](https://developers.cloudflare.com/workers/static-assets/headers/) and [MDN CSP documentation](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy).

The policy is for a standalone website and prevents embedding in an iframe. The app uses system fonts and makes no third-party font, analytics, or API requests. Dynamic styles are set through individual CSS properties; the policy blocks inline script handlers and style attributes. See [MDN's explanation](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/style-src-attr#violation_cases).

## Review findings and limits

The pre-publication review fixed stale running status after navigation, interrupted-run races, loss of level progress when browser storage is blocked, invalid completion records, midnight resume behavior, stale clipboard responses, and stale-tab overwrites of completed puzzles. Original Medium saves remain supported. If persistent storage is blocked or full, progress remains available for the current visit but cannot be promised after a reload.

No exposed credentials, runtime dependency packages, server endpoints, or user-controlled HTML insertion were found in the reviewed application files. Remaining `innerHTML` assignments use fixed templates or command icons selected from an allowlist; saved commands and URL difficulty values are validated before rendering. This review cannot guarantee the absence of every defect or validate a hosting platform that has not been deployed.

Scores, daily dates, and puzzle solutions are client-side and can be inspected or changed by a visitor. They are suitable for a casual puzzle, not trusted rankings, prizes, or anti-cheat. Browser data is origin-specific: progress from the local file preview will not transfer automatically to a new public hostname. The live host's HTTPS, headers, access controls, and mobile browser behavior still require production verification.
