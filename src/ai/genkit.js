import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

export const ai = genkit({
  plugins: [googleAI()],
  model: 'googleai/gemini-2.5-flash',
});

export function isValidUserApiKey(apiKey) {
  if (typeof apiKey !== 'string') return false;
  const trimmed = apiKey.trim();
  return trimmed.length >= 10 && trimmed.length <= 256 && !/[\x00-\x1F\x7F\s]/.test(trimmed);
}

function sanitizeApiKey(apiKey) {
  return isValidUserApiKey(apiKey) ? apiKey.trim() : '';
}

export function getGenkitInstance(apiKey) {
  const cleanKey = sanitizeApiKey(apiKey);
  if (!cleanKey) {
    return ai;
  }
  return genkit({
    plugins: [googleAI({ apiKey: cleanKey })],
    model: 'googleai/gemini-2.5-flash',
  });
}
