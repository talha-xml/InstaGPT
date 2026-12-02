const AGENT_SERVICE_URL = process.env.AGENT_SERVICE_URL || ''; // Python FastAPI + LangGraph service
const LLM_API_KEY = process.env.LLM_API_KEY || 'ollama';
const LLM_BASE_URL = process.env.LLM_BASE_URL || 'http://localhost:11434/v1';
const LLM_MODEL = process.env.LLM_MODEL || 'qwen2.5:0.5b';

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

async function callLLM(systemPrompt, userPrompt) {
  const response = await fetch(`${LLM_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${LLM_API_KEY}`
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`LLM request failed: ${response.status} ${errText}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content?.trim() || null;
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

module.exports = {
  generateCaptionAndHashtags,
  evaluateContentRelevance,
  draftPersonalizedMessage
};
