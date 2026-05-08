const ENDPOINTS = {
  openrouter: 'https://openrouter.ai/api/v1/audio/transcriptions',
  groq: 'https://api.groq.com/openai/v1/audio/transcriptions',
};

// Known Whisper hallucinations on silence/near-silence (lowercase, trimmed, no trailing punctuation)
const SILENCE_HALLUCINATIONS = new Set([
  'merci',
  'merci.',
  'thanks',
  'thanks.',
  'thank you',
  'thank you.',
  'sous-titres',
  'sous-titres réalisés par la communauté d\'amara.org',
  'sous-titrage st 501',
  'sous-titrage sts',
  'you',
  'bye',
  'bye.',
  'au revoir',
  'au revoir.',
  'bonjour',
  'bonjour.',
  'ok',
  'ok.',
  '',
]);

function isSilenceHallucination(text) {
  if (!text) return true;
  const normalized = text.trim().toLowerCase();
  if (normalized.length === 0) return true;
  if (SILENCE_HALLUCINATIONS.has(normalized)) return true;
  // Also catch variations with extra punctuation like "Merci !" or "Merci..."
  const stripped = normalized.replace(/[\s.!?,…]+$/g, '');
  if (SILENCE_HALLUCINATIONS.has(stripped)) return true;
  // Catch "Sous-titres ..." variations
  if (normalized.startsWith('sous-titr')) return true;
  return false;
}

function stripWrappingQuotes(text) {
  const t = text.trim();
  // Guillemets droits: "texte"
  if (t.startsWith('"') && t.endsWith('"') && t.length > 2) {
    return t.slice(1, -1).trim();
  }
  // Guillemets courbes: \u201Ctexte\u201D
  if (t.startsWith('\u201C') && t.endsWith('\u201D') && t.length > 2) {
    return t.slice(1, -1).trim();
  }
  // Guillemets français: « texte »
  if (t.startsWith('«') && t.endsWith('»') && t.length > 2) {
    return t.replace(/^«\s*/, '').replace(/\s*»$/, '').trim();
  }
  return text;
}

async function transcribeAudio(audioBuffer) {
  if (!audioBuffer || audioBuffer.length === 0) {
    throw new Error('Buffer audio vide — aucun audio enregistré');
  }

  const provider = (process.env.STT_PROVIDER || 'openrouter').toLowerCase();

  let apiKey, apiUrl, model;

  if (provider === 'groq') {
    apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      const err = new Error('GROQ_API_KEY manquante dans .env');
      err.code = 'NO_API_KEY';
      throw err;
    }
    apiUrl = ENDPOINTS.groq;
    model = process.env.STT_MODEL || 'whisper-large-v3';
  } else {
    apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      const err = new Error('OPENROUTER_API_KEY manquante dans .env');
      err.code = 'NO_API_KEY';
      throw err;
    }
    apiUrl = ENDPOINTS.openrouter;
    model = process.env.STT_MODEL || 'openai/whisper-large-v3';
  }

  const language = process.env.STT_LANGUAGE || 'fr';

  console.log(`[STT] Provider: ${provider}, Model: ${model}, Language: ${language}, Audio: ${audioBuffer.length} bytes`);

  // Build multipart form data manually for Node.js fetch
  const boundary = '----TranscriptIA' + Date.now();
  const parts = [];

  // File part
  parts.push(
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="file"; filename="recording.webm"\r\n` +
    `Content-Type: audio/webm\r\n\r\n`
  );
  parts.push(audioBuffer);
  parts.push('\r\n');

  // Model part
  parts.push(
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="model"\r\n\r\n` +
    `${model}\r\n`
  );

  // Language part
  if (language && language !== 'auto') {
    parts.push(
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="language"\r\n\r\n` +
      `${language}\r\n`
    );
  }

  // Response format
  parts.push(
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="response_format"\r\n\r\n` +
    `json\r\n`
  );

  parts.push(`--${boundary}--\r\n`);

  // Combine parts into a single buffer
  const bodyParts = parts.map((part) =>
    typeof part === 'string' ? Buffer.from(part, 'utf-8') : part
  );
  const body = Buffer.concat(bodyParts);

  let response;
  try {
    response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
      },
      body,
    });
  } catch (fetchErr) {
    const err = new Error(`Erreur reseau: ${fetchErr.message}`);
    err.code = 'NETWORK_ERROR';
    throw err;
  }

  if (!response.ok) {
    const errorText = await response.text();
    const status = response.status;
    let code = 'API_ERROR';
    if (status === 401) code = 'INVALID_API_KEY';
    else if (status === 402) code = 'INSUFFICIENT_CREDITS';
    else if (status === 429) code = 'RATE_LIMIT';
    const err = new Error(`API ${provider} erreur ${status}: ${errorText}`);
    err.code = code;
    throw err;
  }

  const result = await response.json();
  const rawText = result.text || '';
  console.log(`[STT] Résultat brut: "${rawText}"`);

  if (isSilenceHallucination(rawText)) {
    console.log(`[STT] Hallucination de silence détectée ("${rawText}"), ignoré`);
    return '';
  }

  const cleanedText = stripWrappingQuotes(rawText);
  if (cleanedText !== rawText) {
    console.log(`[STT] Guillemets parasites retirés: "${rawText}" → "${cleanedText}"`);
  }
  return cleanedText;
}

module.exports = { transcribeAudio };
