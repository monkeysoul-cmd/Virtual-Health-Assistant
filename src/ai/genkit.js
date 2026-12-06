import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

export const ai = genkit({
  plugins: [googleAI()],
  model: 'googleai/gemini-2.5-flash',
});

function sanitizeApiKey(apiKey) {
  if (typeof apiKey !== 'string') return '';
  const trimmed = apiKey.trim();
  if (trimmed.length < 10 || trimmed.length > 256 || /[\s\r\n]/.test(trimmed)) {
    return '';
  }
  return trimmed;
}

export function getGenkitInstance(apiKey) {
  const cleanKey = sanitizeApiKey(apiKey);
  return genkit({
    plugins: [googleAI(cleanKey ? { apiKey: cleanKey } : {})],
    model: 'googleai/gemini-2.5-flash',
  });
}
