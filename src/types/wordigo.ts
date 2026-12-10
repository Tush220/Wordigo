export type MainTab = 'home' | 'learn' | 'play' | 'adventure' | 'rewards' | 'parent';

export type ActiveActivity =
  | { kind: 'none' }
  | { kind: 'lesson'; worldId: string; lessonId: string }
  | { kind: 'speaking'; worldId?: string; promptIndex?: number }
  | { kind: 'listening'; storyId?: string }
  | { kind: 'game'; gameId: MiniGameId };

export type MiniGameId =
  | 'picture-match'
  | 'listen-find'
  | 'speak-unlock'
  | 'sentence-builder'
  | 'story-completion'
  | 'pronunciation-star'
  | 'object-discovery'
  | 'conversation-quest'
  | 'rhyme-bounce'
  | 'action-echo';

export interface VocabItem {
  id: string;
  word: string;
  worldId: string;
  category: string;
  emoji: string;
  accentColor: string;
  surfaceBg: string;
  phoneticGuide: string;
  sentence: string;
  hinglishSupport: string;
  speakPrompt: string;
  acceptedAnswers: string[];
  questionPrompt: string;
}

export interface LessonDefinition {
  id: string;
  worldId: string;
  order: number;
  title: string;
  subtitle: string;
  focusSkill: 'Vocabulary & Speaking' | 'Sentence Building' | 'Listening & Response' | 'World Review';
  vocabIds: string[];
  sentenceChallenge: {
    prompt: string;
    hinglishHint: string;
    targetSentence: string;
    tiles: string[];
  };
  starsReward: number;
}

export interface WorldDefinition {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  description: string;
  themeColor: string;
  lightSurface: string;
  imageUrl?: string;
  iconEmoji: string;
  requiredStarsToUnlock: number;
  lessons: LessonDefinition[];
}

export interface SpeakingChallenge {
  id: string;
  worldId: string;
  sceneEmoji: string;
  sceneTitle: string;
  kikoPrompt: string;
  hinglishHint: string;
  modelAnswer: string;
  keywords: string[];
  visualChoices: string[];
}

export interface ListeningStory {
  id: string;
  worldId: string;
  title: string;
  sceneEmoji: string;
  durationLabel: string;
  sentences: {
    english: string;
    hinglishGloss?: string;
  }[];
  questions: {
    id: string;
    spokenQuestion: string;
    hinglishHint: string;
    correctAnswer: string;
    options: {
      label: string;
      emoji: string;
    }[];
  }[];
}

export interface MascotAccessory {
  id: string;
  name: string;
  emoji: string;
  description: string;
  starsCost: number;
  slot: 'neck' | 'head' | 'prop' | 'badge';
}

export interface AchievementBadge {
  id: string;
  name: string;
  description: string;
  emoji: string;
  criteriaLabel: string;
}

export interface ChildProfile {
  onboardingComplete: boolean;
  childAge: 6 | 7 | 8;
  childAvatar: string;
  explorerTitle: string;
  mascotAccessory: string;
  parentalConsentAccepted: boolean;
  speechRate: number;
  hinglishSupport: boolean;
  soundEffects: boolean;
  micEnabled: boolean;
  voicePreset: string;
  preferredVoiceURI: string;
}

export interface LearningProgress {
  totalStars: number;
  xp: number;
  streakDays: number;
  lastPracticeDate: string;
  lastDailyBonusClaimDate: string;
  completedLessonIds: string[];
  masteredWordIds: string[];
  unlockedAccessoryIds: string[];
  unlockedBadgeIds: string[];
  totalMinutesPracticed: number;
  speakingSessionsCount: number;
  listeningSessionsCount: number;
  gamesWonCount: number;
  dailyMissionProgress: number; // out of 3 daily activities
  offlineCachedWorldIds: string[];
}

export interface PracticeSession {
  id: string;
  type: 'lesson' | 'speaking' | 'listening' | 'game';
  worldId: string;
  title: string;
  starsEarned: number;
  accuracyScore: number;
  durationSeconds: number;
  usedVoice: boolean;
  timestamp: string;
}

export interface WordigoAppState {
  profile: ChildProfile;
  progress: LearningProgress;
  sessions: PracticeSession[];
}
