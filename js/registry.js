import { VARIANTS } from './noise.js';
import { aim, choice, glance, reaction, timing } from './tests/speed.js';
import { flanker, inhibit, stroop, track } from './tests/focus.js';
import { digits, dual, grid, nback, order, reverse, sequence } from './tests/memory.js';
import { recall, recallSide, recallStatus } from './tests/recall.js';

export const GROUPS = [
  { id: 'speed', name: 'Speed', note: 'See it, answer it' },
  { id: 'focus', name: 'Focus', note: 'Hold on to what matters' },
  { id: 'short', name: 'Short-term', note: 'Keep it for seconds' },
  { id: 'long', name: 'Long-term', note: 'Keep it for months' }
];

const CENTRE = [24, 22];
const BOARD = [34, 38];

export const TESTS = [
  { id: 'reaction', group: 'speed', name: 'Reaction', unit: 'ms', lower: true, rule: 'Press the moment the field lights. Five trials.', noise: 'Stray words and false prompts.', lure: 'words', clear: CENTRE, run: reaction },
  { id: 'choice', group: 'speed', name: 'Choice', unit: 'ms', lower: true, rule: 'Follow the arrow. Arrow keys or tap that side.', noise: 'Stray arrows around the real one.', lure: 'arrows', clear: CENTRE, run: choice },
  { id: 'aim', group: 'speed', name: 'Aim', unit: 'ms', lower: true, rule: 'Hit twenty targets. Mean time per target.', noise: 'Red false targets. Tapping one is a miss.', lure: 'targets', run: aim },
  { id: 'timing', group: 'speed', name: 'Timing', unit: 'ms', lower: true, rule: 'Press as the dot crosses the line. Mean error.', noise: 'Shapes pop up around the line.', lure: 'shapes', clear: [44, 18], run: timing },
  { id: 'glance', group: 'speed', name: 'Glance', unit: 'ms', lower: true, rule: 'Catch the centre arrow and the outer disc in one look. Each look gets shorter.', noise: 'Shapes pop up at the edges.', lure: 'shapes', clear: BOARD, run: glance },
  { id: 'inhibit', group: 'focus', name: 'Go / No-Go', unit: 'ms', lower: true, rule: 'Press for the disc. Hold for the square.', noise: 'Stray discs and squares at the edges.', lure: 'shapes', clear: CENTRE, run: inhibit },
  { id: 'stroop', group: 'focus', name: 'Stroop', unit: 'ms', lower: true, rule: 'Name the ink, not the word. Keys R G B Y.', noise: 'More colour words in the wrong inks.', lure: 'colours', clear: [30, 22], run: stroop },
  { id: 'flanker', group: 'focus', name: 'Flanker', unit: 'ms', lower: true, rule: 'Answer the centre arrow. Ignore the rest.', noise: 'Stray arrows above and below the row.', lure: 'arrows', clear: [40, 20], run: flanker },
  { id: 'track', group: 'focus', name: 'Track', unit: 'levels', lower: false, rule: 'Follow the marked dots through the crowd, then pick them.', noise: 'Dots flash at random while they move.', native: true, lure: 'shapes', run: track },
  { id: 'sequence', group: 'short', name: 'Sequence', unit: 'steps', lower: false, rule: 'Repeat the pattern. It grows by one.', noise: 'Red decoys flash during the pattern.', native: true, lure: 'shapes', clear: BOARD, run: sequence },
  { id: 'digits', group: 'short', name: 'Digits', unit: 'digits', lower: false, rule: 'Read the number. Type it back.', noise: 'Stray numbers flood the screen while you read and hold.', native: true, lure: 'numbers', clear: CENTRE, run: digits },
  { id: 'reverse', group: 'short', name: 'Reverse', unit: 'digits', lower: false, rule: 'Read the number. Type it backwards.', noise: 'Stray numbers flood the screen while you read and hold.', native: true, lure: 'numbers', clear: CENTRE, run: reverse },
  { id: 'grid', group: 'short', name: 'Grid', unit: 'levels', lower: false, rule: 'Recall the lit tiles. Three lives.', noise: 'Red decoys flicker over and after the pattern.', native: true, lure: 'shapes', clear: BOARD, run: grid },
  { id: 'order', group: 'short', name: 'Order', unit: 'numbers', lower: false, rule: 'Tap the numbers in order. They hide after the first.', noise: 'Stray numbers around the board.', lure: 'numbers', clear: BOARD, run: order },
  { id: 'nback', group: 'short', name: 'N-Back', unit: 'levels', lower: false, rule: 'Press when the letter matches the one N steps back. N grows.', noise: 'Stray letters around the real one.', lure: 'letters', clear: CENTRE, run: nback },
  { id: 'dual', group: 'short', name: 'Dual', unit: 'levels', lower: false, rule: 'Track place and letter at once. Mark each match N steps back.', noise: 'Stray letters around the board.', lure: 'letters', clear: BOARD, run: dual },
  { id: 'recall', group: 'long', name: 'Recall', unit: 'pairs', lower: false, rule: 'Learn pairs. They return after 1, 3, 7, 14, 30, 60 and 120 days.', run: recall, side: recallSide, status: recallStatus }
];

export const noiseIds = t => (t.noise ? VARIANTS.map(v => t.id + v) : []);
export const allIds = t => [t.id, ...noiseIds(t)];
export const IDS = TESTS.flatMap(allIds);
