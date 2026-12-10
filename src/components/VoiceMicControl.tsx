import { useEffect, useState } from 'react';
import { Mic, MicOff, RotateCcw, Volume2, CheckCircle2, Sparkles } from 'lucide-react';
import { audioService } from '../services/audioService';
import {
  evaluateSpokenResponse,
  speechService,
  type SpeechEvaluation,
  type SpeechStatus,
} from '../services/speechService';

interface VoiceMicControlProps {
  promptToSpeak?: string;
  expectedPhrases: string[];
  keywords?: string[];
  openEnded?: boolean;
  micEnabled: boolean;
  hinglishEnabled: boolean;
  visualFallbackOptions?: string[];
  onSuccess: (details: { usedVoice: boolean; transcript: string; score: number }) => void;
}

export function VoiceMicControl({
  promptToSpeak,
  expectedPhrases,
  keywords = [],
  openEnded = false,
  micEnabled,
  hinglishEnabled,
  visualFallbackOptions = [],
  onSuccess,
}: VoiceMicControlProps) {
  const [status, setStatus] = useState<SpeechStatus>('idle');
  const [interimText, setInterimText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [evaluation, setEvaluation] = useState<SpeechEvaluation | null>(null);
  const [showVisualChoices, setShowVisualChoices] = useState(false);

  const speechSupported = speechService.isSupported();
  const canUseVoice = micEnabled && speechSupported && !speechService.isOffline();

  useEffect(() => {
    setStatus('idle');
    setInterimText('');
    setErrorMessage('');
    setEvaluation(null);
    setShowVisualChoices(!canUseVoice);
    return () => {
      speechService.stopListening();
    };
  }, [expectedPhrases.join('|'), canUseVoice]);

  const handleReplayPrompt = () => {
    audioService.playTap();
    if (promptToSpeak) {
      void audioService.speak(promptToSpeak);
    }
  };

  const handleToggleMic = () => {
    if (status === 'listening') {
      speechService.stopListening();
      audioService.playMicStop();
      setStatus('idle');
      return;
    }

    if (!canUseVoice) {
      setShowVisualChoices(true);
      setErrorMessage(
        !micEnabled
          ? 'Microphone is paused in Parent Zone. Tap a speech card below to answer!'
          : speechService.isOffline()
          ? 'You are offline right now. Tap a speech card below to keep playing!'
          : 'Voice recognition is unavailable in this browser. Tap a speech card below!'
      );
      return;
    }

    audioService.stopSpeaking();
    audioService.playMicStart();
    setErrorMessage('');
    setInterimText('');
    setEvaluation(null);

    speechService.startListening({
      timeoutMs: 7000,
      onStart: () => setStatus('listening'),
      onInterim: (text) => setInterimText(text),
      onResult: (result) => {
        setStatus('idle');
        setInterimText('');
        audioService.playMicStop();

        const evalResult = evaluateSpokenResponse({
          alternatives: result.alternatives,
          expectedPhrases,
          keywords,
          openEnded,
          hinglishEnabled,
        });
        setEvaluation(evalResult);

        if (evalResult.outcome === 'great') {
          audioService.playSuccess();
          void audioService.speak(evalResult.englishFeedback);
          onSuccess({
            usedVoice: true,
            transcript: evalResult.heardText,
            score: evalResult.score,
          });
        } else {
          audioService.playTryAgain();
          void audioService.speak(evalResult.englishFeedback);
          setShowVisualChoices(true);
        }
      },
      onError: (code, message) => {
        setStatus(code === 'permission-denied' ? 'permission-denied' : 'error');
        setErrorMessage(message);
        setShowVisualChoices(true);
        audioService.playTryAgain();
      },
      onEnd: () => {
        setStatus((prev) => (prev === 'listening' ? 'idle' : prev));
      },
    });
  };

  const handleTapVisualChoice = (phrase: string) => {
    audioService.playSuccess();
    void audioService.speak(phrase);
    setEvaluation({
      outcome: 'great',
      score: 95,
      heardText: phrase,
      englishFeedback: 'Great choice! Try saying it out loud with Kiko too!',
      hinglishHint: hinglishEnabled ? 'Bahut badhiya! Saath mein bol kar practice karo.' : undefined,
    });
    onSuccess({
      usedVoice: false,
      transcript: phrase,
      score: 95,
    });
  };

  const fallbackChoices =
    visualFallbackOptions.length > 0
      ? visualFallbackOptions
      : expectedPhrases.slice(0, 3);

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center justify-center gap-4 bg-slate-50 border border-slate-200 rounded-3xl p-5 sm:p-6">
        <div className="flex items-center gap-4">
          {promptToSpeak && (
            <button
              type="button"
              onClick={handleReplayPrompt}
              className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-slate-800 font-semibold text-sm flex items-center gap-2 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-4 h-4 text-sky-600" />
              <span>Listen Again</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleMic}
            aria-label={status === 'listening' ? 'Stop listening' : 'Tap to speak'}
            className={`min-h-[68px] min-w-[68px] px-7 rounded-3xl font-display font-bold text-base sm:text-lg flex items-center justify-center gap-3 transition-transform active:scale-95 shadow-sm whitespace-nowrap shrink-0 ${
              status === 'listening'
                ? 'bg-rose-600 text-white ring-4 ring-rose-200'
                : canUseVoice
                ? 'bg-teal-600 hover:bg-teal-700 text-white'
                : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
            }`}
          >
            {status === 'listening' ? (
              <>
                <span className="flex items-center gap-1 h-5" aria-hidden="true">
                  <span className="w-1 h-5 bg-white rounded-full animate-voice-wave" style={{ animationDelay: '0ms' }} />
                  <span className="w-1 h-5 bg-white rounded-full animate-voice-wave" style={{ animationDelay: '150ms' }} />
                  <span className="w-1 h-5 bg-white rounded-full animate-voice-wave" style={{ animationDelay: '300ms' }} />
                </span>
                <span>Listening... Tap to Stop</span>
              </>
            ) : canUseVoice ? (
              <>
                <Mic className="w-6 h-6" />
                <span>Tap to Speak</span>
              </>
            ) : (
              <>
                <MicOff className="w-5 h-5" />
                <span>Use Tap Cards</span>
              </>
            )}
          </button>

          {evaluation && evaluation.outcome !== 'great' && (
            <button
              type="button"
              onClick={handleToggleMic}
              className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold text-sm flex items-center gap-2 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Try Again</span>
            </button>
          )}
        </div>

        {status === 'listening' && (
          <p className="text-sm font-medium text-rose-700 text-center">
            {interimText ? `Hearing: “${interimText}”` : 'Speak clearly in your natural voice — Kiko is listening!'}
          </p>
        )}

        {errorMessage && (
          <div className="w-full max-w-lg rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-950 text-center">
            {errorMessage}
          </div>
        )}

        {evaluation && (
          <div
            className={`w-full max-w-xl rounded-2xl border px-4 py-3.5 flex items-start gap-3 ${
              evaluation.outcome === 'great'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-sky-50 border-sky-200 text-sky-950'
            }`}
          >
            {evaluation.outcome === 'great' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <Sparkles className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1 text-left">
              {evaluation.heardText && (
                <p className="text-xs font-medium text-slate-600">
                  You said: “{evaluation.heardText}” · Confidence {evaluation.score}%
                </p>
              )}
              <p className="text-sm font-semibold">{evaluation.englishFeedback}</p>
              {evaluation.hinglishHint && (
                <p className="text-xs font-medium opacity-85">{evaluation.hinglishHint}</p>
              )}
            </div>
          </div>
        )}

        {!showVisualChoices && canUseVoice && evaluation?.outcome !== 'great' && (
          <button
            type="button"
            onClick={() => setShowVisualChoices(true)}
            className="text-xs font-semibold text-slate-500 hover:text-teal-700 underline underline-offset-4 py-1"
          >
            Prefer tapping a picture card instead?
          </button>
        )}
      </div>

      {showVisualChoices && fallbackChoices.length > 0 && evaluation?.outcome !== 'great' && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-slate-600 text-center">
            Tap a speech card to hear and choose your answer
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {fallbackChoices.map((choice) => (
              <button
                key={choice}
                type="button"
                onClick={() => handleTapVisualChoice(choice)}
                className="min-h-[52px] px-4 py-3 rounded-2xl bg-white border border-slate-200 hover:border-teal-500 hover:bg-teal-50/50 text-left font-semibold text-slate-800 text-sm flex items-center justify-between gap-3 transition-colors"
              >
                <span>“{choice}”</span>
                <Volume2 className="w-4 h-4 text-teal-600 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
