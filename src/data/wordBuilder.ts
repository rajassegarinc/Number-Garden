import { shuffle } from './questionGenerators';

export interface PictureWord {
  word: string;
  picture: string;
}

/** Picture words grouped by length: level 1 = 3 letters, 2 = 4, 3 = 5.
 * Every word is something a young child can recognise from its emoji. */
export const WORD_LEVELS: PictureWord[][] = [
  [
    { word: 'cat', picture: '🐱' },
    { word: 'dog', picture: '🐶' },
    { word: 'pig', picture: '🐷' },
    { word: 'cow', picture: '🐮' },
    { word: 'hen', picture: '🐔' },
    { word: 'fox', picture: '🦊' },
    { word: 'bat', picture: '🦇' },
    { word: 'bee', picture: '🐝' },
    { word: 'ant', picture: '🐜' },
    { word: 'owl', picture: '🦉' },
    { word: 'sun', picture: '☀️' },
    { word: 'bus', picture: '🚌' },
    { word: 'car', picture: '🚗' },
    { word: 'cup', picture: '☕' },
    { word: 'hat', picture: '🎩' },
    { word: 'egg', picture: '🥚' },
    { word: 'bed', picture: '🛏️' },
    { word: 'box', picture: '📦' },
    { word: 'key', picture: '🔑' },
    { word: 'map', picture: '🗺️' },
  ],
  [
    { word: 'fish', picture: '🐟' },
    { word: 'frog', picture: '🐸' },
    { word: 'duck', picture: '🦆' },
    { word: 'bear', picture: '🐻' },
    { word: 'lion', picture: '🦁' },
    { word: 'goat', picture: '🐐' },
    { word: 'deer', picture: '🦌' },
    { word: 'crab', picture: '🦀' },
    { word: 'star', picture: '⭐' },
    { word: 'moon', picture: '🌙' },
    { word: 'tree', picture: '🌳' },
    { word: 'cake', picture: '🎂' },
    { word: 'ball', picture: '⚽' },
    { word: 'kite', picture: '🪁' },
    { word: 'boat', picture: '⛵' },
    { word: 'book', picture: '📖' },
    { word: 'milk', picture: '🥛' },
    { word: 'corn', picture: '🌽' },
    { word: 'drum', picture: '🥁' },
    { word: 'sock', picture: '🧦' },
  ],
  [
    { word: 'apple', picture: '🍎' },
    { word: 'horse', picture: '🐴' },
    { word: 'mouse', picture: '🐭' },
    { word: 'sheep', picture: '🐑' },
    { word: 'snake', picture: '🐍' },
    { word: 'tiger', picture: '🐯' },
    { word: 'zebra', picture: '🦓' },
    { word: 'camel', picture: '🐫' },
    { word: 'whale', picture: '🐳' },
    { word: 'shark', picture: '🦈' },
    { word: 'chair', picture: '🪑' },
    { word: 'bread', picture: '🍞' },
    { word: 'grape', picture: '🍇' },
    { word: 'lemon', picture: '🍋' },
    { word: 'pizza', picture: '🍕' },
    { word: 'train', picture: '🚆' },
    { word: 'truck', picture: '🚚' },
    { word: 'house', picture: '🏠' },
    { word: 'robot', picture: '🤖' },
    { word: 'cloud', picture: '☁️' },
  ],
];

/** Picks `count` different words for a level, in random order. */
export const pickWords = (level: number, count: number): PictureWord[] => {
  const pool = WORD_LEVELS[Math.min(Math.max(level - 1, 0), WORD_LEVELS.length - 1)];
  return shuffle(pool).slice(0, count);
};

/** Spelled-out letter names so speech synthesis says "ay" for A rather than
 * the article "uh", and "see" rather than guessing at a lone C. */
const LETTER_NAMES: Record<string, string> = {
  a: 'ay', b: 'bee', c: 'see', d: 'dee', e: 'ee', f: 'eff', g: 'jee', h: 'aitch',
  i: 'eye', j: 'jay', k: 'kay', l: 'el', m: 'em', n: 'en', o: 'oh', p: 'pee',
  q: 'cue', r: 'ar', s: 'ess', t: 'tee', u: 'you', v: 'vee', w: 'double you',
  x: 'ex', y: 'why', z: 'zee',
};

export const letterName = (letter: string) => LETTER_NAMES[letter.toLowerCase()] ?? letter;

/** "see, ay, tee... cat!" — the spell-then-say pattern the child copies. */
export const spellOut = (word: string) => `${word.split('').map(letterName).join(', ')}... ${word}!`;
