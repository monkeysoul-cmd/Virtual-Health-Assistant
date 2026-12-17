/**
 * Google Gemini AI Service
 * Communicates with Google Generative AI API using native fetch.
 * Supports structured JSON responses, temperature control, and timeout management.
 */

const config = require('../config');

class AiService {
  constructor() {
    this.defaultApiKey = config.gemini.apiKey;
    this.defaultModel = config.gemini.model;
    this.baseUrl = config.gemini.baseUrl;
  }

  /**
   * Resolve which API key to use for a request; reject malformed explicit keys
   * @param {string} [providedApiKey]
   * @returns {string}
   */
  resolveApiKey(providedApiKey) {
    if (providedApiKey !== undefined && providedApiKey !== null && providedApiKey !== '') {
      if (typeof providedApiKey !== 'string') {
        const err = new Error('Invalid Gemini API key format.');
        err.statusCode = 400;
        err.code = 'INVALID_API_KEY';
        throw err;
      }
      const trimmed = providedApiKey.trim();
      if (trimmed.length > 0) {
        if (trimmed.length < 10 || trimmed.length > 256 || /[\x00-\x1F\x7F\s]/.test(trimmed)) {
          const err = new Error('Invalid Gemini API key format.');
          err.statusCode = 400;
          err.code = 'INVALID_API_KEY';
          throw err;
        }
        return trimmed;
      }
    }
    return this.defaultApiKey;
  }

  sanitizeModelName(model) {
    if (typeof model === 'string' && model.length <= 64 && !model.includes('..') && /^[a-zA-Z0-9._-]+$/.test(model)) {
      return model;
    }
    return this.defaultModel;
  }

  /**
   * Generates content from Google Gemini
   * @param {object} options
   * @param {string} options.prompt - Prompt text
   * @param {string} [options.systemInstruction] - Optional system instruction
   * @param {boolean} [options.jsonMode=false] - Request JSON response
   * @param {string} [options.apiKey] - Override API key
   * @param {string} [options.model] - Override model name
   * @param {number} [options.temperature=0.2]
   * @param {number} [options.timeoutMs=15000]
   * @returns {Promise<string>}
   */
  async generateContent({
    prompt,
    systemInstruction,
    jsonMode = false,
    apiKey,
    model = this.defaultModel,
    temperature = 0.2,
    timeoutMs = 15000
  }) {
    const key = this.resolveApiKey(apiKey);
    if (!key) {
      throw new Error('MISSING_API_KEY: No Gemini API key provided or configured.');
    }

    const safeModel = this.sanitizeModelName(model);
    const endpoint = `${this.baseUrl}/${safeModel}:generateContent`;

    const body = {
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }]
        }
      ],
      generationConfig: {
        temperature,
        maxOutputTokens: 4096,
        responseMimeType: jsonMode ? 'application/json' : 'text/plain'
      }
    };

    if (systemInstruction) {
      body.systemInstruction = {
        parts: [{ text: systemInstruction }]
      };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key
        },
        body: JSON.stringify(body),
        signal: controller.signal
      });

      clearTimeout(timeout);

      if (!response.ok) {
        const errorText = (await response.text()).slice(0, 2000);
        let errorJson;
        try {
          errorJson = JSON.parse(errorText);
        } catch {
          errorJson = { message: errorText };
        }
        const rawMsg = errorJson?.error?.message || `HTTP ${response.status}: ${response.statusText}`;
        const safeMsg = String(rawMsg)
          .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_API_KEY]')
          .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]')
          .slice(0, 300);
        console.warn(`[AI Service] Gemini API returned error: ${safeMsg}`);
        throw new Error(safeMsg);
      }

      const data = await response.json();
      const candidate = data.candidates?.[0];

      if (!candidate || !candidate.content?.parts?.[0]?.text) {
        throw new Error('Gemini API returned an empty candidate list.');
      }

      const text = candidate.content.parts[0].text;
      return text;
    } catch (err) {
      clearTimeout(timeout);
      if (err.name === 'AbortError') {
        throw new Error('Gemini API request timed out.');
      }
      throw err;
    }
  }

  /**
   * Generates and parses structured JSON from Gemini
   * @param {object} options
   * @returns {Promise<any>}
   */
  async generateJson(options) {
    const raw = await this.generateContent({ ...options, jsonMode: true });
    try {
      return JSON.parse(raw);
    } catch (parseErr) {
      // Linear-time bounded brace/bracket extraction (avoids backtracking regexes)
      const objStart = raw.indexOf('{');
      const objEnd = raw.lastIndexOf('}');
      if (objStart !== -1 && objEnd > objStart) {
        return JSON.parse(raw.slice(objStart, objEnd + 1));
      }
      const arrStart = raw.indexOf('[');
      const arrEnd = raw.lastIndexOf(']');
      if (arrStart !== -1 && arrEnd > arrStart) {
        return JSON.parse(raw.slice(arrStart, arrEnd + 1));
      }
      throw new Error(`Failed to parse AI JSON response: ${parseErr.message}`);
    }
  }
}

module.exports = new AiService();
