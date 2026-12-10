import { useMemo, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  Loader2,
  Lock,
  LogOut,
  Mic,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Volume2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { VOCABULARY, WORLDS } from '../data/curriculum';
import {
  getStudioVoice,
  getVoiceStylePreset,
  STUDIO_INDIAN_VOICES,
  VOICE_STYLE_PRESETS,
} from '../data/voices';
import { audioService } from '../services/audioService';
import type { ChildProfile, LearningProgress, PracticeSession } from '../types/wordigo';

interface ParentDashboardProps {
  profile: ChildProfile;
  progress: LearningProgress;
  sessions: PracticeSession[];
  firebaseUser: User | null;
  cloudSyncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  onUpdateProfile: (updates: Partial<ChildProfile>) => void;
  onToggleOfflineWorld: (worldId: string) => void;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  onResetAllData: () => Promise<void>;
}

const MATH_GATES = [
  { question: '7 × 6', answer: 42, options: [36, 42, 48, 49] },
  { question: '8 × 9', answer: 72, options: [64, 72, 81, 63] },
  { question: '6 × 9', answer: 54, options: [48, 52, 54, 56] },
  { question: '7 × 8', answer: 56, options: [54, 56, 58, 64] },
];

export function ParentDashboard({
  profile,
  progress,
  sessions,
  firebaseUser,
  cloudSyncStatus,
  onUpdateProfile,
  onToggleOfflineWorld,
  onSignInGoogle,
  onSignOutGoogle,
  onSyncNow,
  onResetAllData,
}: ParentDashboardProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [gateIndex, setGateIndex] = useState(0);
  const [gateError, setGateError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [previewingKey, setPreviewingKey] = useState<string | null>(null);
  const [ttsError, setTtsError] = useState('');

  const gate = MATH_GATES[gateIndex];
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  const activeVoice = getStudioVoice(profile.voicePreset);
  const activeStyle = getVoiceStylePreset(profile.preferredVoiceURI);

  const avgAccuracy = useMemo(() => {
    if (!sessions.length) return 0;
    const total = sessions.reduce((acc, s) => acc + s.accuracyScore, 0);
    return Math.round(total / sessions.length);
  }, [sessions]);

  const strengthsSummary = useMemo(() => {
    const speakingCount = progress.speakingSessionsCount;
    const listeningCount = progress.listeningSessionsCount;
    const wordsCount = progress.masteredWordIds.length;
    const strengths: string[] = [];
    const focusAreas: string[] = [];

    if (wordsCount >= 4) strengths.push(`Growing everyday vocabulary (${wordsCount} words spoken)`);
    else focusAreas.push('Try World 1 Everyday Words to build core home & school vocabulary');

    if (speakingCount >= 1) strengths.push(`Confident voice participation (${speakingCount} speaking rounds)`);
    else focusAreas.push('Encourage 1 Speaking Studio question daily to build sentence fluency');

    if (listeningCount >= 1) strengths.push(`Strong story comprehension (${listeningCount} stories completed)`);
    else focusAreas.push('Play a 1-minute Story Ears adventure to build active listening');

    return { strengths, focusAreas };
  }, [progress]);

  const handlePreviewVoice = async (
    key: string,
    text: string,
    opts: { voiceId?: string; stylePreset?: string; rate?: number }
  ) => {
    setTtsError('');
    setPreviewingKey(key);
    await audioService.speak(text, {
      ...opts,
      userInitiated: true,
      onError: (err) => setTtsError(err),
    });
    setPreviewingKey(null);
  };

  if (!unlocked) {
    return (
      <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-6 my-4">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Parent Zone Verification
          </h1>
          <p className="text-sm text-slate-600">
            Adults only. Tap the correct multiplication answer to manage Indian English studio voices, privacy, and progress reports.
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 border border-slate-200 py-5 px-4">
          <p className="text-xs font-semibold text-slate-500 mb-1">Solve to enter</p>
          <p className="font-display text-3xl font-extrabold text-slate-900 tabular-nums">
            {gate.question} = ?
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {gate.options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                if (opt === gate.answer) {
                  audioService.playTap();
                  setUnlocked(true);
                  setGateError('');
                } else {
                  setGateError('Not quite — try a fresh multiplication check.');
                  setGateIndex((i) => (i + 1) % MATH_GATES.length);
                }
              }}
              className="min-h-[56px] rounded-2xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/50 font-display text-xl font-bold text-slate-900 tabular-nums transition-colors"
            >
              {opt}
            </button>
          ))}
        </div>

        {gateError && <p className="text-xs font-medium text-amber-800">{gateError}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-teal-700">Adult-Protected Dashboard</p>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">Parent Zone & Insights</h1>
          <p className="text-sm text-slate-600 mt-1">
            Review {profile.explorerTitle}’s English fluency milestones, choose studio Indian English voices, and control privacy settings.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setUnlocked(false)}
          className="min-h-[44px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Lock className="w-4 h-4" />
          <span>Lock Parent Zone</span>
        </button>
      </div>

      {/* KPI Metrics Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Vocabulary Mastered</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {progress.masteredWordIds.length} / {VOCABULARY.length}
          </p>
          <p className="text-xs text-slate-500">Contextual everyday words</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Speaking Practice</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {progress.speakingSessionsCount}
          </p>
          <p className="text-xs text-slate-500">Voice & sentence sessions</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Listening Stories</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {progress.listeningSessionsCount}
          </p>
          <p className="text-xs text-slate-500">Comprehension accuracy {avgAccuracy || 100}%</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Practice Duration</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {progress.totalMinutesPracticed} min
          </p>
          <p className="text-xs text-slate-500">{sessions.length} recorded activities</p>
        </div>
      </section>

      {/* Studio Natural Indian English Voice Selector (Full-Width Dedicated Audio Studio) */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Natural Indian English Studio Voices
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Powered by server-side neural speech generation — crisp, warm, natural Indian English with zero robotic browser voices.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              void handlePreviewVoice('active-test', activeVoice.sampleLine, {
                voiceId: activeVoice.id,
                stylePreset: activeStyle.id,
                rate: profile.speechRate,
              })
            }
            className="min-h-[44px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs flex items-center gap-2 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            {previewingKey === 'active-test' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
            <span>Test Active Voice ({activeVoice.name})</span>
          </button>
        </div>

        {/* 5 Natural Indian English Voices */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-slate-500">1. Select Voice Narrator</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {STUDIO_INDIAN_VOICES.map((voice) => {
              const selected = activeVoice.id === voice.id;
              const loading = previewingKey === `voice:${voice.id}`;
              return (
                <button
                  key={voice.id}
                  type="button"
                  onClick={() => {
                    onUpdateProfile({ voicePreset: voice.id });
                    void handlePreviewVoice(`voice:${voice.id}`, voice.sampleLine, {
                      voiceId: voice.id,
                      stylePreset: activeStyle.id,
                      rate: profile.speechRate,
                    });
                  }}
                  className={`min-h-[124px] p-4 rounded-2xl border-2 text-left flex flex-col justify-between gap-2 transition-all ${
                    selected
                      ? 'border-teal-600 bg-teal-50/70'
                      : 'border-slate-200 hover:border-teal-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-2xl">{voice.emoji}</span>
                    {loading ? (
                      <Loader2 className="w-4 h-4 text-teal-700 animate-spin" />
                    ) : (
                      <Volume2 className={`w-4 h-4 ${selected ? 'text-teal-700' : 'text-slate-400'}`} />
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <p className="font-display font-bold text-base text-slate-900">{voice.name}</p>
                    <p className="text-xs font-semibold text-teal-800">{voice.role}</p>
                    <p className="text-[11px] text-slate-500 leading-snug">{voice.accentLabel}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4 Delivery Style Presets */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-500">2. Select Delivery Style Preset</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {VOICE_STYLE_PRESETS.map((preset) => {
              const selected = activeStyle.id === preset.id;
              const loading = previewingKey === `style:${preset.id}`;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onUpdateProfile({
                      preferredVoiceURI: preset.id,
                      speechRate: preset.defaultRate,
                    });
                    void handlePreviewVoice(`style:${preset.id}`, activeVoice.sampleLine, {
                      voiceId: activeVoice.id,
                      stylePreset: preset.id,
                      rate: preset.defaultRate,
                    });
                  }}
                  className={`min-h-[78px] p-3.5 rounded-2xl border-2 text-left flex items-start justify-between gap-3 transition-all ${
                    selected
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 hover:border-slate-400 bg-white text-slate-900'
                  }`}
                >
                  <div className="space-y-1">
                    <p className="font-display font-bold text-sm flex items-center gap-1.5">
                      <span>{preset.emoji}</span>
                      <span>{preset.name}</span>
                    </p>
                    <p className={`text-xs ${selected ? 'text-slate-300' : 'text-slate-500'}`}>
                      {preset.description}
                    </p>
                  </div>
                  {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </div>
        </div>

        {ttsError && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs font-medium text-amber-950">
            Voice playback error: {ttsError}
          </div>
        )}
      </section>

      {/* Strengths & Focus Areas + Audio & Privacy Toggles */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-6 space-y-5">
          <h2 className="font-display text-xl font-bold text-slate-900">Strengths & Next Focus Areas</h2>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-emerald-800">Observed Strengths</p>
            {strengthsSummary.strengths.length > 0 ? (
              <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
                {strengthsSummary.strengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">
                Complete your child’s first lesson or speaking activity to unlock personalized insights.
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <p className="text-xs font-semibold text-amber-800">Gentle Suggestions</p>
            {strengthsSummary.focusAreas.length > 0 ? (
              <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
                {strengthsSummary.focusAreas.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-emerald-800">
                Balanced progress across vocabulary, speaking, and listening!
              </p>
            )}
          </div>
        </div>

        {/* Fine-Tuning Pace, Hinglish & Microphone Settings */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-slate-900">Audio & Privacy Controls</h2>
            <span className="text-xs font-medium text-teal-700">
              {activeVoice.name} · {activeStyle.name}
            </span>
          </div>

          <div className="space-y-4">
            {/* Speech Rate */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-800 flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-teal-700" />
                  Playback Speed Fine-Tuning
                </span>
                <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                  {profile.speechRate.toFixed(2)}x
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Slow (0.85x)', val: 0.85 },
                  { label: 'Natural (0.96x)', val: 0.96 },
                  { label: 'Brisk (1.06x)', val: 1.06 },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      onUpdateProfile({ speechRate: opt.val });
                      void handlePreviewVoice(`rate:${opt.val}`, 'Hello superstar! Let us practice English together!', {
                        voiceId: activeVoice.id,
                        stylePreset: activeStyle.id,
                        rate: opt.val,
                      });
                    }}
                    className={`min-h-[42px] rounded-xl text-xs font-semibold border transition-colors ${
                      Math.abs(profile.speechRate - opt.val) < 0.04
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles */}
            <div className="divide-y divide-slate-100">
              <div className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Contextual Hinglish Support</p>
                  <p className="text-xs text-slate-500">
                    English immersion default with warm Hinglish scaffolding hints.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ hinglishSupport: !profile.hinglishSupport })}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    profile.hinglishSupport
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {profile.hinglishSupport ? 'Enabled' : 'English Only'}
                </button>
              </div>

              <div className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                    <Mic className="w-4 h-4 text-rose-600" />
                    Voice Microphone Practice
                  </p>
                  <p className="text-xs text-slate-500">
                    Turn off anytime to switch all activities to tap-only visual cards.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ micEnabled: !profile.micEnabled })}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    profile.micEnabled
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {profile.micEnabled ? 'Active' : 'Paused'}
                </button>
              </div>

              <div className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Gentle Sound Effects</p>
                  <p className="text-xs text-slate-500">Soft marimba taps and reward chimes.</p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ soundEffects: !profile.soundEffects })}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    profile.soundEffects
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {profile.soundEffects ? 'On' : 'Muted'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cloud Sync & Offline Content Management */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Firebase Cloud Sync & Parent Account
            </h2>
            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              {isOnline ? <Wifi className="w-4 h-4 text-emerald-600" /> : <WifiOff className="w-4 h-4 text-amber-600" />}
              {isOnline ? 'Online' : 'Offline Mode'}
            </span>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            Progress is always saved locally first for instant offline play. Sign in as a parent with Google to safely back up stars, mastered vocabulary, and voice preferences across devices.
          </p>

          {firebaseUser ? (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {firebaseUser.displayName || 'Parent Account'}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{firebaseUser.email}</p>
                </div>
                <span className="text-xs font-semibold text-teal-700 flex items-center gap-1 shrink-0">
                  <Cloud className="w-4 h-4" />
                  {cloudSyncStatus === 'syncing'
                    ? 'Syncing...'
                    : cloudSyncStatus === 'synced'
                    ? 'Synced'
                    : 'Connected'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={async () => {
                    setAuthBusy(true);
                    setAuthMessage('');
                    try {
                      await onSyncNow();
                      setAuthMessage('Progress synced to Firebase cloud.');
                    } catch {
                      setAuthMessage('Could not sync right now — local progress remains safe.');
                    } finally {
                      setAuthBusy(false);
                    }
                  }}
                  disabled={authBusy}
                  className="min-h-[42px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sync Now</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setAuthBusy(true);
                    await onSignOutGoogle();
                    setAuthBusy(false);
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-xs flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={authBusy}
                onClick={async () => {
                  setAuthBusy(true);
                  setAuthMessage('');
                  try {
                    await onSignInGoogle();
                    setAuthMessage('Signed in! Cloud backup is now active.');
                  } catch {
                    setAuthMessage('Sign-in was cancelled or blocked. Local offline mode remains active.');
                  } finally {
                    setAuthBusy(false);
                  }
                }}
                className="min-h-[48px] px-5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center gap-2"
              >
                <Cloud className="w-4 h-4" />
                <span>{authBusy ? 'Connecting...' : 'Sign In as Parent with Google'}</span>
              </button>
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <CloudOff className="w-3.5 h-3.5" /> Local offline backup active
              </span>
            </div>
          )}

          {authMessage && <p className="text-xs font-medium text-teal-800">{authMessage}</p>}
        </div>

        {/* Offline World Pack Manager */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-slate-900">Offline World Packs</h2>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              {progress.offlineCachedWorldIds.length} / {WORLDS.length} saved
            </span>
          </div>
          <p className="text-xs text-slate-600">
            Curriculum lessons, vocabulary sentences, and visual picture fallbacks run offline. Studio neural voice clips cache locally after first playback.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {WORLDS.map((w) => {
              const saved = progress.offlineCachedWorldIds.includes(w.id);
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onToggleOfflineWorld(w.id)}
                  className={`min-h-[46px] px-3.5 py-2 rounded-xl border text-left flex items-center justify-between gap-2 text-xs font-semibold transition-colors ${
                    saved
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">
                    {w.iconEmoji} {w.title}
                  </span>
                  <span className="shrink-0 flex items-center gap-1">
                    <Download className="w-3.5 h-3.5" />
                    {saved ? 'Saved' : 'Save'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Privacy-Safe Session History Table */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">Recent Practice History</h2>
            <p className="text-xs text-slate-500">
              Activity metadata only — raw child voice audio is never recorded or stored.
            </p>
          </div>
        </div>

        {sessions.length === 0 ? (
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-6 text-center text-sm text-slate-500">
            No completed sessions yet. Start a lesson, speaking prompt, story, or mini-game to see real progress here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Activity</th>
                  <th className="py-2.5 pr-4">Mode</th>
                  <th className="py-2.5 pr-4 text-right">Stars</th>
                  <th className="py-2.5 pr-4 text-right">Accuracy</th>
                  <th className="py-2.5 text-right">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.slice(0, 12).map((s) => (
                  <tr key={s.id} className="text-slate-800">
                    <td className="py-3 pr-4 font-semibold">{s.title}</td>
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {s.usedVoice ? 'Voice + Visual' : 'Visual Cards'}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-amber-700 font-semibold">
                      +{s.starsEarned}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums">
                      {s.accuracyScore}%
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums text-slate-500">
                      {s.durationSeconds}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Child Safety & Privacy Commitment + Data Reset */}
      <section className="bg-slate-50 border border-slate-200 rounded-3xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="flex items-start gap-3.5 max-w-2xl">
          <ShieldCheck className="w-6 h-6 text-teal-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="font-display font-bold text-slate-900 text-base">
              Child Privacy & Google Play Families Alignment
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Wordigo collects zero behavioral ad data, includes no social feeds or public profiles, requires zero child text entry, and never stores raw child voice recordings. Spoken prompts are generated via our server-side Indian English studio voice service, and optional cloud sync stores only anonymous explorer titles and learning progress under the parent’s verified Google account.
            </p>
          </div>
        </div>

        <div className="shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] px-4 rounded-xl bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold text-xs flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              <span>Erase Child Progress</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onResetAllData();
                  setConfirmReset(false);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs whitespace-nowrap shrink-0"
              >
                Confirm Erase
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] px-4 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold text-xs whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
