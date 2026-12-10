import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Headphones, Play, Star, Volume2 } from 'lucide-react';
import { LISTENING_STORIES } from '../data/curriculum';
import { audioService } from '../services/audioService';
import type { ChildProfile } from '../types/wordigo';
import { MascotKiko } from './MascotKiko';
import { VoiceMicControl } from './VoiceMicControl';

interface ListeningPracticeScreenProps {
  initialStoryId?: string;
  profile: ChildProfile;
  onExit: () => void;
  onCompleteStory: (result: {
    worldId: string;
    title: string;
    starsEarned: number;
    accuracyScore: number;
    durationSeconds: number;
    usedVoice: boolean;
  }) => void;
}

export function ListeningPracticeScreen({
  initialStoryId,
  profile,
  onExit,
  onCompleteStory,
}: ListeningPracticeScreenProps) {
  const initialIdx = Math.max(
    0,
    LISTENING_STORIES.findIndex((s) => s.id === initialStoryId)
  );
  const [storyIndex, setStoryIndex] = useState(initialIdx);
  const [phase, setPhase] = useState<'listen' | 'questions' | 'done'>('listen');
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number>(-1);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [questionSolved, setQuestionSolved] = useState(false);
  const [retryMsg, setRetryMsg] = useState('');
  const [usedVoiceAny, setUsedVoiceAny] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const startTimeRef = useRef<number>(Date.now());

  const story = LISTENING_STORIES[storyIndex];
  const currentQuestion = story.questions[questionIdx];

  useEffect(() => {
    setPhase('listen');
    setActiveSentenceIdx(-1);
    setQuestionIdx(0);
    setQuestionSolved(false);
    setRetryMsg('');
    setMistakes(0);
    startTimeRef.current = Date.now();
    return () => audioService.stopSpeaking();
  }, [storyIndex]);

  const handlePlayFullStory = async () => {
    audioService.playTap();
    for (let i = 0; i < story.sentences.length; i++) {
      setActiveSentenceIdx(i);
      await audioService.speak(story.sentences[i].english);
    }
    setActiveSentenceIdx(-1);
  };

  const handleStartQuestions = () => {
    audioService.stopSpeaking();
    audioService.playTap();
    setPhase('questions');
    setQuestionIdx(0);
    setQuestionSolved(false);
    void audioService.speak(story.questions[0].spokenQuestion);
  };

  const handleAnswerChoice = (label: string, viaVoice = false) => {
    if (!currentQuestion) return;
    if (label.toLowerCase() === currentQuestion.correctAnswer.toLowerCase()) {
      setQuestionSolved(true);
      setRetryMsg('');
      if (viaVoice) setUsedVoiceAny(true);
      audioService.playSuccess();
      void audioService.speak(`Spot on! ${currentQuestion.correctAnswer}!`);
    } else {
      setMistakes((m) => m + 1);
      setRetryMsg('Good try! Listen to the question again and pick another picture.');
      audioService.playTryAgain();
      void audioService.speak(`Hmm, not ${label}. Let us try again!`);
    }
  };

  const handleNextQuestion = () => {
    audioService.playTap();
    if (questionIdx + 1 < story.questions.length) {
      const nextIdx = questionIdx + 1;
      setQuestionIdx(nextIdx);
      setQuestionSolved(false);
      setRetryMsg('');
      void audioService.speak(story.questions[nextIdx].spokenQuestion);
    } else {
      const durationSeconds = Math.max(20, Math.round((Date.now() - startTimeRef.current) / 1000));
      const accuracyScore = Math.max(75, 100 - mistakes * 10);
      setPhase('done');
      audioService.playCelebrate();
      void audioService.speak(`Wonderful listening! You finished ${story.title} and won 5 stars!`);
      onCompleteStory({
        worldId: story.worldId,
        title: `Story: ${story.title}`,
        starsEarned: 5,
        accuracyScore,
        durationSeconds,
        usedVoice: usedVoiceAny,
      });
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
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

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {LISTENING_STORIES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStoryIndex(idx)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                idx === storyIndex
                  ? 'bg-sky-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Story {idx + 1}
            </button>
          ))}
        </div>
      </div>

      {phase === 'listen' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-sky-50 border border-sky-100 rounded-2xl p-5">
            <div className="flex items-center gap-4">
              <span className="text-5xl">{story.sceneEmoji}</span>
              <div>
                <p className="text-xs font-semibold text-sky-800">{story.durationLabel}</p>
                <h1 className="font-display text-2xl font-extrabold text-slate-900">{story.title}</h1>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handlePlayFullStory()}
              className="min-h-[52px] px-6 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-display font-bold text-sm flex items-center gap-2 shadow-sm whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Play Full Story</span>
            </button>
          </div>

          <div className="space-y-3">
            {story.sentences.map((sent, idx) => {
              const isActive = activeSentenceIdx === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setActiveSentenceIdx(idx);
                    void audioService.speak(sent.english, {
                      onEnd: () => setActiveSentenceIdx(-1),
                    });
                  }}
                  className={`w-full text-left rounded-2xl border p-4 sm:p-5 flex items-start justify-between gap-4 transition-colors ${
                    isActive
                      ? 'bg-teal-50 border-teal-400'
                      : 'bg-white border-slate-200 hover:border-sky-300'
                  }`}
                >
                  <div className="space-y-1">
                    <p className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed">
                      {idx + 1}. {sent.english}
                    </p>
                    {profile.hinglishSupport && sent.hinglishGloss && (
                      <p className="text-xs sm:text-sm text-teal-800/85 font-medium">
                        {sent.hinglishGloss}
                      </p>
                    )}
                  </div>
                  <Volume2
                    className={`w-5 h-5 shrink-0 mt-1 ${
                      isActive ? 'text-teal-700' : 'text-slate-400'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleStartQuestions}
              className="min-h-[54px] px-7 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-display font-bold text-base flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Headphones className="w-5 h-5" />
              <span>Answer Story Questions</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {phase === 'questions' && currentQuestion && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{story.title}</span>
            <span className="tabular-nums">
              Question {questionIdx + 1} of {story.questions.length}
            </span>
          </div>

          <MascotKiko
            accessoryId={profile.mascotAccessory}
            size="sm"
            speechText={currentQuestion.spokenQuestion}
            hinglishText={currentQuestion.hinglishHint}
            showHinglish={profile.hinglishSupport}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {currentQuestion.options.map((opt) => {
              const isWinner =
                questionSolved &&
                opt.label.toLowerCase() === currentQuestion.correctAnswer.toLowerCase();
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => handleAnswerChoice(opt.label, false)}
                  className={`min-h-[128px] rounded-3xl border-2 p-5 flex flex-col items-center justify-center gap-2 transition-all ${
                    isWinner
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-slate-200 bg-white hover:border-sky-400 hover:bg-sky-50/40'
                  }`}
                >
                  <span className="text-5xl">{opt.emoji}</span>
                  <span className="font-display font-bold text-base text-slate-900">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>

          {!questionSolved && (
            <div className="pt-2">
              <p className="text-xs font-semibold text-slate-500 text-center mb-3">
                Or speak your answer aloud to Kiko!
              </p>
              <VoiceMicControl
                promptToSpeak={currentQuestion.spokenQuestion}
                expectedPhrases={[currentQuestion.correctAnswer]}
                micEnabled={profile.micEnabled}
                hinglishEnabled={profile.hinglishSupport}
                visualFallbackOptions={currentQuestion.options.map((o) => o.label)}
                onSuccess={({ usedVoice }) => handleAnswerChoice(currentQuestion.correctAnswer, usedVoice)}
              />
            </div>
          )}

          {retryMsg && !questionSolved && (
            <p className="text-sm font-medium text-amber-800 text-center">{retryMsg}</p>
          )}

          {questionSolved && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                Great listening! You remembered the story!
              </span>
              <button
                type="button"
                onClick={handleNextQuestion}
                className="min-h-[48px] px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <span>{questionIdx + 1 < story.questions.length ? 'Next Question' : 'Collect Stars'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {phase === 'done' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-5">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-amber-50 border border-amber-200 mx-auto">
            <Star className="w-10 h-10 text-amber-500 fill-amber-400" />
          </div>
          <h2 className="font-display text-3xl font-extrabold text-slate-900">
            Super Listener! +5 Stars
          </h2>
          <p className="text-slate-600 max-w-md mx-auto">
            You listened carefully to <strong>{story.title}</strong> and answered every question!
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStoryIndex((prev) => (prev + 1) % LISTENING_STORIES.length)}
              className="min-h-[52px] px-6 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-display font-bold text-sm"
            >
              Listen to Next Story
            </button>
            <button
              type="button"
              onClick={onExit}
              className="min-h-[52px] px-6 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
