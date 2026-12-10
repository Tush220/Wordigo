import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Headphones,
  Lock,
  Mic,
  Play,
  Star,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { LISTENING_STORIES, SPEAKING_CHALLENGES, VOCABULARY, WORLDS } from '../data/curriculum';
import { audioService } from '../services/audioService';
import type { ActiveActivity, ChildProfile, LearningProgress } from '../types/wordigo';

interface LearningMapProps {
  mode: 'adventure' | 'learn';
  profile: ChildProfile;
  progress: LearningProgress;
  onStartActivity: (activity: ActiveActivity) => void;
}

export function LearningMapAndHub({
  mode,
  profile,
  progress,
  onStartActivity,
}: LearningMapProps) {
  const [selectedWorldFilter, setSelectedWorldFilter] = useState<string>('all');
  const [learnSection, setLearnSection] = useState<'worlds' | 'speaking' | 'listening' | 'wordbank'>('worlds');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const filteredVocab =
    selectedWorldFilter === 'all'
      ? VOCABULARY
      : VOCABULARY.filter((v) => v.worldId === selectedWorldFilter);

  if (mode === 'learn') {
    return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-slate-900">Learn English with Kiko</h1>
            <p className="text-slate-600 text-sm sm:text-base mt-1">
              Practice speaking, listen to stories, or tap any word card to hear clear Indian English.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-2xl self-start sm:self-auto overflow-x-auto max-w-full">
            {(
              [
                { id: 'worlds', label: 'Lessons' },
                { id: 'speaking', label: 'Speaking' },
                { id: 'listening', label: 'Listening' },
                { id: 'wordbank', label: 'Word Bank' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  audioService.playTap();
                  setLearnSection(tab.id);
                }}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  learnSection === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {learnSection === 'worlds' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {WORLDS.map((world) => {
              const unlocked = progress.totalStars >= world.requiredStarsToUnlock;
              const completedInWorld = world.lessons.filter((l) =>
                progress.completedLessonIds.includes(l.id)
              ).length;

              return (
                <div
                  key={world.id}
                  className={`bg-white border rounded-3xl overflow-hidden flex flex-col justify-between ${
                    unlocked ? 'border-slate-200' : 'border-slate-200 opacity-85'
                  }`}
                >
                  <div>
                    <div className="relative h-44 bg-slate-100 overflow-hidden">
                      {world.imageUrl && !brokenImages[world.id] ? (
                        <img
                          src={world.imageUrl}
                          alt={world.title}
                          referrerPolicy="no-referrer"
                          onError={() => setBrokenImages((prev) => ({ ...prev, [world.id]: true }))}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center text-6xl"
                          style={{ backgroundColor: world.lightSurface }}
                        >
                          <span role="img" aria-label={world.title}>
                            {world.iconEmoji}
                          </span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                      <div className="absolute bottom-3.5 left-5 right-5 flex items-end justify-between gap-2 text-white">
                        <div>
                          <p className="text-xs font-medium text-white/85">
                            World {world.number} · {world.subtitle}
                          </p>
                          <h2 className="font-display text-xl font-bold leading-tight">{world.title}</h2>
                        </div>
                        <span className="text-xs font-semibold tabular-nums">
                          {completedInWorld}/{world.lessons.length} done
                        </span>
                      </div>
                    </div>

                    <div className="p-5 space-y-3">
                      <p className="text-sm text-slate-600">{world.description}</p>
                      <div className="space-y-2">
                        {world.lessons.map((lesson) => {
                          const isDone = progress.completedLessonIds.includes(lesson.id);
                          return (
                            <button
                              key={lesson.id}
                              type="button"
                              disabled={!unlocked}
                              onClick={() => {
                                audioService.playTap();
                                onStartActivity({
                                  kind: 'lesson',
                                  worldId: world.id,
                                  lessonId: lesson.id,
                                });
                              }}
                              className={`w-full min-h-[56px] px-4 py-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition-colors ${
                                unlocked
                                  ? 'border-slate-200 hover:border-teal-500 hover:bg-teal-50/40 bg-white'
                                  : 'border-slate-100 bg-slate-50 cursor-not-allowed'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-sm text-slate-900 truncate">
                                  {lesson.order}. {lesson.title}
                                </p>
                                <p className="text-xs text-slate-500 truncate">{lesson.subtitle}</p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {isDone ? (
                                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                                ) : unlocked ? (
                                  <Play className="w-4 h-4 text-teal-600 fill-teal-600" />
                                ) : (
                                  <Lock className="w-4 h-4 text-slate-400" />
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {!unlocked && (
                    <div className="px-5 py-3 bg-amber-50 border-t border-amber-100 text-xs font-semibold text-amber-900 flex items-center justify-between">
                      <span>Earn {world.requiredStarsToUnlock} stars to unlock this world</span>
                      <span className="tabular-nums">
                        {progress.totalStars}/{world.requiredStarsToUnlock} ⭐
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {learnSection === 'speaking' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {SPEAKING_CHALLENGES.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  audioService.playTap();
                  onStartActivity({ kind: 'speaking', worldId: item.worldId, promptIndex: idx });
                }}
                className="bg-white border border-slate-200 hover:border-rose-400 rounded-3xl p-6 text-left flex flex-col justify-between gap-5 transition-all"
              >
                <div className="space-y-3">
                  <div className="text-4xl">{item.sceneEmoji}</div>
                  <h3 className="font-display text-lg font-bold text-slate-900">{item.sceneTitle}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">“{item.kikoPrompt}”</p>
                </div>
                <div className="flex items-center justify-between text-xs font-semibold text-rose-700 pt-2 border-t border-slate-100">
                  <span className="flex items-center gap-1.5">
                    <Mic className="w-4 h-4" />
                    Speak Answer
                  </span>
                  <span>+4 Stars</span>
                </div>
              </button>
            ))}
          </div>
        )}

        {learnSection === 'listening' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {LISTENING_STORIES.map((story) => (
              <button
                key={story.id}
                type="button"
                onClick={() => {
                  audioService.playTap();
                  onStartActivity({ kind: 'listening', storyId: story.id });
                }}
                className="bg-white border border-slate-200 hover:border-sky-400 rounded-3xl p-6 text-left flex flex-col justify-between gap-5 transition-all"
              >
                <div className="space-y-3">
                  <div className="text-5xl">{story.sceneEmoji}</div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      {story.durationLabel} · {story.questions.length} questions
                    </p>
                    <h3 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                      {story.title}
                    </h3>
                  </div>
                  <p className="text-sm text-slate-600 line-clamp-2">{story.sentences[0].english}</p>
                </div>
                <div className="flex items-center justify-between text-xs font-semibold text-sky-700 pt-2 border-t border-slate-100">
                  <span className="flex items-center gap-1.5">
                    <Headphones className="w-4 h-4" />
                    Listen to Story
                  </span>
                  <span>+5 Stars</span>
                </div>
              </button>
            ))}
          </div>
        )}

        {learnSection === 'wordbank' && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedWorldFilter('all')}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  selectedWorldFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                All Words ({VOCABULARY.length})
              </button>
              {WORLDS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedWorldFilter(w.id)}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    selectedWorldFilter === w.id
                      ? 'bg-teal-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {w.title}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredVocab.map((item) => {
                const mastered = progress.masteredWordIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      audioService.playTap();
                      void audioService.speak(`${item.word}. ${item.sentence}`);
                    }}
                    className="bg-white border border-slate-200 hover:border-teal-400 rounded-2xl p-4 text-left flex items-start gap-4 transition-colors"
                  >
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0"
                      style={{ backgroundColor: item.surfaceBg }}
                    >
                      {item.emoji}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display font-bold text-base text-slate-900 truncate">
                          {item.word}
                        </p>
                        <Volume2 className="w-4 h-4 text-teal-600 shrink-0" />
                      </div>
                      <p className="text-xs text-slate-500">
                        {item.phoneticGuide} {mastered ? '· Mastered' : ''}
                      </p>
                      <p className="text-xs text-slate-700 leading-relaxed">{item.sentence}</p>
                      {profile.hinglishSupport && (
                        <p className="text-xs text-teal-800/85">{item.hinglishSupport}</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ADVENTURE MAP VIEW (Visual 8-World Storybook Journey)
  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">Wordigo Adventure Map</h1>
          <p className="text-slate-600 text-sm sm:text-base mt-1">
            Journey across 8 progressive worlds — from Everyday Words to Real-Life Conversations.
          </p>
        </div>
        <div className="text-sm font-semibold text-slate-700 tabular-nums flex items-center gap-2">
          <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
          <span>{progress.totalStars} Stars Collected</span>
          <span aria-hidden="true">·</span>
          <span>{progress.completedLessonIds.length} Lessons Done</span>
        </div>
      </div>

      <div className="relative space-y-6">
        {WORLDS.map((world, index) => {
          const unlocked = progress.totalStars >= world.requiredStarsToUnlock;
          const isCachedOffline = progress.offlineCachedWorldIds.includes(world.id);
          const completedCount = world.lessons.filter((l) =>
            progress.completedLessonIds.includes(l.id)
          ).length;
          const allDone = completedCount === world.lessons.length;

          return (
            <div
              key={world.id}
              className={`bg-white border rounded-3xl overflow-hidden transition-all ${
                unlocked ? 'border-slate-200' : 'border-slate-200/80 bg-slate-50/70'
              }`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-5 relative min-h-[190px] bg-slate-100">
                  {world.imageUrl && !brokenImages[world.id] ? (
                    <img
                      src={world.imageUrl}
                      alt={world.title}
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenImages((prev) => ({ ...prev, [world.id]: true }))}
                      className={`w-full h-full object-cover ${!unlocked ? 'grayscale-[45%] opacity-85' : ''}`}
                    />
                  ) : (
                    <div
                      className="w-full h-full min-h-[190px] flex flex-col items-center justify-center gap-2"
                      style={{ backgroundColor: world.lightSurface }}
                    >
                      <span className="text-6xl" role="img" aria-label={world.title}>
                        {world.iconEmoji}
                      </span>
                      <span className="font-display font-bold text-sm" style={{ color: world.themeColor }}>
                        World {world.number}
                      </span>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
                      <span>
                        World {index + 1} · {world.subtitle}
                        {isCachedOffline ? ' · Saved Offline' : ''}
                      </span>
                      <span className="tabular-nums font-semibold text-slate-700">
                        {allDone
                          ? 'Completed'
                          : unlocked
                          ? `${completedCount}/${world.lessons.length} lessons`
                          : `Unlocks at ${world.requiredStarsToUnlock} stars`}
                      </span>
                    </div>

                    <h2 className="font-display text-2xl font-bold text-slate-900">{world.title}</h2>
                    <p className="text-sm text-slate-600 leading-relaxed">{world.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {world.lessons.map((lesson) => {
                      const done = progress.completedLessonIds.includes(lesson.id);
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => {
                            audioService.playTap();
                            onStartActivity({
                              kind: 'lesson',
                              worldId: world.id,
                              lessonId: lesson.id,
                            });
                          }}
                          className={`min-h-[48px] px-5 py-2.5 rounded-2xl font-semibold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                            !unlocked
                              ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                              : done
                              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                              : 'bg-teal-600 hover:bg-teal-700 text-white'
                          }`}
                        >
                          {!unlocked ? (
                            <Lock className="w-4 h-4" />
                          ) : done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <BookOpen className="w-4 h-4" />
                          )}
                          <span>{lesson.title}</span>
                        </button>
                      );
                    })}

                    {!unlocked && (
                      <span className="text-xs font-medium text-amber-800 flex items-center gap-1.5">
                        <WifiOff className="w-3.5 h-3.5 hidden" />
                        Need {Math.max(0, world.requiredStarsToUnlock - progress.totalStars)} more stars
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
