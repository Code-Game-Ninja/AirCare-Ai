import { GoogleGenAI } from '@google/genai';

/**
 * Server-side Gemini client initialization following @google/genai guidelines.
 * Never import or call from client components.
 */
export function getServerGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length < 8) {
    return null;
  }

  return new GoogleGenAI({
    apiKey,
  });
}

export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
export const FALLBACK_GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-4-hydrogen'] as const;
