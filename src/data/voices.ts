// Studio Natural Indian English Voices & Speaking Presets (Server-Side Neural TTS — No Browser Voice Model)

export interface StudioVoiceOption {
  id: string;
  name: string;
  role: string;
  emoji: string;
  accentLabel: string;
  description: string;
  sampleLine: string;
}

export interface VoiceStylePreset {
  id: string;
  name: string;
  emoji: string;
  description: string;
  defaultRate: number;
}

export const STUDIO_INDIAN_VOICES: StudioVoiceOption[] = [
  {
    id: 'aanya-warm',
    name: 'Aanya',
    role: 'Warm Teacher',
    emoji: '🌸',
    accentLabel: 'Natural Indian English · Female',
    description: 'Clear, encouraging Indian English voice ideal for daily vocabulary and lessons.',
    sampleLine: 'Hello superstar! I am Aanya. Ready to learn fun new English words today?',
  },
  {
    id: 'kiko-bright',
    name: 'Kiko',
    role: 'Playful Mascot',
    emoji: '🐿️',
    accentLabel: 'Cheerful Indian English · Youthful',
    description: 'Bright, energetic adventure buddy voice that cheers kids on in every mini-game.',
    sampleLine: 'Hey superstar! I am Kiko! Chalo, let us start today’s English adventure!',
  },
  {
    id: 'meera-gentle',
    name: 'Meera',
    role: 'Gentle Storyteller',
    emoji: '📖',
    accentLabel: 'Soft Indian English · Female',
    description: 'Calm, soothing voice crafted for Story Ears listening comprehension and relaxed pace.',
    sampleLine: 'One sunny morning, Kiko packed three sweet yellow mangoes in a basket.',
  },
  {
    id: 'rohan-mentor',
    name: 'Rohan',
    role: 'Friendly Guide',
    emoji: '🧭',
    accentLabel: 'Natural Indian English · Male',
    description: 'Warm, steady Indian English mentor voice for clear pronunciation and sentence practice.',
    sampleLine: 'Great attempt explorer! Let us say that complete English sentence together.',
  },
  {
    id: 'kabir-story',
    name: 'Kabir',
    role: 'Adventure Narrator',
    emoji: '🪁',
    accentLabel: 'Expressive Indian English · Male',
    description: 'Lively narrator voice that brings animals, festivals, and dialogue quests to life.',
    sampleLine: 'Look up in the sky! Your diamond kite is soaring right past the fluffy clouds!',
  },
];

export const VOICE_STYLE_PRESETS: VoiceStylePreset[] = [
  {
    id: 'natural-indian',
    name: 'Natural Indian English',
    emoji: '✨',
    description: 'Modern, everyday conversational Indian English pace',
    defaultRate: 0.96,
  },
  {
    id: 'playful-cheerful',
    name: 'Playful & Cheerful',
    emoji: '🎉',
    description: 'Upbeat, joyful energy for kids aged 6–8',
    defaultRate: 1.0,
  },
  {
    id: 'storyteller-warm',
    name: 'Storyteller Warmth',
    emoji: '📚',
    description: 'Cozy picture-book expression for listening tales',
    defaultRate: 0.94,
  },
  {
    id: 'slow-clear',
    name: 'Slow & Extra Clear',
    emoji: '🐢',
    description: 'Articulated, unhurried pace for new words',
    defaultRate: 0.85,
  },
];

export function getStudioVoice(voiceId?: string): StudioVoiceOption {
  return STUDIO_INDIAN_VOICES.find((v) => v.id === voiceId) || STUDIO_INDIAN_VOICES[0];
}

export function getVoiceStylePreset(presetId?: string): VoiceStylePreset {
  return VOICE_STYLE_PRESETS.find((p) => p.id === presetId) || VOICE_STYLE_PRESETS[0];
}
