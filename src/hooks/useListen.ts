import { useCallback, useEffect, useRef, useState } from 'react';

// Minimal typing for the Web Speech recognition API, which TypeScript's DOM
// lib doesn't ship (Chrome and Safari expose it as webkitSpeechRecognition).
interface RecognitionResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
}
type RecognitionCtor = new () => Recognition;

const getRecognitionCtor = (): RecognitionCtor | null => {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

/** Listens once through the microphone and reports every alternative the
 * browser heard, so the caller can be lenient about a child's pronunciation. */
export const useListen = () => {
  const [supported] = useState(() => getRecognitionCtor() !== null);
  const [listening, setListening] = useState(false);
  const recRef = useRef<Recognition | null>(null);

  useEffect(() => () => recRef.current?.abort(), []);

  const listen = useCallback((onHeard: (heard: string[]) => void) => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    recRef.current?.abort();
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 5;
    let delivered = false;
    rec.onresult = (event) => {
      const heard: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        const alts = event.results[i];
        for (let j = 0; j < alts.length; j++) heard.push(alts[j].transcript.toLowerCase());
      }
      delivered = true;
      onHeard(heard);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => {
      setListening(false);
      if (!delivered) onHeard([]);
    };
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  }, []);

  return { listen, listening, supported };
};
