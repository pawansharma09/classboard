import crypto from 'node:crypto';

const MODELS = {
  fast: 'gemini-3.5-flash-lite',
  smart: 'gemini-4-hydrogen',
  deep: 'gemini-helium',
};

const SYSTEM_PROMPTS = {
  solve:
    'You are a friendly, clear classroom teacher. Solve or explain the provided problem step by step using clean plain formatting, numbered steps, and a clear Final Answer line. Keep explanations encouraging and easy for students to follow.',
  quiz:
    'You are an experienced educator. Generate exactly 5 multiple-choice questions (A, B, C, D) based on the provided board content. Put a clean "Answer Key" section at the very end with brief 1-line explanations.',
  summarize:
    'Summarize the provided lesson notes into concise, crystal-clear bullet points (5–8 bullets max) with a short one-line headline suitable for pasting onto a classroom whiteboard note card.',
  format:
    'Clean up and reorganize the rough notes below into clear headings and crisp bullet points without losing any key facts, formulas, or examples.',
  chat:
    'You are a helpful classroom teaching assistant embedded in ClassBoard. Answer the teacher’s question clearly, concisely, and accurately, using the provided board text as context when relevant.',
};

function getValidCodes() {
  const raw = process.env.PRO_ACCESS_CODES || '';
  return raw
    .split(',')
    .map((c) => c.trim().toLowerCase())
    .filter(Boolean);
}

function isCodeValid(candidate) {
  if (!candidate || typeof candidate !== 'string') return false;
  const normalized = candidate.trim().toLowerCase();
  if (!normalized) return false;
  const validCodes = getValidCodes();
  const candBuf = Buffer.from(normalized, 'utf8');

  for (const valid of validCodes) {
    const validBuf = Buffer.from(valid, 'utf8');
    if (candBuf.length === validBuf.length && crypto.timingSafeEqual(candBuf, validBuf)) {
      return true;
    }
  }
  return false;
}

function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  if (typeof req.body === 'string') {
    try {
      return Promise.resolve(JSON.parse(req.body));
    } catch {
      return Promise.resolve({});
    }
  }
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 100_000) req.destroy();
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Please use a standard request to talk to the AI Helper.' });
    return;
  }

  const body = await readJsonBody(req);
  const action = body.action || 'generate';

  // Action 1: Validate a Pro Access Code strictly on the server
  if (action === 'verify-code') {
    const codesConfigured = getValidCodes().length > 0;
    if (!codesConfigured) {
      res.status(200).json({
        valid: false,
        message: 'Pro access codes are not configured yet on this deployment.',
      });
      return;
    }
    const valid = isCodeValid(body.accessCode);
    res.status(200).json({
      valid,
      message: valid ? 'Pro access unlocked!' : 'That access code was not recognized. Please check and try again.',
    });
    return;
  }

  // Action 2: Generate AI teaching response
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'The AI Helper is not connected yet. Please add your Gemini key in deployment settings.',
    });
    return;
  }

  const requestedTier = body.tier === 'smart' || body.tier === 'deep' ? body.tier : 'fast';
  const hasPro = isCodeValid(body.accessCode);

  // Enforce Pro-only model tiers server-side
  if ((requestedTier === 'smart' || requestedTier === 'deep') && !hasPro) {
    res.status(403).json({
      error: 'Upgrade to Pro to unlock Smart and Deep thinking modes.',
      requirePro: true,
    });
    return;
  }

  const modelId = MODELS[requestedTier] || MODELS.fast;
  const mode = typeof body.mode === 'string' && SYSTEM_PROMPTS[body.mode] ? body.mode : 'chat';
  const boardContext = typeof body.boardContext === 'string' ? body.boardContext.slice(0, 12_000) : '';
  const userPrompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 4_000) : '';

  if (!boardContext.trim() && !userPrompt) {
    res.status(400).json({
      error: 'Add some text or a question on the board (or type a prompt) first.',
    });
    return;
  }

  const parts = [];
  if (boardContext.trim()) {
    parts.push(`Current board content:\n${boardContext.trim()}`);
  }
  if (userPrompt) {
    parts.push(`Teacher request:\n${userPrompt}`);
  } else {
    parts.push('Please help with the current board content using the requested teaching task.');
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelId
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_PROMPTS[mode] }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: parts.join('\n\n') }],
          },
        ],
        generationConfig: {
          temperature: mode === 'quiz' ? 0.65 : mode === 'solve' ? 0.3 : 0.5,
          maxOutputTokens: mode === 'quiz' ? 1400 : 1100,
        },
      }),
    });

    if (!upstream.ok) {
      res.status(502).json({
        error: 'The AI Helper could not respond just now. Please try again in a moment.',
      });
      return;
    }

    const data = await upstream.json();
    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => (typeof p.text === 'string' ? p.text : ''))
        .join('')
        .trim() || '';

    if (!text) {
      res.status(502).json({
        error: 'No answer was returned. Try rephrasing your question slightly.',
      });
      return;
    }

    res.status(200).json({
      text,
      tier: requestedTier,
      isPro: hasPro,
    });
  } catch {
    res.status(502).json({
      error: 'Could not reach the AI Helper right now. Please check your connection and retry.',
    });
  }
}
