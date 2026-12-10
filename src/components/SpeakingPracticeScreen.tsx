import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Star, Volume2 } from 'lucide-react';
import { SPEAKING_CHALLENGES } from '../data/curriculum';
import { audioService } from '../services/audioService';
import type { ChildProfile } from '../types/wordigo';
import { MascotKiko } from './MascotKiko';
import { VoiceMicControl } from './VoiceMicControl';

interface SpeakingPracticeScreenProps {
  initialIndex?: number;
  profile: ChildProfile;
  onExit: () => void;
  onCompletePrompt: (result: {
    worldId: string;
    title: string;
    starsEarned: number;
    accuracyScore: number;
    durationSeconds: number;
    usedVoice: boolean;
  }) => void;
}

export function SpeakingPracticeScreen({
  initialIndex = 0,
  profile,
  onExit,
  onCompletePrompt,
}: SpeakingPracticeScreenProps) {
  const [index, setIndex] = useState(initialIndex % SPEAKING_CHALLENGES.length);
  const [completedIndices, setCompletedIndices] = useState<number[]>([]);
  const [showModel, setShowModel] = useState(false);
  const startTimeRef = useRef<number>(Date.now());

  const current = SPEAKING_CHALLENGES[index];
  const isCurrentDone = completedIndices.includes(index);

  useEffect(() => {
    setShowModel(false);
    startTimeRef.current = Date.now();
    void audioService.speak(current.kikoPrompt);
  }, [current]);

  const handleSuccess = (details: { usedVoice: boolean; score: number }) => {
    if (!completedIndices.includes(index)) {
      setCompletedIndices((prev) => [...prev, index]);
      const durationSeconds = Math.max(10, Math.round((Date.now() - startTimeRef.current) / 1000));
      onCompletePrompt({
        worldId: current.worldId,
        title: `Speaking: ${current.sceneTitle}`,
        starsEarned: 4,
        accuracyScore: details.score,
        durationSeconds,
        usedVoice: details.usedVoice,
      });
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            audioService.stopSpeaking();
            onExit();
          }}
          className="min-h-[44px] px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="text-sm font-semibold text-slate-600 tabular-nums">
          Conversation {index + 1} of {SPEAKING_CHALLENGES.length}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row items-center gap-5 bg-amber-50/60 border border-amber-200/70 rounded-2xl p-5">
          <div className="text-5xl sm:text-6xl shrink-0">{current.sceneEmoji}</div>
          <div className="text-center sm:text-left space-y-1">
            <p className="text-xs font-semibold text-amber-800">Speaking Adventure</p>
            <h1 className="font-display text-2xl font-extrabold text-slate-900">
              {current.sceneTitle}
            </h1>
          </div>
        </div>

        <MascotKiko
          accessoryId={profile.mascotAccessory}
          size="sm"
          speechText={current.kikoPrompt}
          hinglishText={current.hinglishHint}
          showHinglish={profile.hinglishSupport}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              audioService.playTap();
              setShowModel(true);
              void audioService.speak(`Here is one idea you can say: ${current.modelAnswer}`);
            }}
            className="min-h-[44px] px-4 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 font-semibold text-sm flex items-center gap-2"
          >
            <Volume2 className="w-4 h-4" />
            <span>Hear Example Sentence</span>
          </button>

          {isCurrentDone && (
            <span className="text-sm font-semibold text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>+4 Stars Earned</span>
            </span>
          )}
        </div>

        {showModel && (
          <div className="rounded-2xl bg-sky-50/70 border border-sky-200 px-4 py-3 text-sm text-sky-950">
            <span className="font-semibold">Example: </span>“{current.modelAnswer}”
          </div>
        )}

        <VoiceMicControl
          promptToSpeak={current.kikoPrompt}
          expectedPhrases={[current.modelAnswer, ...current.visualChoices]}
          keywords={current.keywords}
          openEnded
          micEnabled={profile.micEnabled}
          hinglishEnabled={profile.hinglishSupport}
          visualFallbackOptions={current.visualChoices}
          onSuccess={handleSuccess}
        />

        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              audioService.playTap();
              setIndex((prev) => (prev - 1 + SPEAKING_CHALLENGES.length) % SPEAKING_CHALLENGES.length);
            }}
            className="min-h-[48px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm"
          >
            Previous Topic
          </button>

          <button
            type="button"
            onClick={() => {
              audioService.playTap();
              setIndex((prev) => (prev + 1) % SPEAKING_CHALLENGES.length);
            }}
            className="min-h-[50px] px-6 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-display font-bold text-sm flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <span>Next Question</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {completedIndices.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between text-sm">
          <span className="font-semibold text-slate-700">
            Topics spoken this session: {completedIndices.length}
          </span>
          <span className="font-display font-bold text-amber-600 flex items-center gap-1 tabular-nums">
            <Star className="w-4 h-4 fill-amber-400" /> +{completedIndices.length * 4} Stars
          </span>
        </div>
      )}
    </div>
  );
}
