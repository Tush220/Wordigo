import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, Star, Volume2 } from 'lucide-react';
import { VOCAB_BY_ID, WORLDS } from '../data/curriculum';
import { audioService } from '../services/audioService';
import type { ChildProfile, VocabItem } from '../types/wordigo';
import { MascotKiko } from './MascotKiko';
import { VoiceMicControl } from './VoiceMicControl';

interface VocabularyLessonPlayerProps {
  worldId: string;
  lessonId: string;
  profile: ChildProfile;
  onExit: () => void;
  onComplete: (result: {
    worldId: string;
    lessonId: string;
    title: string;
    masteredWordIds: string[];
    starsEarned: number;
    accuracyScore: number;
    durationSeconds: number;
    usedVoice: boolean;
  }) => void;
}

type LessonStep =
  | { kind: 'vocab'; index: number }
  | { kind: 'quiz'; index: number }
  | { kind: 'sentence' }
  | { kind: 'done' };

function shuffleDeterministic<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (seed + i * 7) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function VocabularyLessonPlayer({
  worldId,
  lessonId,
  profile,
  onExit,
  onComplete,
}: VocabularyLessonPlayerProps) {
  const world = WORLDS.find((w) => w.id === worldId) || WORLDS[0];
  const lesson = world.lessons.find((l) => l.id === lessonId) || world.lessons[0];
  const vocabList: VocabItem[] = useMemo(
    () => lesson.vocabIds.map((id) => VOCAB_BY_ID[id]).filter(Boolean),
    [lesson]
  );

  const [step, setStep] = useState<LessonStep>({ kind: 'vocab', index: 0 });
  const [spokenCurrentWord, setSpokenCurrentWord] = useState(false);
  const [usedVoiceAny, setUsedVoiceAny] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState<'none' | 'correct' | 'retry'>('none');
  const [selectedTileIndices, setSelectedTileIndices] = useState<number[]>([]);
  const [sentenceComplete, setSentenceComplete] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const startTimeRef = useRef<number>(Date.now());

  const totalSteps = vocabList.length + 2 + 1; // 4 vocab + 2 picture quizzes + 1 sentence builder
  const currentStepNumber =
    step.kind === 'vocab'
      ? step.index + 1
      : step.kind === 'quiz'
      ? vocabList.length + step.index + 1
      : step.kind === 'sentence'
      ? totalSteps
      : totalSteps;

  const shuffledTiles = useMemo(
    () =>
      shuffleDeterministic(
        lesson.sentenceChallenge.tiles.map((word, idx) => ({ word, id: idx })),
        lesson.order * 13 + 3
      ),
    [lesson]
  );

  const currentVocab = step.kind === 'vocab' ? vocabList[step.index] : null;
  const quizTarget = step.kind === 'quiz' ? vocabList[step.index % vocabList.length] : null;

  useEffect(() => {
    if (step.kind === 'vocab' && currentVocab) {
      setSpokenCurrentWord(false);
      void audioService.speak(`${currentVocab.word}. ${currentVocab.sentence}`);
    } else if (step.kind === 'quiz' && quizTarget) {
      setQuizFeedback('none');
      void audioService.speak(quizTarget.questionPrompt);
    } else if (step.kind === 'sentence') {
      setSelectedTileIndices([]);
      setSentenceComplete(false);
      void audioService.speak(lesson.sentenceChallenge.prompt);
    }
  }, [step, currentVocab, quizTarget, lesson]);

  const handleAdvance = () => {
    audioService.playTap();
    if (step.kind === 'vocab') {
      if (step.index + 1 < vocabList.length) {
        setStep({ kind: 'vocab', index: step.index + 1 });
      } else {
        setStep({ kind: 'quiz', index: 0 });
      }
    } else if (step.kind === 'quiz') {
      if (step.index + 1 < Math.min(2, vocabList.length)) {
        setStep({ kind: 'quiz', index: step.index + 1 });
      } else {
        setStep({ kind: 'sentence' });
      }
    } else if (step.kind === 'sentence') {
      const durationSeconds = Math.max(20, Math.round((Date.now() - startTimeRef.current) / 1000));
      const accuracyScore = Math.max(70, 100 - mistakes * 6);
      audioService.playCelebrate();
      void audioService.speak(
        `Fantastic job! You completed ${lesson.title} and earned ${lesson.starsReward} stars!`
      );
      setStep({ kind: 'done' });
      onComplete({
        worldId: world.id,
        lessonId: lesson.id,
        title: lesson.title,
        masteredWordIds: lesson.vocabIds,
        starsEarned: lesson.starsReward,
        accuracyScore,
        durationSeconds,
        usedVoice: usedVoiceAny,
      });
    }
  };

  const handleSelectQuizOption = (item: VocabItem) => {
    if (!quizTarget) return;
    if (item.id === quizTarget.id) {
      setQuizFeedback('correct');
      audioService.playSuccess();
      void audioService.speak(`Yes! ${item.word}! ${item.sentence}`);
    } else {
      setQuizFeedback('retry');
      setMistakes((m) => m + 1);
      audioService.playTryAgain();
      void audioService.speak(`That one is ${item.word}. Let us listen to the clue again!`);
    }
  };

  const handleTapTile = (tileIndex: number) => {
    audioService.playTap();
    if (selectedTileIndices.includes(tileIndex)) {
      setSelectedTileIndices((prev) => prev.filter((i) => i !== tileIndex));
      return;
    }
    const nextSelection = [...selectedTileIndices, tileIndex];
    setSelectedTileIndices(nextSelection);

    const built = nextSelection.map((i) => shuffledTiles[i].word).join(' ');
    void audioService.speak(shuffledTiles[tileIndex].word, { rate: 1.0 });

    if (nextSelection.length === shuffledTiles.length) {
      if (built.toLowerCase() === lesson.sentenceChallenge.targetSentence.toLowerCase()) {
        setSentenceComplete(true);
        audioService.playCelebrate();
        void audioService.speak(`Wonderful sentence! ${built}!`);
      } else {
        setMistakes((m) => m + 1);
        audioService.playTryAgain();
        void audioService.speak('Almost there! Tap Reset Tiles and try the word order again.');
      }
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Lesson Top Bar */}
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

        <div className="flex-1 max-w-md">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
            <span className="truncate">{lesson.title}</span>
            <span className="tabular-nums">
              {currentStepNumber} / {totalSteps}
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-600 rounded-full transition-all duration-300"
              style={{ width: `${(currentStepNumber / totalSteps) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* STEP 1: VOCABULARY + VOICE PRACTICE */}
      {step.kind === 'vocab' && currentVocab && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <button
              type="button"
              onClick={() => {
                audioService.playTap();
                void audioService.speak(currentVocab.word, { rate: 0.8 });
              }}
              className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl flex flex-col items-center justify-center gap-2 shrink-0 border border-slate-200/70 transition-transform active:scale-95"
              style={{ backgroundColor: currentVocab.surfaceBg }}
              aria-label={`Hear pronunciation of ${currentVocab.word}`}
            >
              <span className="text-7xl">{currentVocab.emoji}</span>
              <span className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                <Volume2 className="w-3.5 h-3.5" /> Tap to hear
              </span>
            </button>

            <div className="flex-1 space-y-3 text-center sm:text-left">
              <p className="text-xs font-semibold text-slate-500">
                {world.title} · {currentVocab.category} · {currentVocab.phoneticGuide}
              </p>
              <h1 className="font-display text-4xl font-extrabold text-slate-900">
                {currentVocab.word}
              </h1>
              <p className="text-base sm:text-lg font-medium text-slate-800 leading-relaxed">
                “{currentVocab.sentence}”
              </p>
              {profile.hinglishSupport && (
                <p className="text-sm font-medium text-teal-800">{currentVocab.hinglishSupport}</p>
              )}

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => void audioService.speak(`${currentVocab.word}. ${currentVocab.sentence}`)}
                  className="min-h-[44px] px-4 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 font-semibold text-sm flex items-center gap-2"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Hear Sentence</span>
                </button>
                <button
                  type="button"
                  onClick={() => void audioService.speak(currentVocab.word, { rate: 0.72 })}
                  className="min-h-[44px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm"
                >
                  Slow Pronunciation
                </button>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5 space-y-3">
            <p className="font-display text-lg font-bold text-slate-900 text-center">
              {currentVocab.speakPrompt}
            </p>
            <VoiceMicControl
              promptToSpeak={currentVocab.sentence}
              expectedPhrases={[currentVocab.word, currentVocab.sentence, ...currentVocab.acceptedAnswers]}
              micEnabled={profile.micEnabled}
              hinglishEnabled={profile.hinglishSupport}
              visualFallbackOptions={[currentVocab.word, currentVocab.sentence]}
              onSuccess={({ usedVoice }) => {
                if (usedVoice) setUsedVoiceAny(true);
                setSpokenCurrentWord(true);
              }}
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={handleAdvance}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 py-2"
            >
              {spokenCurrentWord ? '' : 'Skip to next word'}
            </button>
            <button
              type="button"
              onClick={handleAdvance}
              className={`min-h-[52px] px-7 rounded-2xl font-display font-bold text-base flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                spokenCurrentWord
                  ? 'bg-teal-600 hover:bg-teal-700 text-white shadow-sm'
                  : 'bg-slate-900 hover:bg-slate-800 text-white'
              }`}
            >
              <span>{step.index + 1 < vocabList.length ? 'Next Word' : 'Picture Check'}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: PICTURE COMPREHENSION QUIZ */}
      {step.kind === 'quiz' && quizTarget && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6">
          <MascotKiko
            accessoryId={profile.mascotAccessory}
            size="sm"
            speechText={quizTarget.questionPrompt}
            hinglishText={profile.hinglishSupport ? 'Sahi picture card par tap karo!' : undefined}
            showHinglish={profile.hinglishSupport}
          />

          <div className="grid grid-cols-2 gap-4">
            {vocabList.map((item) => {
              const isSelectedCorrect = quizFeedback === 'correct' && item.id === quizTarget.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectQuizOption(item)}
                  className={`min-h-[144px] rounded-3xl border-2 p-5 flex flex-col items-center justify-center gap-2.5 transition-all ${
                    isSelectedCorrect
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-slate-200 bg-white hover:border-teal-400 hover:bg-teal-50/30'
                  }`}
                >
                  <span className="text-5xl">{item.emoji}</span>
                  <span className="font-display font-bold text-lg text-slate-900">{item.word}</span>
                </button>
              );
            })}
          </div>

          {quizFeedback === 'correct' && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-emerald-900 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Awesome! {quizTarget.sentence}</span>
              </div>
              <button
                type="button"
                onClick={handleAdvance}
                className="min-h-[48px] px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {quizFeedback === 'retry' && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm font-medium text-amber-950 text-center">
              Good try! Listen to Kiko’s clue one more time and tap another picture.
            </div>
          )}
        </div>
      )}

      {/* STEP 3: VISUAL SENTENCE BUILDER (ZERO TYPING) */}
      {step.kind === 'sentence' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6">
          <MascotKiko
            accessoryId={profile.mascotAccessory}
            size="sm"
            speechText={lesson.sentenceChallenge.prompt}
            hinglishText={lesson.sentenceChallenge.hinglishHint}
            showHinglish={profile.hinglishSupport}
          />

          {/* Built Sentence Tray */}
          <div className="min-h-[84px] rounded-2xl bg-slate-50 border-2 border-dashed border-slate-300 p-4 flex flex-wrap items-center gap-2.5">
            {selectedTileIndices.length === 0 ? (
              <span className="text-sm font-medium text-slate-400">
                Tap the word tiles below in order to build your sentence...
              </span>
            ) : (
              selectedTileIndices.map((tileIdx, pos) => (
                <button
                  key={`${tileIdx}-${pos}`}
                  type="button"
                  onClick={() => handleTapTile(tileIdx)}
                  className="min-h-[46px] px-4 py-2 rounded-xl bg-teal-600 text-white font-display font-bold text-base shadow-xs hover:bg-teal-700 transition-colors"
                >
                  {shuffledTiles[tileIdx].word}
                </button>
              ))
            )}
          </div>

          {/* Available Word Tiles */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {shuffledTiles.map((tile, idx) => {
              const used = selectedTileIndices.includes(idx);
              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={used}
                  onClick={() => handleTapTile(idx)}
                  className={`min-h-[52px] px-5 py-2.5 rounded-2xl border-2 font-display font-bold text-base transition-all ${
                    used
                      ? 'border-slate-100 bg-slate-100 text-slate-300 cursor-default'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-amber-400 hover:bg-amber-50 active:scale-95'
                  }`}
                >
                  {tile.word}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                audioService.playTap();
                setSelectedTileIndices([]);
                setSentenceComplete(false);
              }}
              className="min-h-[48px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Tiles</span>
            </button>

            <button
              type="button"
              disabled={!sentenceComplete}
              onClick={handleAdvance}
              className={`min-h-[52px] px-7 rounded-2xl font-display font-bold text-base flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                sentenceComplete
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <span>Finish Lesson</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: CELEBRATION */}
      {step.kind === 'done' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-10 text-center space-y-6">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-amber-50 border border-amber-200 mx-auto">
            <Star className="w-10 h-10 text-amber-500 fill-amber-400" />
          </div>
          <div className="space-y-2">
            <h2 className="font-display text-3xl font-extrabold text-slate-900">
              Superstar Adventure Complete!
            </h2>
            <p className="text-slate-600 text-base max-w-md mx-auto">
              You practiced {vocabList.length} new words, built a full sentence, and earned{' '}
              <strong className="text-amber-700">{lesson.starsReward} stars</strong>!
            </p>
            {profile.hinglishSupport && (
              <p className="text-sm font-semibold text-teal-700">
                Shabash {profile.explorerTitle}! Kiko is super proud of you!
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {vocabList.map((v) => (
              <div
                key={v.id}
                className="px-4 py-2 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 flex items-center gap-2"
              >
                <span>{v.emoji}</span>
                <span>{v.word}</span>
              </div>
            ))}
          </div>

          <div className="pt-3">
            <button
              type="button"
              onClick={onExit}
              className="min-h-[54px] px-8 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-display font-bold text-base shadow-sm"
            >
              Back to Adventure Map
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
