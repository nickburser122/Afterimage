import { VARIANTS } from './noise.js';
import { aim, choice, glance, reaction, timing } from './tests/speed.js';
import { flanker, inhibit, match, stroop, track } from './tests/focus.js';
import { double, frame, hold, link, mash, route, shrink } from './tests/frames.js';
import { digits, dual, grid, nback, order, reverse, sequence } from './tests/memory.js';
import { chain, column, divide, equal, larger, make, missing, pace, prime, remainder, sums, times } from './tests/numbers.js';
import { fold, foldDemo } from './tests/puzzle/fold.js';
import { halves, halvesDemo } from './tests/puzzle/halves.js';
import { overlay, overlayDemo } from './tests/puzzle/overlay.js';
import { crest, crests } from './tests/long/crest.js';
import { places, spots } from './tests/long/places.js';
import { pairs, recall, recallSide } from './tests/long/recall.js';

export const GROUPS = [
  { id: 'speed', name: 'Speed', note: 'See it, answer it' },
  { id: 'frames', name: 'Frames', note: 'Inputs inspired by speedruns, timed to one sixtieth of a second' },
  { id: 'focus', name: 'Focus', note: 'Hold on to what matters' },
  { id: 'short', name: 'Short-term', note: 'Keep it for seconds' },
  { id: 'numbers', name: 'Math', note: 'Work it out in your head' },
  { id: 'puzzle', name: 'Puzzle', note: 'No clock. Look, then think' },
  { id: 'long', name: 'Long-term', note: 'Keep it for months' }
];

const CENTRE = [24, 22];
const BOARD = [34, 38];

export const TESTS = [
  { id: 'reaction', group: 'speed', name: 'Reaction', unit: 'ms', lower: true, device: ['screen', 'input'], rule: 'Press the moment the field lights. Five trials.', noise: 'Stray words and false prompts.', lure: 'words', clear: CENTRE, run: reaction },
  { id: 'choice', group: 'speed', name: 'Choice', unit: 'ms', lower: true, device: ['screen', 'input'], rule: 'Follow the arrow. Arrow keys or tap that side.', noise: 'Stray arrows around the real one.', lure: 'arrows', clear: CENTRE, run: choice },
  { id: 'aim', group: 'speed', name: 'Aim', unit: 'ms', lower: true, device: ['screen', 'input', 'pointer', 'size'], rule: 'Hit twenty targets. Mean time per target.', noise: 'Red false targets. Tapping one adds an extra tap.', lure: 'targets', run: aim },
  { id: 'timing', group: 'speed', name: 'Timing', unit: 'ms', lower: true, device: ['screen', 'input'], rule: 'Press as the dot crosses the line. Mean error.', noise: 'Shapes pop up around the line.', lure: 'shapes', clear: [44, 18], run: timing },
  { id: 'glance', group: 'speed', name: 'Glance', unit: 'ms', lower: true, device: ['refresh'], rule: 'Catch the centre arrow and the outer disc in one look. Each look gets shorter.', noise: 'Shapes pop up at the edges.', lure: 'shapes', clear: BOARD, run: glance },
  { id: 'frame', group: 'frames', name: 'Just Frame', unit: 'frames', lower: true, device: ['screen', 'input', 'drops'], rule: 'Four lamps light on a beat. Press with the fourth. Mean distance over ten tries.', run: frame },
  { id: 'link', group: 'frames', name: 'Link', unit: 'frames', lower: true, device: ['steady', 'jitter', 'drops'], rule: 'Two lamps flash. Press twice with the same gap. Mean distance over ten tries.', run: link },
  { id: 'window', group: 'frames', name: 'Window', unit: 'frames', lower: true, device: ['screen', 'input', 'drops'], rule: 'Press while the line is inside the block. It narrows from twelve frames to one. Three misses end the run.', run: shrink },
  { id: 'hold', group: 'frames', name: 'Hold', unit: 'frames', lower: true, device: ['steady', 'jitter'], rule: 'Hold for the number of frames shown, then let go. Mean distance over ten tries.', run: hold },
  { id: 'double', group: 'frames', name: 'Double', unit: 'frames', lower: true, device: ['poll', 'jitter'], rule: 'Press F and J on the same frame, or tap with two thumbs. Mean gap over ten tries.', run: double },
  { id: 'route', group: 'frames', name: 'Route', unit: 'frames', lower: true, device: ['screen', 'input', 'drops'], rule: 'Sixteen arrows cross a line. Press each one on its frame. A miss counts as ten frames.', run: route },
  { id: 'mash', group: 'frames', name: 'Mash', unit: 'taps', lower: false, device: ['travel', 'pointer'], rule: 'Press as often as you can in five seconds. Space, Enter or taps.', run: mash },
  { id: 'inhibit', group: 'focus', name: 'Go / No-Go', unit: 'ms', lower: true, device: ['screen', 'input'], rule: 'Press for the disc. Hold for the square.', noise: 'Stray discs and squares at the edges.', lure: 'shapes', clear: CENTRE, run: inhibit },
  { id: 'stroop', group: 'focus', name: 'Stroop', unit: 'ms', lower: true, device: ['screen', 'input', 'pointer'], rule: 'Name the ink, not the word. Keys R G B Y.', noise: 'More colour words in the wrong inks.', lure: 'colours', clear: [30, 22], run: stroop },
  { id: 'flanker', group: 'focus', name: 'Flanker', unit: 'ms', lower: true, device: ['screen', 'input'], rule: 'Answer the centre arrow. Ignore the rest.', noise: 'Stray arrows above and below the row.', lure: 'arrows', clear: [40, 20], run: flanker },
  { id: 'match', group: 'focus', name: 'Match', unit: 'ms', lower: true, device: ['screen', 'input'], rule: 'Two patterns. Say if they are the same. One tile may have moved.', noise: 'Shapes pop up around the patterns.', lure: 'shapes', clear: [44, 34], run: match },
  { id: 'track', group: 'focus', name: 'Track', unit: 'levels', lower: false, device: ['size'], rule: 'Follow the marked dots through the crowd, then pick them.', noise: 'Dots flash at random while they move.', native: true, lure: 'shapes', run: track },
  { id: 'sequence', group: 'short', name: 'Sequence', unit: 'steps', lower: false, rule: 'Repeat the pattern. It grows by one.', noise: 'Red decoys flash during the pattern.', native: true, lure: 'shapes', clear: BOARD, run: sequence },
  { id: 'digits', group: 'short', name: 'Digits', unit: 'digits', lower: false, rule: 'Read the number. Type it back.', noise: 'Stray numbers flood the screen while you read and hold.', native: true, lure: 'numbers', clear: CENTRE, run: digits },
  { id: 'reverse', group: 'short', name: 'Reverse', unit: 'digits', lower: false, rule: 'Read the number. Type it backwards.', noise: 'Stray numbers flood the screen while you read and hold.', native: true, lure: 'numbers', clear: CENTRE, run: reverse },
  { id: 'grid', group: 'short', name: 'Grid', unit: 'levels', lower: false, rule: 'Recall the lit tiles. Three lives.', noise: 'Red decoys flicker over and after the pattern.', native: true, lure: 'shapes', clear: BOARD, run: grid },
  { id: 'order', group: 'short', name: 'Order', unit: 'numbers', lower: false, rule: 'Tap the numbers in order. They hide after the first.', noise: 'Stray numbers around the board.', lure: 'numbers', clear: BOARD, run: order },
  { id: 'nback', group: 'short', name: 'N-Back', unit: 'levels', lower: false, rule: 'Press when the letter matches the one N steps back. N grows.', noise: 'Stray letters around the real one.', lure: 'letters', clear: CENTRE, run: nback },
  { id: 'dual', group: 'short', name: 'Dual', unit: 'levels', lower: false, rule: 'Track place and letter at once. Mark each match N steps back.', noise: 'Stray letters around the board.', lure: 'letters', clear: BOARD, run: dual },
  { id: 'sums', group: 'numbers', name: 'Sums', unit: 'sums', lower: false, device: ['typing'], rule: 'Solve as many as you like in one minute. Right answers move on by themselves.', noise: 'Stray numbers around the sum.', lure: 'numbers', clear: [32, 30], run: sums },
  { id: 'times', group: 'numbers', name: 'Times', unit: 'answers', lower: false, device: ['typing'], rule: 'Multiply for one minute. Tables first, then two digits and three factors.', noise: 'Stray numbers around the sum.', lure: 'numbers', clear: [32, 30], run: times },
  { id: 'divide', group: 'numbers', name: 'Divide', unit: 'answers', lower: false, device: ['typing'], rule: 'Divide for one minute. Every answer is a whole number.', noise: 'Stray numbers around the sum.', lure: 'numbers', clear: [32, 30], run: divide },
  { id: 'column', group: 'numbers', name: 'Column', unit: 'columns', lower: false, device: ['typing'], rule: 'Add the whole column. It grows from three numbers to six. One minute.', noise: 'Stray numbers around the column.', lure: 'numbers', clear: [32, 40], run: column },
  { id: 'missing', group: 'numbers', name: 'Missing', unit: 'answers', lower: false, device: ['typing'], rule: 'Find the number behind the question mark. One minute.', noise: 'Stray numbers around the sum.', lure: 'numbers', clear: [36, 30], run: missing },
  { id: 'remainder', group: 'numbers', name: 'Remainder', unit: 'answers', lower: false, device: ['typing'], rule: 'Type what is left over after dividing. Zero counts. One minute.', noise: 'Stray numbers around the sum.', lure: 'numbers', clear: [32, 30], run: remainder },
  { id: 'next', group: 'numbers', name: 'Next', unit: 'patterns', lower: false, device: ['typing'], rule: 'Work out the pattern and type the next number. One minute.', noise: 'Stray numbers around the pattern.', lure: 'numbers', clear: [42, 30], run: pace },
  { id: 'chain', group: 'numbers', name: 'Chain', unit: 'steps', lower: false, rule: 'Steps appear one at a time. Keep the total and type it at the end. Two misses end the run.', noise: 'Stray numbers around each step.', lure: 'numbers', clear: CENTRE, run: chain },
  { id: 'make', group: 'numbers', name: 'Make', unit: 'targets', lower: false, device: ['pointer'], rule: 'Pick tiles that add up to the target. Tap or press 1 to 6. One minute.', noise: 'Stray numbers around the tiles.', lure: 'numbers', clear: [38, 36], run: make },
  { id: 'larger', group: 'numbers', name: 'Larger', unit: 'ms', lower: true, device: ['screen', 'input'], rule: 'Pick the side worth more. Products, fractions and percentages.', noise: 'Stray numbers above and below.', lure: 'numbers', clear: [44, 24], run: larger },
  { id: 'prime', group: 'numbers', name: 'Prime', unit: 'ms', lower: true, device: ['screen', 'input'], rule: 'Say if the number is prime. All of them are odd.', noise: 'Stray numbers around the real one.', lure: 'numbers', clear: [30, 24], run: prime },
  { id: 'equal', group: 'numbers', name: 'Equal', unit: 'ms', lower: true, device: ['screen', 'input'], rule: 'Two sums. Say if they come to the same number.', noise: 'Stray numbers above and below the sums.', lure: 'numbers', clear: [44, 24], run: equal },
  { id: 'overlay', group: 'puzzle', name: 'Overlay', unit: 'puzzles', lower: false, rule: 'Choose the layers that make the target. Where two lit tiles meet, both go out. Twelve puzzles, three misses.', run: overlay, demo: overlayDemo },
  { id: 'fold', group: 'puzzle', name: 'Fold', unit: 'puzzles', lower: false, rule: 'Paper is folded, then punched. Mark every hole in the open sheet. Twelve puzzles, three misses.', run: fold, demo: foldDemo },
  { id: 'halves', group: 'puzzle', name: 'Halves', unit: 'puzzles', lower: false, rule: 'Cut the shape into two identical pieces. Turned and flipped pieces count. Twelve puzzles, three misses.', run: halves, demo: halvesDemo },
  { id: 'recall', group: 'long', name: 'Recall', unit: 'pairs', lower: false, rule: 'Learn pairs. They return after 1, 3, 7, 14, 30, 60 and 120 days.', run: recall, side: recallSide, deck: pairs },
  { id: 'crest', group: 'long', name: 'Crest', unit: 'crests', lower: false, rule: 'Put names to emblems. Each returns on the same days as Recall. One wrong letter is forgiven.', run: crest, deck: crests },
  { id: 'places', group: 'long', name: 'Places', unit: 'places', lower: false, rule: 'Remember where things are kept, room by room. Each returns on the same days as Recall.', run: places, deck: spots }
];

export const DECKS = TESTS.filter(t => t.deck).map(t => t.deck);

export const noiseIds = t => (t.noise ? VARIANTS.map(v => t.id + v) : []);
export const allIds = t => [t.id, ...noiseIds(t)];
export const IDS = TESTS.flatMap(allIds);
