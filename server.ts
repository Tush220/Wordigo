import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Single module-scope v1beta TTS client for gemini-3.8-* TTS models
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface VoiceServerConfig {
  prebuiltVoiceName: 'Kore' | 'Puck' | 'Zephyr' | 'Charon' | 'Fenrir';
  baseStyle: string;
}

const VOICE_MAP: Record<string, VoiceServerConfig> = {
  'aanya-warm': {
    prebuiltVoiceName: 'Kore',
    baseStyle:
      'Natural, modern, warm Indian English female teacher voice with crisp, gentle articulation for children aged 6 to 8. Do not exaggerate the accent.',
  },
  'kiko-bright': {
    prebuiltVoiceName: 'Puck',
    baseStyle:
      'Cheerful, friendly, encouraging Indian English companion voice for kids aged 6 to 8, bright and clear with natural modern Indian English pronunciation.',
  },
  'meera-gentle': {
    prebuiltVoiceName: 'Zephyr',
    baseStyle:
      'Soft, calm, soothing Indian English storyteller voice with clear diction and warm reassurance for young children. Never exaggerated.',
  },
  'rohan-mentor': {
    prebuiltVoiceName: 'Charon',
    baseStyle:
      'Warm, steady, supportive Indian English male guide voice with clear everyday pronunciation for children learning English. Never exaggerated.',
  },
  'kabir-story': {
    prebuiltVoiceName: 'Fenrir',
    baseStyle:
      'Expressive, lively, friendly Indian English adventure narrator voice that makes stories exciting and easy for 6 to 8 year olds to follow.',
  },
};

const STYLE_PRESET_MAP: Record<string, string> = {
  'natural-indian': 'Speak at a natural, relaxed, everyday conversational Indian English pace.',
  'playful-cheerful': 'Speak with joyful, upbeat warmth and encouraging smile in your voice.',
  'storyteller-warm': 'Speak with gentle picture-book storytelling expression and friendly rhythm.',
  'slow-clear':
    'Speak slightly slower with extra-clear syllable articulation so a 6-year-old learner catches every word easily.',
};

// Persistent disk cache + bounded in-memory LRU cache to minimize Gemini TTS quota usage
const CACHE_DIR = path.resolve(__dirname, '.tts-cache');
try {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
} catch {
  // Ignore if read-only filesystem
}

const MAX_CACHE_ITEMS = 200;
const wavCache = new Map<string, Buffer>();
const inFlight = new Map<string, Promise<Buffer>>();

function hashKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex').slice(0, 32);
}

function readCachedWav(key: string): Buffer | null {
  const mem = wavCache.get(key);
  if (mem) return mem;
  const filePath = path.join(CACHE_DIR, `${hashKey(key)}.wav`);
  try {
    if (fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      if (buf.length > 44) {
        setCachedWav(key, buf, false);
        return buf;
      }
    }
  } catch {
    // Cache miss
  }
  return null;
}

function setCachedWav(key: string, buf: Buffer, writeDisk = true) {
  if (wavCache.has(key)) {
    wavCache.delete(key);
  } else if (wavCache.size >= MAX_CACHE_ITEMS) {
    const oldestKey = wavCache.keys().next().value;
    if (oldestKey) wavCache.delete(oldestKey);
  }
  wavCache.set(key, buf);
  if (writeDisk) {
    const filePath = path.join(CACHE_DIR, `${hashKey(key)}.wav`);
    try {
      fs.writeFileSync(filePath, buf);
    } catch {
      // Ignore disk write issues
    }
  }
}

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota');
}

function isAuthError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID');
}

async function synthesizeWithModel(
  model: 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts',
  text: string,
  styleDirection: string,
  voiceName: VoiceServerConfig['prebuiltVoiceName']
): Promise<Buffer> {
  const response = await ttsAi.models.generateContent({
    model,
    contents: [
      {
        role: 'user',
        parts: [
          {
            text,
            speechMetadata: {
              style: styleDirection,
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName,
          },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    throw new Error('Speech model returned no audio data.');
  }
  return Buffer.from(base64Audio, 'base64');
}

// Track per-model cooldown when a model hits free-tier daily quota so we don't spam failed calls
const modelQuotaCooldownUntil = new Map<string, number>();

async function generateStudioWav(
  text: string,
  voiceConfig: VoiceServerConfig,
  styleDirection: string
): Promise<Buffer> {
  const models: ('gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts')[] = [
    'gemini-3.8-flash-lite-tts',
    'gemini-3.8-flash-tts',
  ];

  let lastErr: unknown = null;
  const now = Date.now();

  for (const model of models) {
    const cooldownUntil = modelQuotaCooldownUntil.get(model) ?? 0;
    if (cooldownUntil > now) {
      lastErr = new Error('RESOURCE_EXHAUSTED');
      continue;
    }

    try {
      return await synthesizeWithModel(model, text, styleDirection, voiceConfig.prebuiltVoiceName);
    } catch (err) {
      lastErr = err;
      if (isQuotaError(err)) {
        // Cool down this specific model for 60 seconds and try the secondary Gemini TTS model
        modelQuotaCooldownUntil.set(model, Date.now() + 60_000);
        continue;
      }
      throw err;
    }
  }

  throw lastErr || new Error('RESOURCE_EXHAUSTED');
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, ttsEngine: 'gemini-3.8-tts' });
  });

  app.post('/api/tts', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          code: 'NO_API_KEY',
          error: 'Please set GEMINI_API_KEY in Settings > Secrets to enable Indian English studio voices.',
        });
        return;
      }

      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      if (!rawText) {
        res.status(400).json({ code: 'INVALID_TEXT', error: 'Text is required for speech generation.' });
        return;
      }
      const text = rawText.slice(0, 600);

      const voiceId =
        typeof req.body?.voiceId === 'string' && VOICE_MAP[req.body.voiceId]
          ? req.body.voiceId
          : 'aanya-warm';
      const stylePreset =
        typeof req.body?.stylePreset === 'string' && STYLE_PRESET_MAP[req.body.stylePreset]
          ? req.body.stylePreset
          : 'natural-indian';

      const cacheKey = `${voiceId}|${stylePreset}|${text}`;
      const cached = readCachedWav(cacheKey);
      if (cached) {
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.send(cached);
        return;
      }

      const voiceConfig = VOICE_MAP[voiceId];
      const styleDirection = `${voiceConfig.baseStyle} ${STYLE_PRESET_MAP[stylePreset]}`;

      // Deduplicate concurrent requests for the exact same phrase
      let pending = inFlight.get(cacheKey);
      if (!pending) {
        pending = generateStudioWav(text, voiceConfig, styleDirection)
          .then((buf) => {
            setCachedWav(cacheKey, buf, true);
            return buf;
          })
          .finally(() => {
            inFlight.delete(cacheKey);
          });
        inFlight.set(cacheKey, pending);
      }

      const wavBuffer = await pending;
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(wavBuffer);
    } catch (err: unknown) {
      if (isQuotaError(err)) {
        res.status(429).json({
          code: 'QUOTA_EXHAUSTED',
          error:
            'Daily free-tier studio voice quota reached. Open Settings > Secrets and select a billing-enabled API key for unlimited natural Indian English voices.',
        });
        return;
      }
      if (isAuthError(err)) {
        res.status(403).json({
          code: 'API_KEY_INVALID',
          error:
            'Your Gemini API key could not access the studio voice model. Please check your key in Settings > Secrets.',
        });
        return;
      }
      const message = err instanceof Error ? err.message : 'Speech synthesis failed.';
      console.warn('TTS request failed:', message.slice(0, 200));
      res.status(500).json({
        code: 'TTS_FAILED',
        error: 'Could not generate studio voice right now. Please tap Listen again in a moment.',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Wordigo server listening on http://0.0.0.0:${PORT}`);
  });
}

void createServer();
