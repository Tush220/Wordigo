import { useState } from 'react';
import { ArrowRight, Check, Mic, ShieldCheck, Volume2 } from 'lucide-react';
import { AVATAR_OPTIONS, EXPLORER_TITLES } from '../data/curriculum';
import { audioService } from '../services/audioService';
import { speechService, type MicPermissionState } from '../services/speechService';
import type { ChildProfile } from '../types/wordigo';
import { MascotKiko } from './MascotKiko';

interface SplashAndOnboardingProps {
  initialProfile: ChildProfile;
  onComplete: (profileUpdates: Partial<ChildProfile>) => void;
}

export function SplashAndOnboarding({ initialProfile, onComplete }: SplashAndOnboardingProps) {
  const [step, setStep] = useState<'splash' | 'age' | 'avatar' | 'mic'>('splash');
  const [childAge, setChildAge] = useState<6 | 7 | 8>(initialProfile.childAge);
  const [childAvatar, setChildAvatar] = useState<string>(initialProfile.childAvatar);
  const [explorerTitle, setExplorerTitle] = useState<string>(initialProfile.explorerTitle);
  const [micPermission, setMicPermission] = useState<MicPermissionState>(
    speechService.isSupported() ? 'prompt' : 'unsupported'
  );
  const [testHeard, setTestHeard] = useState('');
  const [listeningTest, setListeningTest] = useState(false);

  const handleStartFromSplash = () => {
    audioService.playCelebrate();
    void audioService.speak("Hey superstar! I am Kiko. Ready for today's English adventure?");
    setStep('age');
  };

  const handleSelectAge = (age: 6 | 7 | 8) => {
    audioService.playTap();
    setChildAge(age);
    void audioService.speak(`Awesome! ${age} years old! Let us pick your explorer badge.`);
  };

  const handleRequestMic = async () => {
    audioService.playTap();
    const state = await speechService.requestMicrophonePermission();
    setMicPermission(state);
    if (state === 'granted') {
      audioService.playSuccess();
      void audioService.speak('Yay! Your microphone is ready. Try saying Hello Kiko!');
    } else {
      void audioService.speak('No problem at all! You can play every adventure with easy picture taps.');
    }
  };

  const handleTestVoice = () => {
    audioService.playMicStart();
    setListeningTest(true);
    setTestHeard('');
    speechService.startListening({
      timeoutMs: 5500,
      onResult: (res) => {
        setListeningTest(false);
        setTestHeard(res.transcript);
        audioService.playCelebrate();
        void audioService.speak(`I heard you say ${res.transcript}! Wonderful voice!`);
      },
      onError: (_code, msg) => {
        setListeningTest(false);
        setTestHeard(msg);
      },
      onEnd: () => setListeningTest(false),
    });
  };

  const handleFinish = (micEnabledChoice: boolean) => {
    audioService.playCelebrate();
    void audioService.speak(`Welcome ${explorerTitle}! Let us start exploring Wordigo!`);
    onComplete({
      onboardingComplete: true,
      childAge,
      childAvatar,
      explorerTitle,
      micEnabled: micEnabledChoice,
      parentalConsentAccepted: true,
    });
  };

  if (step === 'splash') {
    return (
      <div className="min-h-screen bg-[#F8FAF9] flex items-center justify-center p-6">
        <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-6">
              <div className="text-sm font-semibold text-teal-700">
                Wordigo · Voice-First English Adventure
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-slate-900 leading-[1.1]">
                Speak, Listen & Play in English
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                Designed for curious kids aged 6 to 8. Talk with Kiko in natural Indian English, explore storybook worlds, and never type a single word.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={handleStartFromSplash}
                  className="min-h-[56px] px-8 py-3.5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-display font-bold text-lg flex items-center gap-3 shadow-sm transition-transform active:scale-95 whitespace-nowrap shrink-0"
                >
                  <span>Start Adventure</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void audioService.speak(
                      "Hello friend! Welcome to Wordigo. Tap Start Adventure and let's play together!"
                    )
                  }
                  className="min-h-[56px] px-5 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Volume2 className="w-5 h-5 text-teal-700" />
                  <span>Hear Kiko</span>
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>Ages 6–8</span>
                <span aria-hidden="true">·</span>
                <span>Zero typing required</span>
                <span aria-hidden="true">·</span>
                <span>Privacy-first, no raw voice saved</span>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center bg-[#FFF9EC] rounded-3xl p-8 border border-amber-100">
              <MascotKiko size="lg" animate />
              <p className="mt-5 font-display text-xl font-bold text-slate-900">Meet Kiko!</p>
              <p className="text-sm text-slate-600 text-center mt-1">
                Your friendly guide across 8 English adventure worlds
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const stepIndex = step === 'age' ? 1 : step === 'avatar' ? 2 : 3;

  return (
    <div className="min-h-screen bg-[#F8FAF9] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm space-y-8">
        <div className="flex items-center justify-between gap-4">
          <span className="font-display font-extrabold text-xl text-teal-700">Wordigo</span>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 tabular-nums">
            <span>Step {stepIndex} of 3</span>
          </div>
        </div>

        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-teal-600 transition-all duration-300"
            style={{ width: `${(stepIndex / 3) * 100}%` }}
          />
        </div>

        {step === 'age' && (
          <div className="space-y-6">
            <MascotKiko
              size="sm"
              speechText="Hey superstar! How old are you? Tap your number!"
              hinglishText="Apni age par tap karo — koi typing nahi!"
            />

            <div className="grid grid-cols-3 gap-4">
              {([6, 7, 8] as const).map((age) => {
                const selected = childAge === age;
                return (
                  <button
                    key={age}
                    type="button"
                    onClick={() => handleSelectAge(age)}
                    className={`min-h-[120px] rounded-3xl border-2 p-5 flex flex-col items-center justify-center gap-2 transition-all ${
                      selected
                        ? 'border-teal-600 bg-teal-50/70 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-teal-300'
                    }`}
                  >
                    <span className="font-display text-4xl font-extrabold text-slate-900 tabular-nums">
                      {age}
                    </span>
                    <span className="text-sm font-semibold text-slate-600">Years Old</span>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  audioService.playTap();
                  setStep('avatar');
                }}
                className="min-h-[52px] px-7 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-display font-bold text-base flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Next</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {step === 'avatar' && (
          <div className="space-y-6">
            <MascotKiko
              size="sm"
              speechText="Choose your animal buddy and your fun Explorer Title!"
              hinglishText="Apna favourite buddy aur title tap karke chuno!"
            />

            <div className="space-y-3">
              <h2 className="font-display text-lg font-bold text-slate-900">1. Pick Your Buddy</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {AVATAR_OPTIONS.map((av) => {
                  const selected = childAvatar === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => {
                        audioService.playTap();
                        setChildAvatar(av.id);
                      }}
                      className={`min-h-[76px] p-3.5 rounded-2xl border-2 flex items-center gap-3 text-left transition-all ${
                        selected
                          ? 'border-teal-600 bg-teal-50/70'
                          : 'border-slate-200 hover:border-teal-300 bg-white'
                      }`}
                    >
                      <span className="text-3xl">{av.emoji}</span>
                      <span className="font-semibold text-sm text-slate-900">{av.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="font-display text-lg font-bold text-slate-900">2. Pick Your Explorer Name</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {EXPLORER_TITLES.map((title) => {
                  const selected = explorerTitle === title.id;
                  return (
                    <button
                      key={title.id}
                      type="button"
                      onClick={() => {
                        audioService.playTap();
                        setExplorerTitle(title.id);
                      }}
                      className={`min-h-[56px] px-4 py-3 rounded-2xl border-2 flex items-center gap-2.5 text-left transition-all ${
                        selected
                          ? 'border-amber-500 bg-amber-50'
                          : 'border-slate-200 hover:border-amber-300 bg-white'
                      }`}
                    >
                      <span className="text-xl">{title.emoji}</span>
                      <span className="font-semibold text-sm text-slate-900">{title.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep('age')}
                className="min-h-[48px] px-5 rounded-2xl text-slate-600 hover:bg-slate-100 font-semibold text-sm"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  audioService.playTap();
                  setStep('mic');
                }}
                className="min-h-[52px] px-7 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-display font-bold text-base flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Next: Voice Setup</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {step === 'mic' && (
          <div className="space-y-6">
            <MascotKiko
              size="sm"
              speechText="In Wordigo, you talk to play! Let us turn on the microphone so Kiko can hear your superstar voice."
              hinglishText="Mic on karke aap bol kar answer de sakte ho! Recordings save nahi hoti."
            />

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 space-y-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-6 h-6 text-teal-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="font-display font-bold text-slate-900 text-base">
                    Parent Note: Safe & Private Voice Learning
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Wordigo uses your browser’s speech recognition strictly to encourage speaking practice. Raw voice recordings are never stored or shared. If you prefer no microphone, every game works with tap-friendly picture cards.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {micPermission !== 'granted' && micPermission !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={handleRequestMic}
                    className="min-h-[52px] px-6 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-display font-bold text-base flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Mic className="w-5 h-5" />
                    <span>Allow Microphone</span>
                  </button>
                )}

                {micPermission === 'granted' && (
                  <button
                    type="button"
                    onClick={handleTestVoice}
                    className={`min-h-[52px] px-6 rounded-2xl font-display font-bold text-base flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                      listeningTest
                        ? 'bg-rose-600 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                  >
                    <Mic className="w-5 h-5" />
                    <span>{listeningTest ? 'Listening... Say "Hello Kiko"' : 'Test Voice: Say "Hello Kiko"'}</span>
                  </button>
                )}

                {micPermission === 'denied' && (
                  <p className="text-sm font-medium text-amber-800">
                    Microphone access is turned off. No worries — visual tap cards are enabled automatically!
                  </p>
                )}
              </div>

              {testHeard && (
                <div className="rounded-xl bg-white border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-900 flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Heard: “{testHeard}”</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleFinish(false)}
                className="min-h-[48px] px-5 rounded-2xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm whitespace-nowrap shrink-0"
              >
                Continue Without Mic
              </button>
              <button
                type="button"
                onClick={() => handleFinish(micPermission !== 'denied' && micPermission !== 'unsupported')}
                className="min-h-[54px] px-8 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-display font-bold text-base flex items-center gap-2 shadow-sm transition-transform active:scale-95 whitespace-nowrap shrink-0"
              >
                <span>Enter Wordigo World</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
