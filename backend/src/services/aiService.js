const AGENT_SERVICE_URL = process.env.AGENT_SERVICE_URL || ''; // Python FastAPI + LangGraph service
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const LLM_API_KEY = process.env.GROQ_API_KEY || process.env.LLM_API_KEY || '';
const LLM_BASE_URL = process.env.LLM_BASE_URL || 'https://api.groq.com/openai/v1';
const LLM_MODEL = process.env.LLM_MODEL || 'llama-3.3-70b-versatile';
const LLM_VISION_MODEL =
  process.env.LLM_VISION_MODEL || 'meta-llama/llama-4-scout-17b-16e-instruct';

async function callPythonAgent(endpoint, payload) {
  if (!AGENT_SERVICE_URL) return null;

  const response = await fetch(`${AGENT_SERVICE_URL}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Python Agent Service error: ${response.status} ${errText}`);
  }

  return response.json();
}

async function callGemini(systemPrompt, userPrompt, images = [], videos = [], jsonMode = false) {
  if (!GEMINI_API_KEY) return null;

  const parts = [{ text: `${systemPrompt}\n\n${userPrompt}` }];

  for (const imgUrl of images) {
    const match = /^data:([^;]+);base64,(.+)$/.exec(imgUrl);
    if (match) {
      parts.push({ inline_data: { mime_type: match[1], data: match[2] } });
    }
  }

  for (const vid of videos) {
    if (vid?.data) {
      parts.push({
        inline_data: {
          mime_type: vid.mimeType || 'video/mp4',
          data: vid.data
        }
      });
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 90000);

  try {
    const body = {
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 700,
        ...(jsonMode ? { responseMimeType: 'application/json' } : {})
      }
    };

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
        GEMINI_API_KEY
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini request failed (${response.status}): ${errText}`);
    }

    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function callLLM(systemPrompt, userPrompt, images = [], responseFormat = null) {
  const model = images.length > 0 ? LLM_VISION_MODEL : LLM_MODEL;
  const userContent =
    images.length > 0
      ? [
          { type: 'text', text: userPrompt },
          ...images.map((imgUrl) => ({
            type: 'image_url',
            image_url: { url: imgUrl }
          }))
        ]
      : userPrompt;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 55000);

  try {
    const requestBody = {
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent }
      ],
      temperature: 0.7,
      max_tokens: 400
    };

    if (responseFormat) {
      requestBody.response_format = responseFormat;
    }

    const response = await fetch(`${LLM_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${LLM_API_KEY}`
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`LLM request failed (${response.status}): ${errText}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content?.trim() || null;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function generateCaptionAndHashtags(topic, tone = 'friendly and authentic') {
  try {
    const result = await callLLM(
      'You are an Instagram social media assistant. Generate a natural, human-sounding caption and 5-8 relevant hashtags. Return JSON with keys "caption" and "hashtags".',
      `Topic/Context: ${topic}\nTone: ${tone}`
    );

    if (result) {
      try {
        return JSON.parse(result.replace(/```json|```/g, '').trim());
      } catch {
        return { caption: result, hashtags: '' };
      }
    }
  } catch (error) {
    console.warn('LLM caption generation unavailable, using fallback:', error.message);
  }

  return {
    caption: `${topic}`,
    hashtags: '#instagram #content #community'
  };
}

async function evaluateContentRelevance(postContext, preferences = {}) {
  const skipProb = preferences.skipProbability ?? 0.3;
  if (Math.random() < skipProb) {
    return {
      shouldInteract: false,
      action: 'skip',
      relevanceScore: 0,
      commentText: null,
      reason: 'Human-like random skip to avoid repetitive activity.'
    };
  }

  const result = await callLLM(
    'You evaluate whether an Instagram post is relevant to the user niches and write a short, genuine, non-spammy comment if appropriate. Return JSON: { "shouldInteract": boolean, "action": "like" | "comment" | "skip", "relevanceScore": number (0-1), "commentText": string|null, "reason": string }.',
    `Post: ${JSON.stringify(postContext)}\nUser Niches: ${JSON.stringify(
      preferences.targetNiches || []
    )}\nTone: ${preferences.tone || 'friendly'}`
  );

  if (result) {
    try {
      return JSON.parse(result.replace(/```json|```/g, '').trim());
    } catch {
      // Fallback below
    }
  }

  return {
    shouldInteract: false,
    action: 'skip',
    relevanceScore: 0,
    commentText: null,
    reason: 'LLM not configured; skipped safely.'
  };
}

async function draftPersonalizedMessage(followerProfile, preferences = {}, isFollowUp = false) {
  const instruction = isFollowUp
    ? 'Draft a polite, brief, non-pushy follow-up message (2-4 weeks after initial outreach). Max 2 sentences.'
    : 'Draft a unique, personalized first DM based on their public bio and interests. Sound like a real human, not a template.';

  const result = await callLLM(
    `You are an Instagram assistant. ${instruction}`,
    `Profile: ${JSON.stringify(followerProfile)}\nTone: ${
      preferences.tone || 'friendly and authentic'
    }`
  );

  return result || `Hi @${followerProfile.username}, thanks for connecting!`;
}

function explicitlyRequestsPublishing(message) {
  const asksForInstructions =
    /\b(?:how\s+(?:do|can|should|would)\s+i|(?:when|where|why|should|can|could|would)\s+i)\b[\s\S]{0,30}\b(?:post|publish|upload|share)\b/i;
  const directRequest =
    /\b(?:post|publish|upload|share)\s+(?:this|these|it|them|my|attached|selected|the attached|the selected|the media|the photo|the video|the reel)\b/i;
  const politeRequest =
    /\b(?:please|i want(?: you)? to|i'd like(?: you)? to|can you|could you|go ahead and|i need you to)\b[\s\S]{0,60}\b(?:post|publish|upload|share)\b/i;

  if (asksForInstructions.test(message)) {
    return false;
  }

  return directRequest.test(message) || politeRequest.test(message);
}

async function chatWithAgent(
  message,
  history = [],
  images = [],
  mediaSummary = '',
  requestedPostType = 'POST',
  videos = []
) {
  const historyText = history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
    .join('\n');

  const mediaNote = mediaSummary ? `\n[Attached Media: ${mediaSummary}]` : '';

  const prompt = historyText
    ? `${historyText}\nUser: ${message}${mediaNote}`
    : `${message}${mediaNote}`;

  const systemPrompt =
    'You are InstaGPT, a helpful Instagram AI assistant. Your backend securely handles Instagram authentication and publishing—NEVER say you lack access, credentials, or ability to publish. Never claim a post has already been published; when the user wants to publish attached media, output the proposed caption ONLY ONCE wrapped in [CAPTION] and [/CAPTION] tags (do not repeat it outside the tags), then ask: "Type NOW to publish immediately, or LATER to schedule it."';

  // Generate five structured caption options whenever the user requests captions
  const requestsCaptions =
    /\b(caption|captions|caption ideas|suggest captions|write captions|generate captions)\b/i.test(
      message
    );

  if (mediaSummary && requestsCaptions) {
    const captionPrompt = `
Analyze the attached Instagram media and generate exactly 5 distinct caption options.

Return valid JSON with exactly one key:
{
  "captions": [
    "Caption option 1",
    "Caption option 2",
    "Caption option 3",
    "Caption option 4",
    "Caption option 5"
  ]
}

Rules:
- Every array item must contain ONLY the actual Instagram caption.
- Do not include labels like "Option 1" inside captions.
- Make the five captions meaningfully different in style.
- Do not invent facts about the media.
- Preserve any specific wording or instructions from the user.
- Do not claim that anything has been posted.
- Do not add explanations outside the JSON.

Post type: ${requestedPostType}
Attached media: ${mediaSummary}

Conversation:
${prompt}
`;

    try {
      let result = null;

      // Prefer Gemini for image and video understanding
      if (GEMINI_API_KEY && (images.length > 0 || videos.length > 0)) {
        result = await callGemini(systemPrompt, captionPrompt, images, videos, true);
      }

      // Fall back to Groq if Gemini is unavailable
      if (!result && LLM_API_KEY) {
        result = await callLLM(systemPrompt, captionPrompt, images, { type: 'json_object' });
      }

      if (!result) {
        throw new Error('No AI model returned caption suggestions.');
      }

      const parsed = JSON.parse(result.replace(/```json|```/g, '').trim());

      if (
        !Array.isArray(parsed.captions) ||
        parsed.captions.length < 5 ||
        parsed.captions.slice(0, 5).some((item) => typeof item !== 'string' || !item.trim())
      ) {
        throw new Error('The AI returned invalid caption options.');
      }

      const captions = parsed.captions.slice(0, 5).map((item) => item.trim());

      const formattedOptions = captions
        .map((item, index) => `**Option ${index + 1}**\n${item}`)
        .join('\n\n');

      return {
        reply: `Here are 5 caption options based on your media:\n\n${formattedOptions}\n\nTell me which option you want to use, for example: **Go with option 3.**`,
        captionOptions: captions
      };
    } catch (error) {
      console.warn('Caption options generation failed:', error.message);

      return {
        reply:
          'I could not generate the five caption options. Your media has not been uploaded or published. Please try again.'
      };
    }
  }

  // Keep the existing LangGraph service for other conversations
  if (AGENT_SERVICE_URL) {
    try {
      const lgResult = await callPythonAgent('/agent/chat', {
        message,
        instagram_connected: true,
        permission_available: true,
        media_type: mediaSummary || null
      });

      if (lgResult?.reply) {
        return { reply: lgResult.reply };
      }
    } catch (lgErr) {
      console.warn('LangGraph service unavailable, falling back to Groq:', lgErr.message);
    }
  }

  try {
    // Videos/Reels: always use Gemini first; Text/Images: use Groq first
    const reply =
      GEMINI_API_KEY && videos.length > 0
        ? await callGemini(systemPrompt, prompt, images, videos)
        : await callLLM(systemPrompt, prompt, images);

    if (reply) {
      return {
        reply: reply.replace(
          /\b(posted|published|successfully uploaded|your post is now live)\b/gi,
          'ready for your review'
        )
      };
    }
  } catch (error) {
    console.warn('Groq chat unavailable, trying Gemini fallback:', error.message);
    if (GEMINI_API_KEY) {
      try {
        const geminiFallback = await callGemini(systemPrompt, prompt, images, videos);
        if (geminiFallback) {
          return {
            reply: geminiFallback.replace(
              /\b(posted|published|successfully uploaded|your post is now live)\b/gi,
              'ready for your review'
            )
          };
        }
      } catch (geminiErr) {
        console.warn('Gemini fallback also failed:', geminiErr.message);
      }
    }
  }

  return {
    reply: 'I am currently unavailable. Your media has not been published. Please try again.'
  };
}

async function parseScheduleDateTime(inputText, timezoneOffsetMinutes = 0) {
  try {
    const nowIso = new Date().toISOString();
    const raw = await callLLM(
      'You convert natural-language date/time phrases into an ISO 8601 UTC timestamp. Return JSON: {"iso": "YYYY-MM-DDTHH:mm:ss.sssZ"} or {"iso": null} if the input is not a valid date/time.',
      `Current UTC time: ${nowIso}\nUser timezone offset (minutes from UTC, e.g. +300 for UTC+5): ${-timezoneOffsetMinutes}\nUser input: "${inputText}"`,
      [],
      { type: 'json_object' }
    );
    if (raw) {
      const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
      if (parsed?.iso) {
        const d = new Date(parsed.iso);
        if (!Number.isNaN(d.getTime())) {
          return d.toISOString();
        }
      }
    }
  } catch (error) {
    console.warn('LLM date parsing failed:', error.message);
  }
  return null;
}

module.exports = {
  generateCaptionAndHashtags,
  evaluateContentRelevance,
  draftPersonalizedMessage,
  chatWithAgent,
  explicitlyRequestsPublishing,
  parseScheduleDateTime
};
