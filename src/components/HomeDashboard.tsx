import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Gamepad2,
  Gift,
  Headphones,
  Loader2,
  Mic,
  Star,
  Trophy,
  Volume2,
} from 'lucide-react';
import { AVATAR_OPTIONS, WORLDS } from '../data/curriculum';
import {
  getStudioVoice,
  getVoiceStylePreset,
  STUDIO_INDIAN_VOICES,
  VOICE_STYLE_PRESETS,
} from '../data/voices';
import { audioService } from '../services/audioService';
import { getTodayIsoDate } from '../services/storageService';
import type { ActiveActivity, ChildProfile, LearningProgress, MainTab } from '../types/wordigo';
import { MascotKiko } from './MascotKiko';

interface HomeDashboardProps {
  profile: ChildProfile;
  progress: LearningProgress;
  onStartActivity: (activity: ActiveActivity) => void;
  onNavigateTab: (tab: MainTab) => void;
  onClaimDailyBonus: () => void;
  onUpdateProfile: (updates: Partial<ChildProfile>) => void;
}

export function HomeDashboard({
  profile,
  progress,
  onStartActivity,
  onNavigateTab,
  onClaimDailyBonus,
  onUpdateProfile,
}: HomeDashboardProps) {
  const [justClaimed, setJustClaimed] = useState(false);
  const [bonusNudge, setBonusNudge] = useState('');
  const [previewingVoiceId, setPreviewingVoiceId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState('');

  const avatar = AVATAR_OPTIONS.find((a) => a.id === profile.childAvatar) || AVATAR_OPTIONS[0];
  const activeVoice = getStudioVoice(profile.voicePreset);
  const activeStyle = getVoiceStylePreset(profile.preferredVoiceURI);

  const allLessons = WORLDS.flatMap((world) =>
    world.lessons.map((lesson) => ({ world, lesson }))
  );
  const nextItem =
    allLessons.find(
      ({ world, lesson }) =>
        progress.totalStars >= world.requiredStarsToUnlock &&
        !progress.completedLessonIds.includes(lesson.id)
    ) || allLessons[0];

  const today = getTodayIsoDate();
  const missionDone = Math.min(3, progress.dailyMissionProgress);
  const missionPercent = Math.round((missionDone / 3) * 100);
  const bonusClaimedToday = progress.lastDailyBonusClaimDate === today;
  const canClaimBonus = missionDone >= 3 && !bonusClaimedToday;

  const kikoGreeting = bonusClaimedToday
    ? `Superstar ${profile.explorerTitle}! You claimed today's bonus chest!`
    : canClaimBonus
    ? `Woohoo ${profile.explorerTitle}! Your daily bonus chest is ready to claim!`
    : `Hey ${profile.explorerTitle}! Ready for today's English adventure?`;

  const kikoHinglish = bonusClaimedToday
    ? 'Shabash! Aaj ke 50 bonus XP aur 5 stars mil gaye!'
    : canClaimBonus
    ? 'Aaj ka mission poora hua! Bonus button par tap karo!'
    : 'Chalo saath mein naye English words bolte aur seekhte hain!';

  const handleBonusButtonClick = () => {
    if (bonusClaimedToday) {
      audioService.playTap();
      void audioService.speak(
        'You already claimed today’s bonus! Come back tomorrow for a fresh quest!'
      );
      return;
    }

    if (!canClaimBonus) {
      const remaining = 3 - missionDone;
      audioService.playTap();
      const msg = `Complete ${remaining} more ${
        remaining === 1 ? 'activity' : 'activities'
      } today to unlock +50 XP and +5 stars!`;
      setBonusNudge(msg);
      void audioService.speak(
        `Almost there! Finish ${remaining} more fun activity to open your daily bonus!`
      );
      return;
    }

    setBonusNudge('');
    setJustClaimed(true);
    audioService.playCelebrate();
    onClaimDailyBonus();
    void audioService.speak(
      'Woohoo! You claimed today’s daily quest bonus! Fifty bonus XP and five shining stars!'
    );
  };

  const handleSelectStudioVoice = async (voiceId: string) => {
    const chosen = getStudioVoice(voiceId);
    audioService.playTap();
    setVoiceError('');
    setPreviewingVoiceId(voiceId);
    onUpdateProfile({ voicePreset: chosen.id });
    await audioService.speak(chosen.sampleLine, {
      voiceId: chosen.id,
      stylePreset: activeStyle.id,
      userInitiated: true,
      onError: (err) => setVoiceError(err),
    });
    setPreviewingVoiceId(null);
  };

  const handleSelectStylePreset = async (styleId: string) => {
    const style = getVoiceStylePreset(styleId);
    audioService.playTap();
    setVoiceError('');
    setPreviewingVoiceId(`style:${styleId}`);
    onUpdateProfile({ preferredVoiceURI: style.id, speechRate: style.defaultRate });
    await audioService.speak(activeVoice.sampleLine, {
      voiceId: activeVoice.id,
      stylePreset: style.id,
      rate: style.defaultRate,
      userInitiated: true,
      onError: (err) => setVoiceError(err),
    });
    setPreviewingVoiceId(null);
  };

  return (
    <div className="space-y-8">
      {/* Hero 2-Column Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-slate-600">
              <span className="text-2xl" aria-hidden="true">
                {avatar.emoji}
              </span>
              <span>{profile.explorerTitle}</span>
              <span aria-hidden="true">·</span>
              <span>Age {profile.childAge}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{progress.streakDays} day streak</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-semibold text-teal-700">{progress.xp} XP</span>
            </div>

            <MascotKiko
              accessoryId={profile.mascotAccessory}
              size="md"
              speechText={kikoGreeting}
              hinglishText={kikoHinglish}
              showHinglish={profile.hinglishSupport}
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-500">Up Next in {nextItem.world.title}</p>
              <p className="font-display text-xl font-bold text-slate-900">{nextItem.lesson.title}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                audioService.playTap();
                onStartActivity({
                  kind: 'lesson',
                  worldId: nextItem.world.id,
                  lessonId: nextItem.lesson.id,
                });
              }}
              className="min-h-[54px] px-7 py-3 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-display font-bold text-base flex items-center gap-2.5 shadow-sm transition-transform active:scale-95 whitespace-nowrap shrink-0"
            >
              <span>Continue Learning</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Daily Learning Mission Card + Clickable Bonus Claim */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-slate-900">Today’s Mission</h2>
              <span className="font-display text-lg font-extrabold text-teal-700 tabular-nums">
                {missionDone} / 3
              </span>
            </div>
            <p className="text-sm text-slate-600">
              Complete any 3 fun voice lessons, stories, or mini-games today to unlock your daily bonus!
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all duration-500"
                style={{ width: `${missionPercent}%` }}
              />
            </div>

            <div className="divide-y divide-slate-100 text-sm">
              <button
                type="button"
                onClick={() => {
                  audioService.playTap();
                  onStartActivity({
                    kind: 'lesson',
                    worldId: nextItem.world.id,
                    lessonId: nextItem.lesson.id,
                  });
                }}
                className="w-full py-2.5 flex items-center justify-between text-left hover:text-teal-700 transition-colors"
              >
                <span className="font-semibold text-slate-800">1. Explore a Vocabulary Lesson</span>
                <span className="text-xs font-semibold text-teal-700">Play →</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  audioService.playTap();
                  onStartActivity({ kind: 'speaking' });
                }}
                className="w-full py-2.5 flex items-center justify-between text-left hover:text-teal-700 transition-colors"
              >
                <span className="font-semibold text-slate-800">2. Speak a Sentence with Kiko</span>
                <span className="text-xs font-semibold text-teal-700">Speak →</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  audioService.playTap();
                  onStartActivity({ kind: 'listening' });
                }}
                className="w-full py-2.5 flex items-center justify-between text-left hover:text-teal-700 transition-colors"
              >
                <span className="font-semibold text-slate-800">3. Listen to a 1-Minute Story</span>
                <span className="text-xs font-semibold text-teal-700">Listen →</span>
              </button>
            </div>

            {/* Clickable Daily Quest Bonus Claim Button */}
            <div className="pt-2 space-y-2">
              <button
                type="button"
                onClick={handleBonusButtonClick}
                className={`w-full min-h-[54px] px-5 py-3 rounded-2xl font-display font-bold text-sm sm:text-base flex items-center justify-between gap-3 transition-all active:scale-[0.98] ${
                  bonusClaimedToday
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                    : canClaimBonus
                    ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-sm'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {bonusClaimedToday ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  ) : (
                    <Gift className="w-5 h-5 shrink-0" />
                  )}
                  <span className="truncate">
                    {bonusClaimedToday
                      ? 'Daily Bonus Claimed!'
                      : canClaimBonus
                      ? 'Claim Daily Quest Bonus'
                      : 'Daily Quest Bonus'}
                  </span>
                </span>
                <span className="text-xs sm:text-sm font-bold tabular-nums whitespace-nowrap shrink-0">
                  {bonusClaimedToday ? '+50 XP · +5 ⭐' : '+50 XP & +5 ⭐'}
                </span>
              </button>

              {justClaimed && bonusClaimedToday && (
                <p className="text-xs font-semibold text-emerald-700 text-center">
                  Woohoo! +50 bonus XP and +5 shining stars added to your chest!
                </p>
              )}

              {bonusNudge && !canClaimBonus && !bonusClaimedToday && (
                <p className="text-xs font-medium text-amber-800 text-center">{bonusNudge}</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Full-Width Progress Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Star className="w-6 h-6 fill-amber-400" />
          </div>
          <div>
            <p className="text-2xl font-display font-extrabold text-slate-900 tabular-nums">
              {progress.totalStars}
            </p>
            <p className="text-xs font-medium text-slate-500">Stars Earned</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-display font-extrabold text-slate-900 tabular-nums">
              {progress.masteredWordIds.length}
            </p>
            <p className="text-xs font-medium text-slate-500">Words Spoken</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-display font-extrabold text-slate-900 tabular-nums">
              {progress.xp}
            </p>
            <p className="text-xs font-medium text-slate-500">Total XP</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-display font-extrabold text-slate-900 tabular-nums">
              {progress.unlockedBadgeIds.length}
            </p>
            <p className="text-xs font-medium text-slate-500">Badges Unlocked</p>
          </div>
        </div>
      </section>

      {/* Studio Natural Indian English Voice Selector (Zero Browser Voice Model) */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Choose Your Indian English Voice
            </h2>
            <p className="text-sm text-slate-600">
              Tap any studio voice to hear natural Indian English pronunciation and switch instantly.
            </p>
          </div>
          <span className="text-xs font-semibold text-teal-800">
            {activeVoice.name} · {activeStyle.name}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {STUDIO_INDIAN_VOICES.map((voice) => {
            const active = activeVoice.id === voice.id;
            const loading = previewingVoiceId === voice.id;
            return (
              <button
                key={voice.id}
                type="button"
                onClick={() => void handleSelectStudioVoice(voice.id)}
                className={`min-h-[82px] p-3.5 rounded-2xl border-2 text-left flex flex-col justify-between gap-2 transition-all ${
                  active
                    ? 'border-teal-600 bg-teal-50/70'
                    : 'border-slate-200 hover:border-teal-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-2xl">{voice.emoji}</span>
                  {loading ? (
                    <Loader2 className="w-4 h-4 text-teal-700 animate-spin" />
                  ) : (
                    <Volume2 className={`w-4 h-4 ${active ? 'text-teal-700' : 'text-slate-400'}`} />
                  )}
                </div>
                <div>
                  <p className="font-display font-bold text-sm text-slate-900 truncate">
                    {voice.name}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{voice.role}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 mr-1">Speaking Preset:</span>
          {VOICE_STYLE_PRESETS.map((preset) => {
            const selected = activeStyle.id === preset.id;
            const loading = previewingVoiceId === `style:${preset.id}`;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => void handleSelectStylePreset(preset.id)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  selected
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {loading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <span>{preset.emoji}</span>
                )}
                <span>{preset.name}</span>
              </button>
            );
          })}
        </div>

        {voiceError && (
          <p className="text-xs font-medium text-amber-800">
            Audio notice: {voiceError}
          </p>
        )}
      </section>

      {/* Voice-Friendly Activity Launchers */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Choose Your Next Adventure</h2>
            <p className="text-sm text-slate-600">Tap any big card to speak, listen, or play games.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => {
              audioService.playTap();
              onStartActivity({ kind: 'speaking' });
            }}
            className="group bg-white border border-slate-200 hover:border-rose-400 rounded-3xl p-6 text-left flex flex-col justify-between gap-5 transition-all"
          >
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Mic className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-xl font-bold text-slate-900 group-hover:text-rose-700">
                Speaking Studio
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Answer Kiko’s fun questions in full English sentences.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              audioService.playTap();
              onStartActivity({ kind: 'listening' });
            }}
            className="group bg-white border border-slate-200 hover:border-sky-400 rounded-3xl p-6 text-left flex flex-col justify-between gap-5 transition-all"
          >
            <div className="w-14 h-14 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Headphones className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-xl font-bold text-slate-900 group-hover:text-sky-700">
                Story Ears
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Listen to lively Indian storybook tales and spot clues.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              audioService.playTap();
              onNavigateTab('play');
            }}
            className="group bg-white border border-slate-200 hover:border-amber-400 rounded-3xl p-6 text-left flex flex-col justify-between gap-5 transition-all"
          >
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Gamepad2 className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-xl font-bold text-slate-900 group-hover:text-amber-700">
                10 Mini-Games
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Match pictures, build sentence trains, and unlock chests!
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              audioService.playTap();
              onNavigateTab('adventure');
            }}
            className="group bg-white border border-slate-200 hover:border-teal-400 rounded-3xl p-6 text-left flex flex-col justify-between gap-5 transition-all"
          >
            <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Compass className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-xl font-bold text-slate-900 group-hover:text-teal-700">
                8 Worlds Map
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Travel from Home Veranda to Conversation Adventures.
              </p>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
