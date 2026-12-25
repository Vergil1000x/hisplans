const TIMEZONE = 'Asia/Jakarta'; // WIB (UTC+7, 1.5 hours ahead of IST)
const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const RECIPIENT_NAME = 'Theresia Fitri Ratna Cempaka';

// In-memory cache (warm serverless container backup alongside Vercel CDN cache)
const memoryCache = new Map();

function getJakartaDateInfo(now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = Object.fromEntries(
    formatter.formatToParts(now).map((p) => [p.type, p.value])
  );

  const hour = Number(parts.hour) % 24;
  const minute = Number(parts.minute);
  const second = Number(parts.second);
  const dateKey = `${parts.year}-${parts.month}-${parts.day}`;
  const isBirthday = parts.month === '12' && parts.day === '26';

  const displayDate = new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(now);

  // Seconds remaining until the next midnight in Asia/Jakarta
  const elapsedSeconds = hour * 3600 + minute * 60 + second;
  const secondsUntilMidnight = Math.max(60, Math.min(86400, 86400 - elapsedSeconds));

  return { dateKey, displayDate, isBirthday, secondsUntilMidnight };
}

async function fetchCapricornInspiration() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(
      'https://freehoroscopeapi.com/api/v1/get-horoscope/daily?sign=capricorn',
      {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      }
    );

    if (!res.ok) return null;
    const json = await res.json();
    const text =
      json?.data?.horoscope_data ||
      json?.data?.horoscope ||
      json?.data?.reading ||
      json?.data?.text ||
      json?.horoscope_data ||
      json?.horoscope ||
      null;

    return typeof text === 'string' && text.trim().length > 0 ? text.trim() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function safeParseJson(rawText) {
  if (!rawText) return null;
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed.message === 'string' && typeof parsed.verseText === 'string') {
      return {
        message: parsed.message.trim(),
        verseText: parsed.verseText.trim(),
        verseReference:
          typeof parsed.verseReference === 'string'
            ? parsed.verseReference.trim()
            : 'NIV',
        birthdayNote:
          typeof parsed.birthdayNote === 'string' && parsed.birthdayNote.trim().length > 0
            ? parsed.birthdayNote.trim()
            : null,
      };
    }
  } catch {
    return null;
  }
  return null;
}

async function callGemini({ apiKey, model, inspirationText, displayDate, isBirthday }) {
  const birthdayContext = isBirthday
    ? `Today (${displayDate}) is ${RECIPIENT_NAME}'s birthday! Include a short, genuinely warm 1-2 sentence birthday blessing in the "birthdayNote" field addressed to her by name, and let the daily reflection subtly echo gratitude, joy, and hope for her new year of life.`
    : `Today is ${displayDate}. Set "birthdayNote" to null.`;

  const prompt = [
    'You are writing a quiet, warm, encouraging daily Christian devotional note for one person.',
    inspirationText
      ? `Behind the scenes, draw loosely on the everyday life themes in this note (for example: patience, rest, relationships, courage, or focus) — reframe everything in a positive, uplifting, faith-centered way:`
      : 'Offer a gentle, uplifting message about peace, quiet confidence, and trusting God in today’s small steps.',
    inspirationText ? `"""${inspirationText}"""` : '',
    '',
    'CRITICAL RULES:',
    '- NEVER mention astrology, horoscopes, Capricorn, zodiac signs, stars, planets, fate, universe, energy, or divination.',
    '- Keep the tone sincere, gentle, grounded, and never preachy or overly dramatic.',
    '- The "message" field should be 2 to 4 warm, encouraging sentences written directly to "you".',
    '- Choose one real, accurate Bible verse in the NIV (New International Version) translation that naturally matches the theme of the message.',
    '- Put only the verse text inside "verseText" (without quotation marks).',
    '- Put the reference and translation inside "verseReference" (for example: "Jeremiah 29:11 (NIV)").',
    `- ${birthdayContext}`,
    '',
    'Return ONLY valid JSON matching this exact shape:',
    '{"message": "...", "verseText": "...", "verseReference": "...", "birthdayNote": null}',
  ]
    .filter(Boolean)
    .join('\n');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.75,
        maxOutputTokens: 500,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini API returned HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const parsed = safeParseJson(rawText);
  if (!parsed) {
    throw new Error('Could not parse structured JSON from Gemini response.');
  }
  return parsed;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
    });
  }

  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const { dateKey, displayDate, isBirthday, secondsUntilMidnight } = getJakartaDateInfo();

  // Set Edge CDN cache so all visitors share one generated message until midnight WIB
  res.setHeader(
    'Cache-Control',
    `public, s-maxage=${secondsUntilMidnight}, stale-while-revalidate=60`
  );

  // Fast in-memory hit for warm container
  if (memoryCache.has(dateKey)) {
    return res.status(200).json(memoryCache.get(dateKey));
  }

  try {
    const inspirationText = await fetchCapricornInspiration();
    const generated = await callGemini({
      apiKey,
      model,
      inspirationText,
      displayDate,
      isBirthday,
    });

    const payload = {
      date: dateKey,
      displayDate,
      isBirthday,
      recipientName: isBirthday ? RECIPIENT_NAME : null,
      birthdayNote: isBirthday
        ? generated.birthdayNote ||
          `May this new year bring you quiet joy, deep peace, and abundant grace, ${RECIPIENT_NAME}.`
        : null,
      message: generated.message,
      verseText: generated.verseText,
      verseReference: generated.verseReference,
    };

    // Keep only today's entry in memory
    memoryCache.clear();
    memoryCache.set(dateKey, payload);

    return res.status(200).json(payload);
  } catch (err) {
    console.error('[api/daily] Error:', err);
    // Avoid caching transient errors on the CDN
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({
      error: 'Unable to retrieve today’s note right now. Please try again in a moment.',
    });
  }
}
