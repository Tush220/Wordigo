import { Check, Lock, Star, Trophy } from 'lucide-react';
import { ACHIEVEMENT_BADGES, MASCOT_ACCESSORIES, WORLDS } from '../data/curriculum';
import { audioService } from '../services/audioService';
import type { ChildProfile, LearningProgress } from '../types/wordigo';
import { MascotKiko } from './MascotKiko';

interface RewardsStudioProps {
  profile: ChildProfile;
  progress: LearningProgress;
  onUnlockOrEquipAccessory: (accessoryId: string, starsCost: number) => void;
}

export function RewardsStudio({
  profile,
  progress,
  onUnlockOrEquipAccessory,
}: RewardsStudioProps) {
  const unlockedWorldsCount = WORLDS.filter(
    (w) => progress.totalStars >= w.requiredStarsToUnlock
  ).length;

  return (
    <div className="space-y-8">
      {/* Header + Kiko Dressing Room */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-center text-center gap-4">
          <MascotKiko
            accessoryId={profile.mascotAccessory}
            size="lg"
            animate
          />
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold text-slate-900">
              Kiko’s Treasure Room
            </h1>
            <p className="text-sm text-slate-600">
              Earn stars by speaking, listening, and playing — then dress up Kiko!
            </p>
          </div>
          <div className="flex items-center gap-4 pt-2 text-sm font-bold text-slate-800 tabular-nums">
            <span className="flex items-center gap-1.5 text-amber-700">
              <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
              {progress.totalStars} Stars
            </span>
            <span aria-hidden="true">·</span>
            <span>{progress.xp} XP</span>
            <span aria-hidden="true">·</span>
            <span>{unlockedWorldsCount}/8 Worlds</span>
          </div>
        </div>

        {/* Mascot Accessories Wardrobe */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Customize Kiko’s Gear
            </h2>
            <p className="text-sm text-slate-600">
              Every accessory unlocks purely through learning stars — never real money.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {MASCOT_ACCESSORIES.map((acc) => {
              const isUnlocked =
                acc.starsCost === 0 || progress.unlockedAccessoryIds.includes(acc.id);
              const isEquipped = profile.mascotAccessory === acc.id;
              const canUnlock = !isUnlocked && progress.totalStars >= acc.starsCost;

              return (
                <button
                  key={acc.id}
                  type="button"
                  disabled={!isUnlocked && !canUnlock}
                  onClick={() => {
                    if (isUnlocked) {
                      audioService.playTap();
                      onUnlockOrEquipAccessory(acc.id, 0);
                      void audioService.speak(`Kiko loves wearing the ${acc.name}!`);
                    } else if (canUnlock) {
                      audioService.playCelebrate();
                      onUnlockOrEquipAccessory(acc.id, acc.starsCost);
                      void audioService.speak(`Woohoo! You unlocked the ${acc.name}!`);
                    }
                  }}
                  className={`min-h-[88px] p-4 rounded-2xl border-2 text-left flex items-center gap-3.5 transition-all ${
                    isEquipped
                      ? 'border-teal-600 bg-teal-50/70'
                      : isUnlocked || canUnlock
                      ? 'border-slate-200 hover:border-amber-400 bg-white'
                      : 'border-slate-100 bg-slate-50 opacity-75 cursor-not-allowed'
                  }`}
                >
                  <span className="text-3xl shrink-0">{acc.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-display font-bold text-sm text-slate-900 truncate">
                      {acc.name}
                    </p>
                    <p className="text-xs text-slate-500 line-clamp-1">{acc.description}</p>
                    <p className="text-xs font-semibold mt-1">
                      {isEquipped ? (
                        <span className="text-teal-700 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Wearing now
                        </span>
                      ) : isUnlocked ? (
                        <span className="text-slate-700">Tap to wear</span>
                      ) : canUnlock ? (
                        <span className="text-amber-700">Tap to unlock ({acc.starsCost} ⭐)</span>
                      ) : (
                        <span className="text-slate-400 flex items-center gap-1 tabular-nums">
                          <Lock className="w-3 h-3" /> Need {acc.starsCost} stars
                        </span>
                      )}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Achievement Badges */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Achievement Badges</h2>
            <p className="text-sm text-slate-600">
              Celebrate steady confidence, brave speaking, and curious listening.
            </p>
          </div>
          <span className="text-sm font-semibold text-slate-700 tabular-nums flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-500" />
            {progress.unlockedBadgeIds.length} / {ACHIEVEMENT_BADGES.length}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ACHIEVEMENT_BADGES.map((badge) => {
            const earned = progress.unlockedBadgeIds.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`rounded-3xl border p-5 flex items-start gap-4 ${
                  earned
                    ? 'bg-white border-emerald-200'
                    : 'bg-slate-50 border-slate-200 opacity-75'
                }`}
              >
                <div
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 ${
                    earned ? 'bg-amber-50' : 'bg-slate-200/70 grayscale'
                  }`}
                >
                  {badge.emoji}
                </div>
                <div className="space-y-1">
                  <p className="font-display font-bold text-base text-slate-900">{badge.name}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{badge.description}</p>
                  <p className="text-xs font-semibold pt-0.5 text-teal-700">
                    {earned ? 'Unlocked' : badge.criteriaLabel}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
