# Wordigo — Voice-First English Adventure for Kids (Ages 6–8)

Wordigo is a playful, privacy-first, voice-only English learning application built for children aged **6–8 years** with **natural Indian English (`en-IN`) audio**, contextual Hinglish scaffolding, 8 progressive storybook learning worlds, 48 everyday vocabulary items, speaking and listening studios, 10 interactive mini-games, mascot customization, offline persistence, and an adult-gated Parent Dashboard backed by Firebase.

## Architecture

- **`src/data/curriculum.ts`** — 8 progressive learning worlds (Everyday Words, Animals & Nature, Colors Shapes & Patterns, Food & Feelings, Family & Friends, Around Me, Actions & Sentences, Conversation Adventures), 48 vocabulary items, 12 lessons, 6 speaking prompts, 3 listening stories, 10 mini-games, 6 Kiko mascot accessories, and 6 achievement badges.
- **`src/services/audioService.ts`** — Natural Indian English (`en-IN`) Text-to-Speech voice selection with adjustable speech pace (`0.78x`–`1.02x`) and Web Audio API tactile chimes.
- **`src/services/speechService.ts`** — Real browser `SpeechRecognition` / `webkitSpeechRecognition` (`en-IN`) with timeout recovery, microphone permission handling, offline detection, and a forgiving Indian English phonetic evaluator.
- **`src/services/storageService.ts`** — Offline-first `localStorage` persistence, gentle non-punitive streak tracking, and badge calculations.
- **`src/services/firebase.ts`** & **`firestore.rules`** — Privacy-first Firebase Auth (Google Sign-In for parents) and Firestore cloud backup storing zero raw child recordings and zero child legal names.
- **`src/components/`** — Modular screens: Splash & Onboarding (zero child text input), Home Dashboard, Learning Map & Word Bank, Vocabulary Lesson Player, Speaking Practice Studio, Listening Practice Studio, 10-Game Mini-Game Engine, Rewards & Mascot Studio, and Adult-Gated Parent Dashboard.

## Child Safety & Permissions

- **Strict Voice & Visual Input**: No `<input>` or keyboard fields appear anywhere in child-facing screens.
- **Microphone Permission**: Requested transparently during onboarding with instant visual tap-card fallback if denied, paused by a parent, unsupported, or offline.
- **Zero Audio Storage**: Speech recognition runs live via the browser’s native Speech API; raw voice recordings are never saved locally or uploaded to Firebase.
- **Security Rules**: Deployed `firestore.rules` enforce owner-only access, verified parent email writes, strict field allowlists (`hasOnly`), bounded arrays, and immutable audit timestamps.
