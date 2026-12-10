import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { BookOpen, Compass, Gamepad2, Home, Lock, Trophy } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeDashboard } from './components/HomeDashboard';
import { LearningMapAndHub } from './components/LearningMapAndHub';
import { ListeningPracticeScreen } from './components/ListeningPracticeScreen';
import { MiniGamePlayer, MiniGamesHub } from './components/MiniGamesHubAndPlayer';
import { ParentDashboard } from './components/ParentDashboard';
import { RewardsStudio } from './components/RewardsStudio';
import { SpeakingPracticeScreen } from './components/SpeakingPracticeScreen';
import { SplashAndOnboarding } from './components/SplashAndOnboarding';
import { VocabularyLessonPlayer } from './components/VocabularyLessonPlayer';
import { audioService } from './services/audioService';
import {
  auth,
  clearCloudChildData,
  fetchChildStateFromCloud,
  logSessionToCloud,
  signInParentWithGoogle,
  signOutParent,
  syncChildStateToCloud,
} from './services/firebase';
import {
  clearLocalState,
  computeEarnedBadges,
  createSessionRecord,
  getTodayIsoDate,
  loadLocalState,
  saveLocalState,
  updateGentleStreak,
} from './services/storageService';
import type {
  ActiveActivity,
  ChildProfile,
  MainTab,
  PracticeSession,
  WordigoAppState,
} from './types/wordigo';

function WordigoShell() {
  const [appState, setAppState] = useState<WordigoAppState>(() => loadLocalState());
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [activity, setActivity] = useState<ActiveActivity>({ kind: 'none' });
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const syncTimerRef = useRef<number | null>(null);

  // Sync audio preferences to server-side neural TTS & Web Audio service
  useEffect(() => {
    audioService.configure({
      soundEffects: appState.profile.soundEffects,
      speechRate: appState.profile.speechRate,
      voiceId: appState.profile.voicePreset,
      stylePreset: appState.profile.preferredVoiceURI,
    });
  }, [
    appState.profile.soundEffects,
    appState.profile.speechRate,
    appState.profile.voicePreset,
    appState.profile.preferredVoiceURI,
  ]);

  // Persist locally on every state update (offline-first)
  useEffect(() => {
    saveLocalState(appState);
  }, [appState]);

  // Subscribe to Firebase parent auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user && user.emailVerified) {
        try {
          setCloudSyncStatus('syncing');
          const remote = await fetchChildStateFromCloud(user);
          if (remote.profile || remote.progress) {
            setAppState((prev) => ({
              profile: { ...prev.profile, ...(remote.profile || {}), onboardingComplete: true },
              progress: {
                ...prev.progress,
                ...(remote.progress || {}),
                totalStars: Math.max(prev.progress.totalStars, remote.progress?.totalStars ?? 0),
                xp: Math.max(prev.progress.xp, remote.progress?.xp ?? 0),
                completedLessonIds: Array.from(
                  new Set([
                    ...prev.progress.completedLessonIds,
                    ...(remote.progress?.completedLessonIds || []),
                  ])
                ),
                masteredWordIds: Array.from(
                  new Set([
                    ...prev.progress.masteredWordIds,
                    ...(remote.progress?.masteredWordIds || []),
                  ])
                ),
                unlockedAccessoryIds: Array.from(
                  new Set([
                    ...prev.progress.unlockedAccessoryIds,
                    ...(remote.progress?.unlockedAccessoryIds || []),
                  ])
                ),
                unlockedBadgeIds: Array.from(
                  new Set([
                    ...prev.progress.unlockedBadgeIds,
                    ...(remote.progress?.unlockedBadgeIds || []),
                  ])
                ),
              },
              sessions: remote.sessions.length > prev.sessions.length ? remote.sessions : prev.sessions,
            }));
          }
          setCloudSyncStatus('synced');
        } catch {
          setCloudSyncStatus('error');
        }
      } else {
        setCloudSyncStatus('idle');
      }
    });
    return unsubscribe;
  }, []);

  // Debounced cloud sync when parent is signed in
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !appState.profile.onboardingComplete) {
      return;
    }
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
    }
    syncTimerRef.current = window.setTimeout(async () => {
      try {
        setCloudSyncStatus('syncing');
        await syncChildStateToCloud(firebaseUser, appState.profile, appState.progress);
        setCloudSyncStatus('synced');
      } catch {
        setCloudSyncStatus('error');
      }
    }, 1500);

    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [firebaseUser, appState.profile, appState.progress]);

  const handleUpdateProfile = (updates: Partial<ChildProfile>) => {
    setAppState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...updates },
    }));
  };

  const recordPracticeCompletion = (params: {
    type: PracticeSession['type'];
    worldId: string;
    title: string;
    starsEarned: number;
    accuracyScore: number;
    durationSeconds: number;
    usedVoice: boolean;
    lessonId?: string;
    masteredWordIds?: string[];
  }) => {
    const newSession = createSessionRecord({
      type: params.type,
      worldId: params.worldId,
      title: params.title,
      starsEarned: params.starsEarned,
      accuracyScore: params.accuracyScore,
      durationSeconds: params.durationSeconds,
      usedVoice: params.usedVoice,
    });

    setAppState((prev) => {
      const streakUpdate = updateGentleStreak(prev.progress);
      const completedLessonIds = params.lessonId
        ? Array.from(new Set([...prev.progress.completedLessonIds, params.lessonId]))
        : prev.progress.completedLessonIds;
      const masteredWordIds = params.masteredWordIds
        ? Array.from(new Set([...prev.progress.masteredWordIds, ...params.masteredWordIds]))
        : prev.progress.masteredWordIds;

      const updatedProgress = {
        ...prev.progress,
        ...streakUpdate,
        totalStars: prev.progress.totalStars + params.starsEarned,
        xp: prev.progress.xp + params.starsEarned * 15,
        completedLessonIds,
        masteredWordIds,
        totalMinutesPracticed:
          prev.progress.totalMinutesPracticed + Math.max(1, Math.round(params.durationSeconds / 60)),
        speakingSessionsCount:
          prev.progress.speakingSessionsCount + (params.type === 'speaking' ? 1 : 0),
        listeningSessionsCount:
          prev.progress.listeningSessionsCount + (params.type === 'listening' ? 1 : 0),
        gamesWonCount: prev.progress.gamesWonCount + (params.type === 'game' ? 1 : 0),
      };

      updatedProgress.unlockedBadgeIds = computeEarnedBadges(updatedProgress);

      return {
        ...prev,
        progress: updatedProgress,
        sessions: [newSession, ...prev.sessions].slice(0, 50),
      };
    });

    if (firebaseUser && firebaseUser.emailVerified) {
      void logSessionToCloud(firebaseUser, newSession).catch(() => {});
    }
  };

  const handleUnlockOrEquipAccessory = (accessoryId: string, starsCost: number) => {
    setAppState((prev) => {
      const alreadyOwned = prev.progress.unlockedAccessoryIds.includes(accessoryId);
      if (!alreadyOwned && prev.progress.totalStars < starsCost) {
        return prev;
      }
      return {
        ...prev,
        profile: {
          ...prev.profile,
          mascotAccessory: accessoryId,
        },
        progress: {
          ...prev.progress,
          unlockedAccessoryIds: alreadyOwned
            ? prev.progress.unlockedAccessoryIds
            : [...prev.progress.unlockedAccessoryIds, accessoryId],
        },
      };
    });
  };

  const handleClaimDailyBonus = () => {
    const today = getTodayIsoDate();
    setAppState((prev) => {
      if (prev.progress.dailyMissionProgress < 3 || prev.progress.lastDailyBonusClaimDate === today) {
        return prev;
      }
      const nextProgress = {
        ...prev.progress,
        xp: prev.progress.xp + 50,
        totalStars: prev.progress.totalStars + 5,
        lastDailyBonusClaimDate: today,
      };
      nextProgress.unlockedBadgeIds = computeEarnedBadges(nextProgress);
      return {
        ...prev,
        progress: nextProgress,
      };
    });
  };

  const handleToggleOfflineWorld = (worldId: string) => {
    setAppState((prev) => {
      const exists = prev.progress.offlineCachedWorldIds.includes(worldId);
      return {
        ...prev,
        progress: {
          ...prev.progress,
          offlineCachedWorldIds: exists
            ? prev.progress.offlineCachedWorldIds.filter((id) => id !== worldId)
            : [...prev.progress.offlineCachedWorldIds, worldId],
        },
      };
    });
  };

  const handleNavigateTab = (tab: MainTab) => {
    audioService.stopSpeaking();
    audioService.playTap();
    setActivity({ kind: 'none' });
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!appState.profile.onboardingComplete) {
    return (
      <SplashAndOnboarding
        initialProfile={appState.profile}
        onComplete={(updates) => {
          handleUpdateProfile(updates);
          setActiveTab('home');
        }}
      />
    );
  }

  const navItems: { id: MainTab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'learn', label: 'Learn', icon: BookOpen },
    { id: 'play', label: 'Play', icon: Gamepad2 },
    { id: 'adventure', label: 'Adventure', icon: Compass },
    { id: 'rewards', label: 'Rewards', icon: Trophy },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAF9] text-slate-900 flex flex-col">
      {/* Desktop 3-Zone Top Bar Contract / Compact Mobile Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => handleNavigateTab('home')}
            className="font-display font-extrabold text-xl tracking-tight text-teal-700 whitespace-nowrap shrink-0"
          >
            Wordigo
          </button>

          {/* Zone 2: 5 Concise Single-Line Nav Links (Desktop) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600"
          >
            {navItems.map((item) => {
              const active = activity.kind === 'none' && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigateTab(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-teal-600 text-teal-800'
                      : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action Button */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleNavigateTab('parent')}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'parent' && activity.kind === 'none'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Parent Zone</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
        {activity.kind === 'lesson' ? (
          <VocabularyLessonPlayer
            worldId={activity.worldId}
            lessonId={activity.lessonId}
            profile={appState.profile}
            onExit={() => setActivity({ kind: 'none' })}
            onComplete={(res) => {
              recordPracticeCompletion({
                type: 'lesson',
                worldId: res.worldId,
                lessonId: res.lessonId,
                title: res.title,
                masteredWordIds: res.masteredWordIds,
                starsEarned: res.starsEarned,
                accuracyScore: res.accuracyScore,
                durationSeconds: res.durationSeconds,
                usedVoice: res.usedVoice,
              });
            }}
          />
        ) : activity.kind === 'speaking' ? (
          <SpeakingPracticeScreen
            initialIndex={activity.promptIndex ?? 0}
            profile={appState.profile}
            onExit={() => setActivity({ kind: 'none' })}
            onCompletePrompt={(res) => {
              recordPracticeCompletion({
                type: 'speaking',
                worldId: res.worldId,
                title: res.title,
                starsEarned: res.starsEarned,
                accuracyScore: res.accuracyScore,
                durationSeconds: res.durationSeconds,
                usedVoice: res.usedVoice,
              });
            }}
          />
        ) : activity.kind === 'listening' ? (
          <ListeningPracticeScreen
            initialStoryId={activity.storyId}
            profile={appState.profile}
            onExit={() => setActivity({ kind: 'none' })}
            onCompleteStory={(res) => {
              recordPracticeCompletion({
                type: 'listening',
                worldId: res.worldId,
                title: res.title,
                starsEarned: res.starsEarned,
                accuracyScore: res.accuracyScore,
                durationSeconds: res.durationSeconds,
                usedVoice: res.usedVoice,
              });
            }}
          />
        ) : activity.kind === 'game' ? (
          <MiniGamePlayer
            gameId={activity.gameId}
            profile={appState.profile}
            onExit={() => setActivity({ kind: 'none' })}
            onCompleteGame={(res) => {
              recordPracticeCompletion({
                type: 'game',
                worldId: res.worldId,
                title: res.title,
                starsEarned: res.starsEarned,
                accuracyScore: res.accuracyScore,
                durationSeconds: res.durationSeconds,
                usedVoice: res.usedVoice,
              });
            }}
          />
        ) : activeTab === 'home' ? (
          <HomeDashboard
            profile={appState.profile}
            progress={appState.progress}
            onStartActivity={(next) => {
              setActivity(next);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateTab={handleNavigateTab}
            onClaimDailyBonus={handleClaimDailyBonus}
            onUpdateProfile={handleUpdateProfile}
          />
        ) : activeTab === 'learn' ? (
          <LearningMapAndHub
            mode="learn"
            profile={appState.profile}
            progress={appState.progress}
            onStartActivity={(next) => {
              setActivity(next);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : activeTab === 'adventure' ? (
          <LearningMapAndHub
            mode="adventure"
            profile={appState.profile}
            progress={appState.progress}
            onStartActivity={(next) => {
              setActivity(next);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : activeTab === 'play' ? (
          <MiniGamesHub
            gamesWonCount={appState.progress.gamesWonCount}
            onSelectGame={(gameId) => {
              setActivity({ kind: 'game', gameId });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : activeTab === 'rewards' ? (
          <RewardsStudio
            profile={appState.profile}
            progress={appState.progress}
            onUnlockOrEquipAccessory={handleUnlockOrEquipAccessory}
          />
        ) : (
          <ParentDashboard
            profile={appState.profile}
            progress={appState.progress}
            sessions={appState.sessions}
            firebaseUser={firebaseUser}
            cloudSyncStatus={cloudSyncStatus}
            onUpdateProfile={handleUpdateProfile}
            onToggleOfflineWorld={handleToggleOfflineWorld}
            onSignInGoogle={async () => {
              const user = await signInParentWithGoogle();
              if (user.emailVerified) {
                await syncChildStateToCloud(user, appState.profile, appState.progress);
                setCloudSyncStatus('synced');
              }
            }}
            onSignOutGoogle={async () => {
              await signOutParent();
              setCloudSyncStatus('idle');
            }}
            onSyncNow={async () => {
              if (!firebaseUser) return;
              setCloudSyncStatus('syncing');
              await syncChildStateToCloud(firebaseUser, appState.profile, appState.progress);
              setCloudSyncStatus('synced');
            }}
            onResetAllData={async () => {
              if (firebaseUser) {
                await clearCloudChildData(firebaseUser).catch(() => {});
              }
              const fresh = clearLocalState();
              setAppState(fresh);
              setActivity({ kind: 'none' });
              setActiveTab('home');
            }}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Thumb-Zone Navigation (5 Tabs, Compact Height) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200"
      >
        <div className="grid grid-cols-5 items-center h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activity.kind === 'none' && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigateTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-teal-700' : 'text-slate-500'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
                <span className="text-[11px] font-semibold tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WordigoShell />
    </ErrorBoundary>
  );
}
