// Real Web Speech API Recognition Abstraction + Child-Friendly Indian English Evaluator

export type SpeechStatus =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'unsupported'
  | 'permission-denied'
  | 'error';

export type MicPermissionState = 'prompt' | 'granted' | 'denied' | 'unsupported';

export interface SpeechResultPayload {
  transcript: string;
  alternatives: string[];
  confidence: number;
}

export interface SpeechEvaluation {
  outcome: 'great' | 'close' | 'retry';
  score: number;
  heardText: string;
  englishFeedback: string;
  hinglishHint?: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

class WordigoSpeechService {
  private activeRecognition: SpeechRecognitionInstance | null = null;
  private timeoutId: number | null = null;

  public isSupported(): boolean {
    return getSpeechRecognitionCtor() !== null;
  }

  public isOffline(): boolean {
    return typeof navigator !== 'undefined' && navigator.onLine === false;
  }

  public async requestMicrophonePermission(): Promise<MicPermissionState> {
    if (!this.isSupported()) {
      return 'unsupported';
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return 'prompt';
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      return 'granted';
    } catch {
      return 'denied';
    }
  }

  public stopListening(): void {
    if (this.timeoutId !== null) {
      window.clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    if (this.activeRecognition) {
      try {
        this.activeRecognition.stop();
      } catch {
        // Already stopped
      }
      this.activeRecognition = null;
    }
  }

  public startListening(handlers: {
    timeoutMs?: number;
    onStart?: () => void;
    onInterim?: (text: string) => void;
    onResult: (result: SpeechResultPayload) => void;
    onError: (code: 'unsupported' | 'permission-denied' | 'no-speech' | 'offline' | 'unknown', message: string) => void;
    onEnd?: () => void;
  }): void {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      handlers.onError(
        'unsupported',
        'Voice listening is not available in this browser. You can tap the picture cards instead!'
      );
      return;
    }

    if (this.isOffline()) {
      handlers.onError(
        'offline',
        'You are offline right now. Voice recognition needs internet, so let us play using the picture buttons!'
      );
      return;
    }

    this.stopListening();

    const recognition = new Ctor();
    recognition.lang = 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 5;

    let deliveredResult = false;
    let latestInterim = '';

    this.activeRecognition = recognition;

    this.timeoutId = window.setTimeout(() => {
      if (!deliveredResult) {
        this.stopListening();
        if (latestInterim.trim()) {
          deliveredResult = true;
          handlers.onResult({
            transcript: latestInterim.trim(),
            alternatives: [latestInterim.trim()],
            confidence: 0.72,
          });
        } else {
          handlers.onError(
            'no-speech',
            "I didn't hear your voice yet. Tap the mic and speak whenever you're ready!"
          );
        }
      }
    }, handlers.timeoutMs ?? 6500);

    recognition.onstart = () => {
      handlers.onStart?.();
    };

    recognition.onresult = (event) => {
      if (!event.results || event.results.length === 0) return;
      const lastResult = event.results[event.results.length - 1];
      const primary = lastResult[0];
      if (!primary) return;

      if (!lastResult.isFinal) {
        latestInterim = primary.transcript;
        handlers.onInterim?.(primary.transcript);
        return;
      }

      deliveredResult = true;
      if (this.timeoutId !== null) {
        window.clearTimeout(this.timeoutId);
        this.timeoutId = null;
      }

      const alternatives: string[] = [];
      for (let i = 0; i < lastResult.length; i++) {
        const alt = lastResult[i]?.transcript?.trim();
        if (alt && !alternatives.includes(alt)) {
          alternatives.push(alt);
        }
      }

      handlers.onResult({
        transcript: primary.transcript.trim(),
        alternatives: alternatives.length ? alternatives : [primary.transcript.trim()],
        confidence: typeof primary.confidence === 'number' && primary.confidence > 0 ? primary.confidence : 0.85,
      });
    };

    recognition.onerror = (event) => {
      if (deliveredResult) return;
      deliveredResult = true;
      if (this.timeoutId !== null) {
        window.clearTimeout(this.timeoutId);
        this.timeoutId = null;
      }
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        handlers.onError(
          'permission-denied',
          'Microphone is turned off. Ask a parent to allow the mic, or use the tap cards below!'
        );
      } else if (event.error === 'no-speech' || event.error === 'audio-capture') {
        handlers.onError(
          'no-speech',
          'I could not hear you clearly. Let us try once more, or tap an answer!'
        );
      } else if (event.error === 'network') {
        handlers.onError(
          'offline',
          'Voice recognition could not connect right now. Tap an answer below to keep playing!'
        );
      } else {
        handlers.onError(
          'unknown',
          'Oops, the mic got shy! Let us try again or use the picture choices.'
        );
      }
    };

    recognition.onend = () => {
      if (this.activeRecognition === recognition) {
        this.activeRecognition = null;
      }
      handlers.onEnd?.();
    };

    try {
      recognition.start();
    } catch {
      handlers.onError(
        'unknown',
        'Could not start listening right now. Tap the mic again or choose a picture!'
      );
    }
  }
}

export const speechService = new WordigoSpeechService();

// Phonetic & Child-Friendly Indian English Normalization Helpers

const NUMBER_WORDS: Record<string, string> = {
  '0': 'zero',
  '1': 'one',
  '2': 'two',
  '3': 'three',
  '4': 'four',
  '5': 'five',
  '6': 'six',
  '7': 'seven',
  '8': 'eight',
  '9': 'nine',
  '10': 'ten',
};

function normalizePhrase(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .replace(/\bi'm\b/g, 'i am')
    .replace(/\bit's\b/g, 'it is')
    .replace(/\bthat's\b/g, 'that is')
    .replace(/\bdon't\b/g, 'do not')
    .replace(/\bcan't\b/g, 'cannot')
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => NUMBER_WORDS[word] || word)
    .join(' ');
}

function indianPhoneticFold(word: string): string {
  return word
    .toLowerCase()
    .replace(/ph/g, 'f')
    .replace(/w/g, 'v')
    .replace(/z/g, 'j')
    .replace(/th/g, 't')
    .replace(/ck/g, 'k')
    .replace(/ee|ea/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/(.)\1+/g, '$1')
    .replace(/s$/, '');
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function wordsMatchGenerously(spokenWord: string, targetWord: string): boolean {
  if (!spokenWord || !targetWord) return false;
  if (spokenWord === targetWord) return true;
  const foldSpoken = indianPhoneticFold(spokenWord);
  const foldTarget = indianPhoneticFold(targetWord);
  if (foldSpoken === foldTarget) return true;
  const maxLen = Math.max(foldSpoken.length, foldTarget.length);
  if (maxLen <= 3) return levenshtein(foldSpoken, foldTarget) <= 1;
  return levenshtein(foldSpoken, foldTarget) / maxLen <= 0.34;
}

const STOP_WORDS = new Set(['a', 'an', 'the', 'is', 'are', 'my', 'this', 'that', 'to', 'in', 'on', 'it', 'i', 'very']);

export function evaluateSpokenResponse(params: {
  alternatives: string[];
  expectedPhrases: string[];
  keywords?: string[];
  openEnded?: boolean;
  hinglishEnabled?: boolean;
}): SpeechEvaluation {
  const { alternatives, expectedPhrases, keywords = [], openEnded = false, hinglishEnabled = true } = params;
  const heardText = alternatives[0] || '';

  if (!heardText.trim()) {
    return {
      outcome: 'retry',
      score: 0,
      heardText: '',
      englishFeedback: "Let's listen once more and say it together!",
      hinglishHint: hinglishEnabled ? 'Ek baar aur pyaar se try karte hain!' : undefined,
    };
  }

  let bestScore = 0;

  for (const alt of alternatives) {
    const normSpoken = normalizePhrase(alt);
    const spokenWords = normSpoken.split(' ').filter(Boolean);

    if (openEnded) {
      const keywordMatches = keywords.filter((kw) =>
        spokenWords.some((sw) => wordsMatchGenerously(sw, normalizePhrase(kw)))
      ).length;
      if (keywordMatches >= 1 && spokenWords.length >= 2) {
        bestScore = Math.max(bestScore, 0.94);
      } else if (spokenWords.length >= 3) {
        bestScore = Math.max(bestScore, 0.85);
      } else if (keywordMatches >= 1 || spokenWords.length >= 1) {
        bestScore = Math.max(bestScore, 0.65);
      }
    }

    for (const expected of expectedPhrases) {
      const normExpected = normalizePhrase(expected);
      if (!normExpected) continue;

      if (normSpoken === normExpected || normSpoken.includes(normExpected)) {
        bestScore = 1;
        break;
      }

      const expectedWords = normExpected.split(' ').filter(Boolean);
      const meaningfulExpected = expectedWords.filter((w) => !STOP_WORDS.has(w));
      const checkList = meaningfulExpected.length > 0 ? meaningfulExpected : expectedWords;

      let matchedCount = 0;
      for (const ew of checkList) {
        if (spokenWords.some((sw) => wordsMatchGenerously(sw, ew))) {
          matchedCount += 1;
        }
      }

      const wordRatio = checkList.length > 0 ? matchedCount / checkList.length : 0;
      const phraseDist = levenshtein(normSpoken, normExpected);
      const phraseSim = 1 - phraseDist / Math.max(normSpoken.length, normExpected.length, 1);

      bestScore = Math.max(bestScore, wordRatio, phraseSim);
    }
  }

  if (bestScore >= 0.7) {
    const praises = [
      'Wonderful speaking! You said that so clearly!',
      'Superstar voice! That sounded awesome!',
      'Brilliant sentence! Kiko is so proud of you!',
      'Great job speaking out loud!',
    ];
    const hinglishPraises = [
      'Shabash! Bahut badhiya bola!',
      'Wah superstar! Ekdum clear!',
      'Zabardast! Keep shining!',
    ];
    return {
      outcome: 'great',
      score: Math.round(bestScore * 100),
      heardText,
      englishFeedback: praises[Math.floor(Math.random() * praises.length)],
      hinglishHint: hinglishEnabled ? hinglishPraises[Math.floor(Math.random() * hinglishPraises.length)] : undefined,
    };
  }

  if (bestScore >= 0.4) {
    return {
      outcome: 'close',
      score: Math.round(bestScore * 100),
      heardText,
      englishFeedback: openEnded
        ? 'Great start! Can you tell me in a slightly longer sentence?'
        : 'You said something very close! Listen once more and try again.',
      hinglishHint: hinglishEnabled
        ? openEnded
          ? 'Bahut accha start! Thoda aur detail mein bolo.'
          : 'Great attempt! Ek baar aur try karte hain.'
        : undefined,
    };
  }

  return {
    outcome: 'retry',
    score: Math.round(bestScore * 100),
    heardText,
    englishFeedback: "Nice try! Let's listen together and say it slowly.",
    hinglishHint: hinglishEnabled ? 'Koi baat nahi! Saath mein bolte hain.' : undefined,
  };
}
