# Afterimage

Static trainer for reaction speed, frame timing, focus, math, short-term and long-term memory, plus one visual puzzle. Thirty-eight tests, no build step, no backend, works offline after the first load over HTTPS or localhost.

Copied from `github.com/nickburser122/Afterimage` (`main`, December 2026). This version has not been deployed.

## What changed

- Overlay is a new visual puzzle in its own Puzzle group.
- The title, intro and navigation are static HTML with inline styles, so the first screen does not wait for scripts or stylesheets.
- Tests without records show a quiet dash, Today has a progress bar, and group titles stay in view on wide screens.
- Math has twelve tests, ten of them new.
- Frames has seven tests, five of them new. A strip shows how many frames early or late each press was.
- Bold and Calm each have their own shapes, motion and type. Both use the same layout measurements.
- Today has seven steps, with one frame test and one math test every day.
- The unused `js/app.js` and three unused fonts are left out.

## Paths

| Path | View |
| --- | --- |
| `#/` | Today and every test |
| `#/speed`, `#/frames`, `#/focus`, `#/short`, `#/numbers`, `#/puzzle`, `#/long` | One group |
| `#/reaction`, `#/choice`, `#/aim`, `#/timing`, `#/glance` | Speed |
| `#/frame`, `#/link`, `#/window`, `#/hold`, `#/double`, `#/route`, `#/mash` | Frames |
| `#/inhibit`, `#/stroop`, `#/flanker`, `#/match`, `#/track` | Focus |
| `#/sequence`, `#/digits`, `#/reverse`, `#/grid`, `#/order`, `#/nback`, `#/dual` | Short-term |
| `#/sums`, `#/times`, `#/divide`, `#/column`, `#/missing`, `#/remainder`, `#/next`, `#/chain`, `#/make`, `#/larger`, `#/prime`, `#/equal` | Math |
| `#/overlay` | Puzzle |
| `#/recall` | Long-term |

## Frame tests

Inspired by speedrun inputs. One frame is 1/60 of a second (16.7 ms) on every screen. Presses use the browser's event time, not the time the script ran.

- Just Frame: four lamps light on a beat; press with the fourth.
- Link: two lamps flash; press twice with the same gap.
- Window: press while the line is inside the block. It narrows through 12, 9, 7, 5, 4, 3, 2 and 1 frames. The score is the narrowest window landed.
- Hold: hold for 6 to 45 frames, then let go.
- Double: press F and J, or two thumbs, on the same frame.
- Route: sixteen arrows cross a line. A miss or wrong direction counts as ten frames.
- Mash: presses in five seconds.

Limits:

- Screen and input delay add to Just Frame, Window and Route, so compare runs on the same device. A constant delay cancels out in Link and Hold. Uneven delay still moves single results.
- Just Frame, Link and Window repeat an attempt with a dropped screen frame, and end without a score after eight repeats. Route leaves affected arrows out and needs twelve of sixteen to score.
- If the browser rounds time to more than 4 ms, the timed tests do not run. Mash still does.
- A browser cannot measure the delay of your screen, mouse or keyboard, so exact hits are not laboratory measurements.

## Math tests

- Sums, Times, Divide, Column, Missing, Remainder and Next: type answers for one minute. Problems grow as you solve them, and Skip costs nothing.
- Chain: steps appear one at a time; type the final total. Two misses end the run.
- Make: pick tiles that add up to the target. Any combination that works counts.
- Larger, Prime and Equal: twenty left or right answers. Times are saved from 80% accuracy.

## Puzzle

Overlay shows a target and four to eight layers. Pick the stated number of layers that make the target when stacked. Two lit tiles in the same place cancel out; three leave it lit.

- Twelve generated puzzles, growing from 3 × 3 to 5 × 5 tiles and from two layers to five.
- Each has exactly one answer. The layers are checked so that no other combination gives the same picture.
- Every layer is symmetrical in some way, which gives you something to reason from.
- There is no clock. A miss shows which tiles are off and lets you try the same puzzle again. The third miss ends the run.
- The score is the number of puzzles solved. It has no noise and is not part of Today, because it can take much longer than the other steps.

## Other tests

- Match: two patterns, same or different. One tile may have moved.
- Glance: a centre arrow and an outer disc appear together for 500 ms down to 17 ms, then a mask. Answer the arrow, then the position. Both must be right. 26 trials; the score is the mean exposure of the last ten.
- Reverse: digit span typed backwards. Starts at 3; missing the first number scores 0.
- Dual: N-back on place and letter together. Up to four errors clear a block.
- Recall: word pairs that return after 1, 3, 7, 14, 30, 60 and 120 days. A run holds up to 15 reviews and 5 new pairs. A miss goes back to one day and repeats in the same run. You can add your own pairs. The score is the number of pairs recalled at least a day after learning.

## Styles

- Bold: pink and deep green, Unbounded, square edges, hard double-print shadows, stepped motion.
- Calm: blue and yellow, light Geist, round shapes, soft glow, slow motion.

`index.html` holds the colour and font tokens of both styles, plus the header and title styles. `css/style.css` owns spacing, box sizes and line heights for everything else. The skin files change colour, type, shape and motion. Stage patterns are hidden during a run.

## Noise

| Level | Effect |
| --- | --- |
| Low | Sparse distractions |
| Mid | The original Noise on Digits, Sequence, Grid and Track; regular distractions elsewhere |
| High | Dense distractions and drifting shapes |

- Distractions resemble the task: false targets in Aim, colour words in Stroop, letters in N-Back, numbers in Math.
- Sound adds tones and hiss. Mid and High also speak stray words, if the browser has a local English voice.
- Each level, with and without sound, keeps its own records.
- Recall, Overlay and the frame tests have no noise.
- Noise shows fast-changing content. Reduced-motion settings do not remove it. Leave it off if flashing is a problem.

## What to expect

Practice reliably improves the tests themselves. Transfer to everyday memory and reactions is much less certain. Spaced recall has strong evidence for the material you study, so your own pairs in Recall are the most direct long-term benefit. Glance is modelled on useful-field-of-view training, but is not a clinical version. This is not a medical tool.

## Controls

- Space, Enter or tap: start, Reaction, Timing, Just Frame, Link, Window, Hold, Mash, Go / No-Go, N-Back
- F and J, or two thumbs: Double
- Arrow keys or on-screen arrows: Route
- Left and Right: Choice, Flanker, Match, Equal, Larger, Prime, the arrow in Glance, place and letter in Dual
- 1 to 8 or tap: position in Glance
- 1 to 6 or tap: tiles in Make
- 1 to 8 or tap: layers in Overlay; Enter lays them
- R, G, B, Y: Stroop
- Esc: stop a run, or return to the index

## Storage

All data stays in `localStorage`. The old key names are kept so records carry over on the same origin. On a new address, export from the old one and import here.

| Key | Content |
| --- | --- |
| `reaction-time.v1` | `{ [id]: [{ s, t }] }`, last 200 runs per id |
| `reaction-time.noise` | `low`, `1` (mid) or `high`; absent when off |
| `reaction-time.skin`, `reaction-time.theme` | Appearance |
| `afterimage.sound` | `1` when noise sound is on |
| `afterimage.deck` | Recall pairs: `{ id, cue, ans, own, box, due, born, last }` |

Noise ids add `-noise-low`, `-noise` or `-noise-high`, then `-sound` when sound is on. Export and import include the Recall deck, and older exports still import. Erase removes scores and the deck.

## Files

- `js/registry.js` groups and tests
- `js/tests/` test logic, one file per group
- `js/device.js` device effects, screen rate and clock checks
- `js/noise.js` distractions and sound
- `js/session.js` the daily session
- `js/store.js` records and deck
- `js/views/` index and test pages
- `js/main.js` router, `js/theme.js` appearance, `js/core.js` helpers
- `css/style.css` layout, `css/bold.css` Bold, `css/calm.css` Calm
- `sw.js` offline cache

To add a test, write its function in `js/tests/` and add one entry to `TESTS`. Add new files to `ASSETS` in `sw.js` and new modules to the `modulepreload` list in `index.html`. A new group also needs a link in the `index.html` navigation.

The stylesheets sit at the end of `body` on purpose: the title paints first, and `js/main.js` still waits for them.

The app uses ES modules, so open it through a web server, not as a local file.

## Next steps

- Measure LCP on the published address, on a phone
- Play Overlay to the end and adjust `LEVELS` in `js/tests/puzzle.js` if it is too easy or hard
- Play the new frame tests on the keyboards, phones and screens you use
- Publish it and move old records across
- Test sound and speech on the phones you use
