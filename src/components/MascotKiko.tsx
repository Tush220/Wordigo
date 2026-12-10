import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { ASSETS, MASCOT_ACCESSORIES } from '../data/curriculum';
import { audioService } from '../services/audioService';

interface MascotKikoProps {
  accessoryId?: string;
  size?: 'sm' | 'md' | 'lg';
  speechText?: string;
  hinglishText?: string;
  showHinglish?: boolean;
  onSpeak?: () => void;
  animate?: boolean;
}

export function MascotKiko({
  accessoryId = 'teal-scarf',
  size = 'md',
  speechText,
  hinglishText,
  showHinglish = true,
  onSpeak,
  animate = true,
}: MascotKikoProps) {
  const [imgError, setImgError] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const accessory = MASCOT_ACCESSORIES.find((a) => a.id === accessoryId);
  const sizeClass =
    size === 'sm' ? 'w-20 h-20' : size === 'lg' ? 'w-40 h-40 sm:w-48 sm:h-48' : 'w-28 h-28 sm:w-32 sm:h-32';

  const handleListen = () => {
    audioService.playTap();
    if (onSpeak) {
      onSpeak();
      return;
    }
    if (!speechText) return;
    setSpeaking(true);
    void audioService.speak(speechText, {
      onEnd: () => setSpeaking(false),
    });
  };

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className={`relative shrink-0 ${animate ? 'animate-gentle-float' : ''}`}>
        <div
          className={`${sizeClass} rounded-3xl overflow-hidden bg-[#FFF9EC] border border-amber-200/80 shadow-sm flex items-center justify-center`}
        >
          {!imgError ? (
            <img
              src={ASSETS.mascotKiko}
              alt="Kiko the Wordigo striped palm squirrel mascot"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-50 to-teal-50">
              <span className="text-5xl" role="img" aria-label="Kiko mascot">
                🐿️
              </span>
            </div>
          )}
        </div>

        {accessory && accessory.id !== 'teal-scarf' && (
          <div
            title={accessory.name}
            aria-label={`Kiko wearing ${accessory.name}`}
            className="absolute -top-2 -right-2 w-10 h-10 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center text-xl"
          >
            {accessory.emoji}
          </div>
        )}
      </div>

      {speechText && (
        <div className="flex-1 bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <p className="text-base sm:text-lg font-semibold text-slate-900 leading-snug">
                “{speechText}”
              </p>
              {showHinglish && hinglishText && (
                <p className="text-sm text-teal-800/90 font-medium leading-relaxed">
                  {hinglishText}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={handleListen}
              aria-label="Listen to Kiko"
              className={`min-h-[44px] min-w-[44px] shrink-0 rounded-xl flex items-center justify-center transition-colors ${
                speaking
                  ? 'bg-teal-600 text-white'
                  : 'bg-teal-50 text-teal-700 hover:bg-teal-100'
              }`}
            >
              <Volume2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
