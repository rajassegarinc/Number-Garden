import { useCallback, useEffect, useRef, useState } from 'react';
import { getActivity, getBandLabel } from '../data/activities';
import { letterName, pickWords, spellOut, type PictureWord } from '../data/wordBuilder';
import { shuffle } from '../data/questionGenerators';
import { GameHeader } from '../components/GameHeader';
import { useSpeech } from '../hooks/useSpeech';
import { useListen } from '../hooks/useListen';
import type { ActivityId, LevelResult } from '../types';
import './GameScreen.css';
import './WordBuilder.css';

interface WordBuilderProps {
  activityId: ActivityId;
  level: number;
  soundOn: boolean;
  childName?: string | null;
  onExit: () => void;
  onLevelComplete: (result: LevelResult) => void;
}

interface Tile {
  id: number;
  letter: string;
  used: boolean;
}

/** Words the recogniser commonly hears instead of the one the child said. */
const SOUNDS_LIKE: Record<string, string[]> = {
  bee: ['b', 'be'],
  sun: ['son'],
  ant: ['aunt'],
  owl: ['al', 'howl'],
  key: ['ki', 'kee'],
  deer: ['dear'],
  bear: ['bare'],
  whale: ['wail', 'well'],
  hen: ['hand', 'ten'],
  cow: ['how'],
  pig: ['big'],
  bat: ['that', 'pat'],
  box: ['books', 'fox'],
  map: ['mop'],
  cat: ['kat', 'cut'],
  egg: ['ag', 'eg'],
  bread: ['bred'],
  grape: ['great'],
};

const heardWord = (heard: string[], word: string) => {
  const accepted = [word, ...(SOUNDS_LIKE[word] ?? [])];
  return heard.some((phrase) => phrase.split(/[^a-z]+/).some((w) => accepted.includes(w)));
};

const makeTiles = (word: string): Tile[] =>
  shuffle(word.split('')).map((letter, id) => ({ id, letter, used: false }));

const LETTER_STEP_MS = 650;

export const WordBuilder = ({ activityId, level, soundOn, childName, onExit, onLevelComplete }: WordBuilderProps) => {
  const activity = getActivity(activityId);
  const total = activity?.questionsPerLevel ?? 6;
  const { speak, supported: speechSupported } = useSpeech(soundOn);
  const { listen, listening, supported: micSupported } = useListen();

  const [words] = useState<PictureWord[]>(() => pickWords(level, total));
  const [index, setIndex] = useState(0);
  const current = words[index];
  const [tiles, setTiles] = useState<Tile[]>(() => makeTiles(current.word));
  const [filled, setFilled] = useState(0);
  const [wrongTileId, setWrongTileId] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [cleanWords, setCleanWords] = useState(0);
  const [phase, setPhase] = useState<'build' | 'say'>('build');
  const [glowIndex, setGlowIndex] = useState<number | null>(null);
  const [sayResult, setSayResult] = useState<'idle' | 'yes' | 'retry'>('idle');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  /** Speaks "see, ay, tee... cat!" while lighting each letter in turn. */
  const spellAloud = useCallback(() => {
    clearTimers();
    speak(spellOut(current.word));
    current.word.split('').forEach((_, i) => {
      timers.current.push(setTimeout(() => setGlowIndex(i), i * LETTER_STEP_MS));
    });
    timers.current.push(setTimeout(() => setGlowIndex(-1), current.word.length * LETTER_STEP_MS));
    timers.current.push(setTimeout(() => setGlowIndex(null), current.word.length * LETTER_STEP_MS + 1200));
  }, [current.word, speak]);

  const introPrompt = useCallback(() => {
    speak(`This is a ${current.word}. ${spellOut(current.word)} Can you build ${current.word}?`);
  }, [current.word, speak]);

  useEffect(() => {
    introPrompt();
    // Only when a new word appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const handleTile = (tile: Tile) => {
    if (phase !== 'build' || tile.used) return;
    const needed = current.word[filled];
    if (tile.letter !== needed) {
      setMistakes((m) => m + 1);
      setWrongTileId(tile.id);
      timers.current.push(setTimeout(() => setWrongTileId(null), 500));
      speak(`Oops! Find ${letterName(needed)}.`);
      return;
    }
    setTiles((ts) => ts.map((t) => (t.id === tile.id ? { ...t, used: true } : t)));
    const nextFilled = filled + 1;
    setFilled(nextFilled);
    if (nextFilled < current.word.length) {
      speak(letterName(tile.letter));
      return;
    }
    // Word complete: count it, spell it out, then ask the child to say it.
    if (mistakes === 0) setCleanWords((c) => c + 1);
    setPhase('say');
    clearTimers();
    speak(`${spellOut(current.word)} Now you say it: ${current.word}!`);
    current.word.split('').forEach((_, i) => {
      timers.current.push(setTimeout(() => setGlowIndex(i), i * LETTER_STEP_MS));
    });
    timers.current.push(setTimeout(() => setGlowIndex(-1), current.word.length * LETTER_STEP_MS));
  };

  const handleMic = () => {
    if (listening) return;
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // ignore
    }
    setSayResult('idle');
    listen((heard) => {
      if (heardWord(heard, current.word)) {
        setSayResult('yes');
        speak(`Yes! ${current.word}! Well done!`);
      } else {
        setSayResult('retry');
        speak(`Let's try again. Say: ${current.word}.`);
      }
    });
  };

  const handleNext = () => {
    clearTimers();
    const nextIndex = index + 1;
    if (nextIndex >= words.length) {
      const accuracy = cleanWords / total;
      const starsEarned = accuracy === 1 ? 3 : accuracy >= 0.7 ? 2 : 1;
      const leveledUp = accuracy >= 0.5 && level < (activity?.levelCount ?? 1);
      onLevelComplete({ activityId, level, correct: cleanWords, total, starsEarned, leveledUp });
      return;
    }
    setIndex(nextIndex);
    setTiles(makeTiles(words[nextIndex].word));
    setFilled(0);
    setMistakes(0);
    setPhase('build');
    setGlowIndex(null);
    setSayResult('idle');
  };

  if (!activity) return null;
  const letters = current.word.split('');

  return (
    <div className="game-screen">
      <GameHeader
        title={activity.title}
        current={index + 1}
        total={total}
        onBack={onExit}
        onHearPrompt={phase === 'build' ? introPrompt : spellAloud}
        speechSupported={speechSupported}
        childName={childName}
      />

      <div className="game-screen-body">
        <div className="word-card">
          <span className="path-game-level">
            {activity.emoji} Level {level}: {getBandLabel(activityId, level)}
          </span>

          <button
            type="button"
            className={`word-picture ${phase === 'say' ? 'word-picture--done' : ''}`}
            onClick={spellAloud}
            aria-label={`Picture of a ${current.word}. Tap to hear it spelled.`}
          >
            {current.picture}
          </button>

          <div className={`word-slots word-slots--${letters.length}`} aria-label={`Spell ${current.word}`}>
            {letters.map((letter, i) => (
              <span
                key={i}
                className={[
                  'word-slot',
                  i < filled ? 'word-slot--filled' : '',
                  i === filled && phase === 'build' ? 'word-slot--next' : '',
                  glowIndex === i ? 'word-slot--glow' : '',
                ].join(' ')}
              >
                {i < filled ? letter.toUpperCase() : <span className="word-slot-ghost">{letter.toUpperCase()}</span>}
              </span>
            ))}
          </div>

          {phase === 'say' && (
            <p className={`word-big ${glowIndex === -1 ? 'word-big--glow' : ''}`}>{current.word}</p>
          )}
        </div>

        {phase === 'build' ? (
          <div className="word-tiles">
            {tiles.map((tile) => (
              <button
                key={tile.id}
                type="button"
                className={`word-tile ${tile.used ? 'word-tile--used' : ''} ${wrongTileId === tile.id ? 'word-tile--wrong' : ''}`}
                onClick={() => handleTile(tile)}
                disabled={tile.used}
                aria-label={`Letter ${tile.letter.toUpperCase()}`}
              >
                {tile.letter.toUpperCase()}
              </button>
            ))}
          </div>
        ) : (
          <div className="word-say">
            <p className="word-say-prompt">
              {sayResult === 'yes'
                ? `🎉 You said “${current.word}”!`
                : sayResult === 'retry'
                  ? `🌱 Try again — say “${current.word}”`
                  : `🗣 Now you say it: “${current.word}”`}
            </p>
            <div className="word-say-buttons">
              <button type="button" className="word-btn word-btn--hear" onClick={spellAloud}>
                🔊 Hear it
              </button>
              {micSupported && (
                <button
                  type="button"
                  className={`word-btn word-btn--mic ${listening ? 'word-btn--listening' : ''}`}
                  onClick={handleMic}
                  disabled={listening}
                >
                  {listening ? '👂 Listening…' : '🎤 Say it'}
                </button>
              )}
            </div>
            <button
              type="button"
              className={`word-btn word-btn--next ${sayResult === 'yes' || !micSupported ? 'word-btn--ready' : ''}`}
              onClick={handleNext}
            >
              {micSupported ? (index + 1 >= total ? 'Finish ⭐' : 'Next word ➜') : 'I said it! ✅'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
