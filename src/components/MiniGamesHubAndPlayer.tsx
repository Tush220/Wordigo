import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, LockOpen, RotateCcw, Star, Volume2 } from 'lucide-react';
import { MINI_GAMES, VOCABULARY } from '../data/curriculum';
import { audioService } from '../services/audioService';
import type { ChildProfile, MiniGameId } from '../types/wordigo';
import { MascotKiko } from './MascotKiko';
import { VoiceMicControl } from './VoiceMicControl';

interface MiniGamesHubProps {
  onSelectGame: (gameId: MiniGameId) => void;
  gamesWonCount: number;
}

export function MiniGamesHub({ onSelectGame, gamesWonCount }: MiniGamesHubProps) {
  const [skillFilter, setSkillFilter] = useState<string>('All');
  const skills = ['All', 'Speaking', 'Listening', 'Vocabulary', 'Sentences', 'Conversation'];

  const filtered =
    skillFilter === 'All'
      ? MINI_GAMES
      : MINI_GAMES.filter(
          (g) =>
            g.skillLabel === skillFilter ||
            (skillFilter === 'Speaking' && (g.skillLabel === 'Pronunciation' || g.skillLabel === 'Verbs')) ||
            (skillFilter === 'Listening' && (g.skillLabel === 'Phonics' || g.skillLabel === 'Discovery')) ||
            (skillFilter === 'Sentences' && g.skillLabel === 'Comprehension')
        );

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">Play Mini-Games</h1>
          <p className="text-slate-600 text-sm sm:text-base mt-1">
            10 playful voice and picture games to build real English confidence — zero typing!
          </p>
        </div>
        <div className="text-sm font-semibold text-slate-700 tabular-nums">
          {gamesWonCount} games won · 10 adventures ready
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {skills.map((skill) => (
          <button
            key={skill}
            type="button"
            onClick={() => {
              audioService.playTap();
              setSkillFilter(skill);
            }}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              skillFilter === skill
                ? 'bg-teal-600 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {skill}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((game) => (
          <button
            key={game.id}
            type="button"
            onClick={() => {
              audioService.playTap();
              onSelectGame(game.id);
            }}
            className="group bg-white border border-slate-200 hover:border-teal-500 rounded-3xl p-6 text-left flex flex-col justify-between gap-5 transition-all"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-4xl">{game.emoji}</span>
                <span className="text-xs font-semibold text-slate-500">
                  {game.skillLabel} · {game.voiceMode}
                </span>
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 group-hover:text-teal-700">
                {game.title}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">{game.tagline}</p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
              <span className="text-teal-700">Play Now →</span>
              <span className="text-amber-700 tabular-nums">+{game.starsReward} Stars</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// =========================================================================
// PLAYABLE ENGINE FOR ALL 10 MINI-GAMES
// =========================================================================

interface MiniGamePlayerProps {
  gameId: MiniGameId;
  profile: ChildProfile;
  onExit: () => void;
  onCompleteGame: (result: {
    worldId: string;
    title: string;
    starsEarned: number;
    accuracyScore: number;
    durationSeconds: number;
    usedVoice: boolean;
  }) => void;
}

const SENTENCE_ROUNDS = [
  {
    prompt: 'Put the train cars in order: "The little parrot loves sweet guavas"',
    hinglish: 'Parrot ko kya pasand hai? Tiles tap karo!',
    target: 'The little parrot loves sweet guavas',
    tiles: ['guavas', 'The', 'loves', 'parrot', 'sweet', 'little'],
  },
  {
    prompt: 'Put the train cars in order: "I drink fresh water every morning"',
    hinglish: 'Subah paani peene wala sentence banao!',
    target: 'I drink fresh water every morning',
    tiles: ['water', 'morning', 'I', 'every', 'drink', 'fresh'],
  },
  {
    prompt: 'Put the train cars in order: "My colourful kite flies above clouds"',
    hinglish: 'Kite badalon ke upar udti hai — tiles jodo!',
    target: 'My colourful kite flies above clouds',
    tiles: ['clouds', 'My', 'flies', 'kite', 'above', 'colourful'],
  },
];

const STORY_ENDINGS = [
  {
    scene: '🌧️🦚',
    setup: 'Dark clouds arrived over the garden. Soon soft raindrops fell, and the blue peacock...',
    hinglish: 'Baarish aane par peacock ne kya kiya?',
    correct: 'opened its colourful feathers and danced',
    options: [
      { label: 'opened its colourful feathers and danced', emoji: '🦚' },
      { label: 'went swimming inside a teacup', emoji: '☕' },
      { label: 'drove a red school bus', emoji: '🚌' },
    ],
  },
  {
    scene: '🎒🏫',
    setup: 'Aarav packed his pencil, notebook, and water bottle. He smiled at Mummy and walked to...',
    hinglish: 'Bag pack karke Aarav kahan gaya?',
    correct: 'his sunny school classroom',
    options: [
      { label: 'his sunny school classroom', emoji: '🏫' },
      { label: 'the bottom of the ocean', emoji: '🌊' },
      { label: 'a sleepy polar bear cave', emoji: '🐻‍❄️' },
    ],
  },
  {
    scene: '🥭🤝',
    setup: 'Riya had two juicy yellow mangoes in her lunchbox. Seeing her hungry friend, she happily...',
    hinglish: 'Riya ne apni dost ke saath kya kiya?',
    correct: 'shared a sweet mango with her friend',
    options: [
      { label: 'shared a sweet mango with her friend', emoji: '🥭' },
      { label: 'hid the mangoes inside her shoe', emoji: '👟' },
      { label: 'painted the classroom ceiling blue', emoji: '🎨' },
    ],
  },
];

const CONVERSATION_ROUNDS = [
  {
    scene: '🎁😊',
    prompt: 'Your grandmother gives you a brand new storybook! What polite sentence should you say?',
    hinglish: 'Gift milne par kya polite words bolte hain?',
    correct: 'Thank you so much Grandmother!',
    keywords: ['thank', 'thanks', 'grandmother', 'dadi', 'nani', 'love'],
    options: [
      'Thank you so much Grandmother!',
      'Give me another book right now.',
      'I do not like reading.',
    ],
  },
  {
    scene: '💧🙋',
    prompt: 'You feel thirsty after playing in the park. How do you politely ask for water?',
    hinglish: 'Magic word "please" use karke paani maango!',
    correct: 'May I have some water, please?',
    keywords: ['please', 'water', 'may', 'drink'],
    options: [
      'May I have some water, please?',
      'Water now!',
      'I want a bicycle.',
    ],
  },
  {
    scene: '🛝🤝',
    prompt: 'A new friend is standing quietly near the swings. How do you invite them warmly?',
    hinglish: 'Naye dost ko khelne ke liye kaise bulaoge?',
    correct: 'Hello! Would you like to play with me?',
    keywords: ['hello', 'hi', 'play', 'friend', 'swing', 'together'],
    options: [
      'Hello! Would you like to play with me?',
      'Go away from the swings.',
      'Where is my umbrella?',
    ],
  },
];

const RHYME_ROUNDS = [
  {
    word: 'Sun',
    emoji: '☀️',
    prompt: 'Listen closely! Which picture rhymes with Sun?',
    hinglish: 'Sun jaisi ending sound wala word chuno!',
    correct: 'Bun',
    options: [
      { label: 'Bun', emoji: '🍔' },
      { label: 'Clock', emoji: '🕰️' },
      { label: 'Tree', emoji: '🌳' },
    ],
  },
  {
    word: 'Cat',
    emoji: '🐱',
    prompt: 'Which picture rhymes with Cat?',
    hinglish: 'Cat ke saath kaun sa word rhyme karta hai?',
    correct: 'Hat',
    options: [
      { label: 'Hat', emoji: '👒' },
      { label: 'Fish', emoji: '🐟' },
      { label: 'Book', emoji: '📓' },
    ],
  },
  {
    word: 'Star',
    emoji: '⭐',
    prompt: 'Which picture rhymes with Star?',
    hinglish: 'Star ke jaisi sound kis word mein hai?',
    correct: 'Car',
    options: [
      { label: 'Car', emoji: '🚗' },
      { label: 'Apple', emoji: '🍎' },
      { label: 'Kite', emoji: '🪁' },
    ],
  },
  {
    word: 'Tree',
    emoji: '🌳',
    prompt: 'Last one! Which picture rhymes with Tree?',
    hinglish: 'Tree se rhyme karne wala tiny insect!',
    correct: 'Bee',
    options: [
      { label: 'Bee', emoji: '🐝' },
      { label: 'Cup', emoji: '🥛' },
      { label: 'Ball', emoji: '⚽' },
    ],
  },
];

const ACTION_ROUNDS = [
  {
    emoji: '🦘',
    prompt: 'Look at this energetic frog! Say: "The happy frog is jumping high."',
    hinglish: 'Frog kya action kar raha hai? Full sentence bolo!',
    expected: ['The happy frog is jumping high', 'frog is jumping', 'jumping high', 'jumping'],
    keywords: ['frog', 'jumping', 'jump', 'high'],
    visuals: ['The happy frog is jumping high.', 'The frog is leaping over a puddle.'],
  },
  {
    emoji: '🎨',
    prompt: 'Look at the brush and colours! Say: "I am painting a bright rainbow."',
    hinglish: 'Action verb "painting" bol kar sunao!',
    expected: ['I am painting a bright rainbow', 'painting a rainbow', 'painting'],
    keywords: ['painting', 'paint', 'rainbow', 'bright'],
    visuals: ['I am painting a bright rainbow.', 'I love painting colourful birds.'],
  },
  {
    emoji: '🚲',
    prompt: 'Zoom zoom! Say: "I am riding my bicycle in the park."',
    hinglish: 'Cycle chalane wala action English mein bolo!',
    expected: ['I am riding my bicycle in the park', 'riding my bicycle', 'bicycle'],
    keywords: ['riding', 'ride', 'bicycle', 'cycle', 'park'],
    visuals: ['I am riding my bicycle in the park.', 'I ride my bicycle with a helmet.'],
  },
];

export function MiniGamePlayer({
  gameId,
  profile,
  onExit,
  onCompleteGame,
}: MiniGamePlayerProps) {
  const meta = MINI_GAMES.find((g) => g.id === gameId) || MINI_GAMES[0];
  const [round, setRound] = useState(0);
  const [roundSolved, setRoundSolved] = useState(false);
  const [retryText, setRetryText] = useState('');
  const [finished, setFinished] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [usedVoiceAny, setUsedVoiceAny] = useState(false);
  const [selectedTiles, setSelectedTiles] = useState<number[]>([]);
  const startTimeRef = useRef<number>(Date.now());

  // Pick stable vocab set for vocab-powered games
  const vocabDeck = useMemo(() => {
    const seedOffset = gameId.length * 3;
    return [0, 1, 2, 3].map((i) => VOCABULARY[(seedOffset + i * 5) % VOCABULARY.length]);
  }, [gameId]);

  const totalRounds =
    gameId === 'sentence-builder'
      ? SENTENCE_ROUNDS.length
      : gameId === 'story-completion'
      ? STORY_ENDINGS.length
      : gameId === 'conversation-quest'
      ? CONVERSATION_ROUNDS.length
      : gameId === 'rhyme-bounce'
      ? RHYME_ROUNDS.length
      : gameId === 'action-echo'
      ? ACTION_ROUNDS.length
      : gameId === 'speak-unlock' || gameId === 'pronunciation-star'
      ? 3
      : 4;

  const currentVocab = vocabDeck[round % vocabDeck.length];

  // Auto-speak prompt when round changes
  useEffect(() => {
    setRoundSolved(false);
    setRetryText('');
    setSelectedTiles([]);

    if (finished) return;

    if (gameId === 'picture-match') {
      void audioService.speak(`Find the picture for: ${currentVocab.word}`);
    } else if (gameId === 'listen-find' || gameId === 'object-discovery') {
      void audioService.speak(currentVocab.questionPrompt);
    } else if (gameId === 'speak-unlock') {
      void audioService.speak(`Say the magic word ${currentVocab.word} to unlock the treasure chest!`);
    } else if (gameId === 'pronunciation-star') {
      void audioService.speak(`Listen carefully and repeat: ${currentVocab.word}. ${currentVocab.sentence}`);
    } else if (gameId === 'sentence-builder') {
      void audioService.speak(SENTENCE_ROUNDS[round].prompt);
    } else if (gameId === 'story-completion') {
      void audioService.speak(STORY_ENDINGS[round].setup);
    } else if (gameId === 'conversation-quest') {
      void audioService.speak(CONVERSATION_ROUNDS[round].prompt);
    } else if (gameId === 'rhyme-bounce') {
      void audioService.speak(RHYME_ROUNDS[round].prompt);
    } else if (gameId === 'action-echo') {
      void audioService.speak(ACTION_ROUNDS[round].prompt);
    }
  }, [round, gameId, finished, currentVocab]);

  const handleNextOrFinish = () => {
    audioService.playTap();
    if (round + 1 < totalRounds) {
      setRound((r) => r + 1);
    } else {
      const durationSeconds = Math.max(15, Math.round((Date.now() - startTimeRef.current) / 1000));
      const accuracyScore = Math.max(70, 100 - mistakes * 8);
      setFinished(true);
      audioService.playCelebrate();
      void audioService.speak(`Woohoo! You won ${meta.title} and earned ${meta.starsReward} stars!`);
      onCompleteGame({
        worldId: currentVocab.worldId,
        title: `Game: ${meta.title}`,
        starsEarned: meta.starsReward,
        accuracyScore,
        durationSeconds,
        usedVoice: usedVoiceAny,
      });
    }
  };

  const handleVocabTapChoice = (chosenId: string, chosenWord: string) => {
    if (chosenId === currentVocab.id) {
      setRoundSolved(true);
      setRetryText('');
      audioService.playSuccess();
      void audioService.speak(`Yes! ${currentVocab.word}! Great eyes!`);
    } else {
      setMistakes((m) => m + 1);
      setRetryText(`That one is ${chosenWord}. Listen again and spot ${gameId === 'picture-match' ? currentVocab.word : 'the clue'}!`);
      audioService.playTryAgain();
      void audioService.speak(`That is ${chosenWord}. Try another picture!`);
    }
  };

  if (finished) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-3xl p-8 sm:p-10 text-center space-y-6">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-amber-50 border border-amber-200 mx-auto">
          <Star className="w-10 h-10 text-amber-500 fill-amber-400" />
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-3xl font-extrabold text-slate-900">
            {meta.title} Champion!
          </h2>
          <p className="text-slate-600 text-base">
            You completed all {totalRounds} rounds and earned{' '}
            <strong className="text-amber-700">+{meta.starsReward} stars</strong>!
          </p>
          {profile.hinglishSupport && (
            <p className="text-sm font-semibold text-teal-700">
              Zabardast khela {profile.explorerTitle}!
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setRound(0);
              setMistakes(0);
              setFinished(false);
              startTimeRef.current = Date.now();
            }}
            className="min-h-[52px] px-6 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onExit}
            className="min-h-[52px] px-7 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-display font-bold text-sm"
          >
            More Mini-Games
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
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
          <span>Games</span>
        </button>

        <div className="flex-1 max-w-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1">
            <span>{meta.title}</span>
            <span className="tabular-nums">
              Round {round + 1} / {totalRounds}
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-500 rounded-full transition-all duration-300"
              style={{ width: `${((round + 1) / totalRounds) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6">
        {/* 1, 2, 7: PICTURE MATCH / LISTEN & FIND / OBJECT DISCOVERY */}
        {(gameId === 'picture-match' || gameId === 'listen-find' || gameId === 'object-discovery') && (
          <>
            <MascotKiko
              accessoryId={profile.mascotAccessory}
              size="sm"
              speechText={
                gameId === 'picture-match'
                  ? `Tap the picture for: "${currentVocab.word}"`
                  : currentVocab.questionPrompt
              }
              hinglishText={currentVocab.hinglishSupport}
              showHinglish={profile.hinglishSupport}
            />

            <div className="grid grid-cols-2 gap-4">
              {vocabDeck.map((item) => {
                const isSolvedTarget = roundSolved && item.id === currentVocab.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleVocabTapChoice(item.id, item.word)}
                    className={`min-h-[140px] rounded-3xl border-2 p-5 flex flex-col items-center justify-center gap-2 transition-all ${
                      isSolvedTarget
                        ? 'border-emerald-500 bg-emerald-50'
                        : 'border-slate-200 bg-white hover:border-teal-400 hover:bg-teal-50/30'
                    }`}
                  >
                    <span className="text-5xl">{item.emoji}</span>
                    {gameId !== 'picture-match' && (
                      <span className="font-display font-bold text-base text-slate-900">
                        {item.word}
                      </span>
                    )}
                    {gameId === 'picture-match' && isSolvedTarget && (
                      <span className="font-display font-bold text-base text-emerald-800">
                        {item.word}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* 3 & 6: SPEAK & UNLOCK / CLEAR VOICE STAR */}
        {(gameId === 'speak-unlock' || gameId === 'pronunciation-star') && (
          <>
            <div className="flex flex-col items-center text-center gap-3 bg-amber-50/60 border border-amber-200 rounded-3xl p-6">
              <div className="text-6xl">
                {roundSolved ? (gameId === 'speak-unlock' ? '🎉💎' : '🌟✨') : currentVocab.emoji}
              </div>
              <p className="text-xs font-semibold text-amber-800">
                {gameId === 'speak-unlock' ? 'Magic Lock Word' : 'Clear Pronunciation Star'} ·{' '}
                {currentVocab.phoneticGuide}
              </p>
              <h2 className="font-display text-3xl font-extrabold text-slate-900">
                {currentVocab.word}
              </h2>
              <p className="text-sm text-slate-700">“{currentVocab.sentence}”</p>
              {roundSolved && (
                <p className="text-sm font-bold text-emerald-700 flex items-center gap-1.5">
                  <LockOpen className="w-4 h-4" />
                  Unlocked! Fantastic speaking!
                </p>
              )}
            </div>

            {!roundSolved && (
              <VoiceMicControl
                promptToSpeak={`${currentVocab.word}. ${currentVocab.sentence}`}
                expectedPhrases={[currentVocab.word, currentVocab.sentence, ...currentVocab.acceptedAnswers]}
                micEnabled={profile.micEnabled}
                hinglishEnabled={profile.hinglishSupport}
                visualFallbackOptions={[currentVocab.word, currentVocab.sentence]}
                onSuccess={({ usedVoice }) => {
                  if (usedVoice) setUsedVoiceAny(true);
                  setRoundSolved(true);
                }}
              />
            )}
          </>
        )}

        {/* 4: SENTENCE TILE TRAIN */}
        {gameId === 'sentence-builder' && (() => {
          const r = SENTENCE_ROUNDS[round];
          const handleTapTrainTile = (idx: number) => {
            audioService.playTap();
            if (selectedTiles.includes(idx)) {
              setSelectedTiles((prev) => prev.filter((x) => x !== idx));
              return;
            }
            const next = [...selectedTiles, idx];
            setSelectedTiles(next);
            void audioService.speak(r.tiles[idx], { rate: 1 });
            if (next.length === r.tiles.length) {
              const built = next.map((i) => r.tiles[i]).join(' ');
              if (built.toLowerCase() === r.target.toLowerCase()) {
                setRoundSolved(true);
                setRetryText('');
                audioService.playCelebrate();
                void audioService.speak(`Choo choo! Awesome sentence! ${built}`);
              } else {
                setMistakes((m) => m + 1);
                setRetryText('Almost! Tap Reset Train and try arranging the words again.');
                audioService.playTryAgain();
              }
            }
          };

          return (
            <>
              <MascotKiko
                accessoryId={profile.mascotAccessory}
                size="sm"
                speechText={r.prompt}
                hinglishText={r.hinglish}
                showHinglish={profile.hinglishSupport}
              />

              <div className="min-h-[80px] rounded-2xl bg-amber-50/50 border-2 border-dashed border-amber-300 p-4 flex flex-wrap items-center gap-2.5">
                <span className="text-2xl mr-1" aria-hidden="true">🚂</span>
                {selectedTiles.length === 0 ? (
                  <span className="text-sm font-medium text-slate-400">
                    Tap word cars below to connect the sentence train!
                  </span>
                ) : (
                  selectedTiles.map((tileIdx, i) => (
                    <button
                      key={`${tileIdx}-${i}`}
                      type="button"
                      onClick={() => handleTapTrainTile(tileIdx)}
                      className="min-h-[44px] px-4 rounded-xl bg-teal-600 text-white font-display font-bold text-base"
                    >
                      {r.tiles[tileIdx]}
                    </button>
                  ))
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {r.tiles.map((word, idx) => {
                  const used = selectedTiles.includes(idx);
                  return (
                    <button
                      key={`${word}-${idx}`}
                      type="button"
                      disabled={used}
                      onClick={() => handleTapTrainTile(idx)}
                      className={`min-h-[50px] px-5 rounded-2xl border-2 font-display font-bold text-base transition-all ${
                        used
                          ? 'border-slate-100 bg-slate-100 text-slate-300'
                          : 'border-slate-200 bg-white text-slate-900 hover:border-amber-400 hover:bg-amber-50'
                      }`}
                    >
                      {word}
                    </button>
                  );
                })}
              </div>

              {!roundSolved && selectedTiles.length > 0 && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTiles([]);
                      setRetryText('');
                    }}
                    className="min-h-[44px] px-4 rounded-xl bg-slate-100 text-slate-700 font-semibold text-sm flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reset Train</span>
                  </button>
                </div>
              )}
            </>
          );
        })()}

        {/* 5: STORY COMPLETION */}
        {gameId === 'story-completion' && (() => {
          const r = STORY_ENDINGS[round];
          return (
            <>
              <div className="text-center text-5xl">{r.scene}</div>
              <MascotKiko
                accessoryId={profile.mascotAccessory}
                size="sm"
                speechText={r.setup}
                hinglishText={r.hinglish}
                showHinglish={profile.hinglishSupport}
              />
              <div className="space-y-3">
                {r.options.map((opt) => {
                  const isCorrect = opt.label === r.correct;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        if (isCorrect) {
                          setRoundSolved(true);
                          setRetryText('');
                          audioService.playSuccess();
                          void audioService.speak(`Brilliant ending! ${opt.label}!`);
                        } else {
                          setMistakes((m) => m + 1);
                          setRetryText('Haha, that would be silly! Pick the ending that fits the story.');
                          audioService.playTryAgain();
                        }
                      }}
                      className={`w-full min-h-[60px] px-5 py-3.5 rounded-2xl border-2 text-left flex items-center gap-4 transition-colors ${
                        roundSolved && isCorrect
                          ? 'border-emerald-500 bg-emerald-50'
                          : 'border-slate-200 bg-white hover:border-teal-400'
                      }`}
                    >
                      <span className="text-3xl">{opt.emoji}</span>
                      <span className="font-semibold text-slate-900 text-sm sm:text-base">
                        ...{opt.label}.
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          );
        })()}

        {/* 8: POLITE CHAT QUEST */}
        {gameId === 'conversation-quest' && (() => {
          const r = CONVERSATION_ROUNDS[round];
          return (
            <>
              <div className="text-center text-5xl">{r.scene}</div>
              <MascotKiko
                accessoryId={profile.mascotAccessory}
                size="sm"
                speechText={r.prompt}
                hinglishText={r.hinglish}
                showHinglish={profile.hinglishSupport}
              />
              {!roundSolved && (
                <VoiceMicControl
                  promptToSpeak={r.prompt}
                  expectedPhrases={[r.correct]}
                  keywords={r.keywords}
                  openEnded
                  micEnabled={profile.micEnabled}
                  hinglishEnabled={profile.hinglishSupport}
                  visualFallbackOptions={r.options}
                  onSuccess={({ usedVoice, transcript }) => {
                    const isPolite =
                      usedVoice ||
                      transcript.toLowerCase().includes('thank') ||
                      transcript.toLowerCase().includes('please') ||
                      transcript.toLowerCase().includes('hello');
                    if (isPolite) {
                      if (usedVoice) setUsedVoiceAny(true);
                      setRoundSolved(true);
                      setRetryText('');
                    } else {
                      setMistakes((m) => m + 1);
                      setRetryText('Let us choose the kindest, most polite reply!');
                    }
                  }}
                />
              )}
            </>
          );
        })()}

        {/* 9: SOUND & RHYME HOP */}
        {gameId === 'rhyme-bounce' && (() => {
          const r = RHYME_ROUNDS[round];
          return (
            <>
              <div className="flex flex-col items-center gap-2 bg-sky-50 border border-sky-200 rounded-2xl p-5">
                <span className="text-5xl">{r.emoji}</span>
                <button
                  type="button"
                  onClick={() => void audioService.speak(r.word)}
                  className="font-display text-3xl font-extrabold text-slate-900 flex items-center gap-2"
                >
                  <span>{r.word}</span>
                  <Volume2 className="w-5 h-5 text-sky-600" />
                </button>
                <p className="text-sm text-slate-600">{r.prompt}</p>
              </div>

              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                {r.options.map((opt) => {
                  const isRight = opt.label === r.correct;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        if (isRight) {
                          setRoundSolved(true);
                          setRetryText('');
                          audioService.playSuccess();
                          void audioService.speak(`Yes! ${r.word} and ${opt.label} rhyme!`);
                        } else {
                          setMistakes((m) => m + 1);
                          setRetryText(`${r.word} and ${opt.label} sound different. Try another!`);
                          audioService.playTryAgain();
                        }
                      }}
                      className={`min-h-[124px] rounded-3xl border-2 p-4 flex flex-col items-center justify-center gap-2 transition-all ${
                        roundSolved && isRight
                          ? 'border-emerald-500 bg-emerald-50'
                          : 'border-slate-200 bg-white hover:border-sky-400'
                      }`}
                    >
                      <span className="text-4xl sm:text-5xl">{opt.emoji}</span>
                      <span className="font-display font-bold text-base text-slate-900">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          );
        })()}

        {/* 10: ACTION ECHO CHALLENGE */}
        {gameId === 'action-echo' && (() => {
          const r = ACTION_ROUNDS[round];
          return (
            <>
              <div className="flex flex-col items-center gap-3 bg-emerald-50/70 border border-emerald-200 rounded-3xl p-6 text-center">
                <span className="text-6xl animate-gentle-float">{r.emoji}</span>
                <p className="font-display text-xl font-bold text-slate-900">{r.prompt}</p>
                {profile.hinglishSupport && (
                  <p className="text-sm text-teal-800 font-medium">{r.hinglish}</p>
                )}
              </div>

              {!roundSolved && (
                <VoiceMicControl
                  promptToSpeak={r.prompt}
                  expectedPhrases={r.expected}
                  keywords={r.keywords}
                  openEnded
                  micEnabled={profile.micEnabled}
                  hinglishEnabled={profile.hinglishSupport}
                  visualFallbackOptions={r.visuals}
                  onSuccess={({ usedVoice }) => {
                    if (usedVoice) setUsedVoiceAny(true);
                    setRoundSolved(true);
                  }}
                />
              )}
            </>
          );
        })()}

        {retryText && !roundSolved && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm font-medium text-amber-950 text-center">
            {retryText}
          </div>
        )}

        {roundSolved && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-4">
            <span className="text-sm font-semibold text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              Superstar round complete!
            </span>
            <button
              type="button"
              onClick={handleNextOrFinish}
              className="min-h-[48px] px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <span>{round + 1 < totalRounds ? 'Next Round' : 'Collect Stars'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
