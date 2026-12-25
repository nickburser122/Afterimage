# Afterimage

Static trainer for reaction speed, frame timing, focus, numbers, short-term and long-term memory. Twenty-two tests, no build step, no backend, works offline after the first load over HTTPS or localhost.

Copied from `github.com/nickburser122/Afterimage` at commit `f241a45`. This version has not been deployed.

## What changed

- New look for both skins. Bold is pink and deep green with Unbounded; Calm is blue and yellow with Geist.
- The index opens with a working afterimage: stare at the dot for 12 seconds.
- Two frame tests: Just Frame and Link.
- Three new tests: Match, Sums and Equal.
- Every test page lists what the device changes, one effect per line.
- Results state what happened without counting mistakes or comparing you with your best.
- Today has six steps.
- The unused `js/app.js` and three unused fonts are gone.

## Paths

| Path | View |
| --- | --- |
| `#/` | Today and every test |
| `#/speed`, `#/frames`, `#/focus`, `#/short`, `#/numbers`, `#/long` | One group |
| `#/reaction`, `#/choice`, `#/aim`, `#/timing`, `#/glance` | Speed |
| `#/frame`, `#/link` | Frames |
| `#/inhibit`, `#/stroop`, `#/flanker`, `#/match`, `#/track` | Focus |
| `#/sequence`, `#/digits`, `#/reverse`, `#/grid`, `#/order`, `#/nback`, `#/dual` | Short-term |
| `#/sums`, `#/equal` | Numbers |
| `#/recall` | Long-term |

## Frame tests

One frame is 1/60 of a second (16.7 ms) on every screen. Presses use the browser's event time, not the time the script ran.

- Just Frame: four lamps light on a beat; press with the fourth. Screen and input delay add to the result, so compare runs on the same device.
- Link: two lamps flash; press twice with the same gap. A constant delay cancels out, so this is the more reliable of the two. Uneven input delay still moves single results.
- An attempt with a dropped screen frame is discarded and runs again. After eight repeats the run ends without a score.
- If the browser rounds time to more than 4 ms, the test does not run.
- A browser cannot measure the delay of your screen, mouse or keyboard, so exact hits are not laboratory measurements.

## Other tests

- Match: two patterns, same or different. One tile may have moved.
- Sums: mental arithmetic for one minute. The sums grow as you solve them.
- Equal: two sums, same value or not.

- Glance: a centre arrow and an outer disc appear together for 500 ms down to 17 ms, then a mask. Answer the arrow, then the position. Both must be right. 26 trials; the score is the mean exposure of the last ten.
- Reverse: digit span typed backwards. Starts at 3; missing the first number scores 0.
- Dual: N-back on place and letter together. Up to four errors clear a block.
- Recall: word pairs that return after 1, 3, 7, 14, 30, 60 and 120 days. A run holds up to 15 reviews and 5 new pairs. A miss goes back to one day and repeats in the same run. You can add your own pairs. The score is the number of pairs recalled at least a day after learning.

## Noise

| Level | Effect |
| --- | --- |
| Low | Sparse distractions |
| Mid | The original Noise on Digits, Sequence, Grid and Track; regular distractions elsewhere |
| High | Dense distractions and drifting shapes |

- Distractions resemble the task: false targets in Aim, colour words in Stroop, letters in N-Back.
- Sound adds tones and hiss. Mid and High also speak stray words, if the browser has a local English voice.
- Each level, with and without sound, keeps its own records.
- Recall, Just Frame and Link have no noise.
- Noise shows fast-changing content. Reduced-motion settings do not remove it. Leave it off if flashing is a problem.

## What to expect

Practice reliably improves the tests themselves. Transfer to everyday memory and reactions is much less certain. Spaced recall has strong evidence for the material you study, so your own pairs in Recall are the most direct long-term benefit. Glance is modelled on useful-field-of-view training, but is not a clinical version. This is not a medical tool.

## Controls

- Space, Enter or tap: start, Reaction, Timing, Just Frame, Link, Go / No-Go, N-Back
- Left and Right: Choice, Flanker, Match, Equal, the arrow in Glance, place and letter in Dual
- 1 to 8 or tap: position in Glance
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
- `css/style.css` layout and Calm, `css/bold.css` Bold
- `sw.js` offline cache

To add a test, write its function in `js/tests/` and add one entry to `TESTS`. Add new files to `ASSETS` in `sw.js`.

The app uses ES modules, so open it through a web server, not as a local file.

## Next steps

- Publish it and move old records across
- Test sound and speech on the phones you use
