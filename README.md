# Afterimage

Static trainer for reaction speed, focus, short-term and long-term memory. Seventeen tests, no build step, no backend, works offline after the first load over HTTPS or localhost.

Based on `github.com/nickburser122/reaction-time-lite`, formerly "Reaction Time". This version has not been deployed.

## What changed

- New name, same two skins, fonts and colours.
- Tests are grouped into Speed, Focus, Short-term and Long-term, each with its own page.
- Today: a five-test session on the index that rotates daily and links from one result to the next test.
- Four new tests: Glance, Reverse, Dual and Recall.
- Noise covers sixteen tests, with three levels and optional sound.
- The single script is split into modules driven by one registry.

## Paths

| Path | View |
| --- | --- |
| `#/` | Today and every test |
| `#/speed`, `#/focus`, `#/short`, `#/long` | One group |
| `#/reaction`, `#/choice`, `#/aim`, `#/timing`, `#/glance` | Speed |
| `#/inhibit`, `#/stroop`, `#/flanker`, `#/track` | Focus |
| `#/sequence`, `#/digits`, `#/reverse`, `#/grid`, `#/order`, `#/nback`, `#/dual` | Short-term |
| `#/recall` | Long-term |

## New tests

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
- Recall has no noise.
- Noise shows fast-changing content. Reduced-motion settings do not remove it. Leave it off if flashing is a problem.

## What to expect

Practice reliably improves the tests themselves. Transfer to everyday memory and reactions is much less certain. Spaced recall has strong evidence for the material you study, so your own pairs in Recall are the most direct long-term benefit. Glance is modelled on useful-field-of-view training, but is not a clinical version. This is not a medical tool.

## Controls

- Space, Enter or tap: start, Reaction, Timing, Go / No-Go, N-Back
- Left and Right: Choice, Flanker, the arrow in Glance, place and letter in Dual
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
