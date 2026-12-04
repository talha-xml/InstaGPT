const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const {
  getOrCreateAgentConfig,
  updateAgentStatus,
  updateAgentPreferences,
  getAgentStats,
  createScheduledPost,
  getScheduledPosts,
  createNotification,
  getNotifications
} = require('../repositories/agentRepository');
const { findAccountsByUserId } = require('../repositories/instagramAccountRepository');
const {
  generateCaptionAndHashtags,
  chatWithAgent,
  parseScheduleDateTime
} = require('../services/aiService');
const upload = require('../services/mediaUpload');
const {
  createAgentPostDraft,
  publishApprovedAgentPost,
  cleanupUploadedFiles
} = require('../services/agentPostService');

const router = express.Router();

router.use(authMiddleware);

// Get agent config & overview stats
router.get('/status', async (req, res) => {
  try {
    const [config, stats] = await Promise.all([
      getOrCreateAgentConfig(req.user.id),
      getAgentStats(req.user.id)
    ]);

    res.json({
      status: 'success',
      agent: config,
      stats
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Start / Activate / Resume agent
const handleStartOrResume = async (req, res) => {
  try {
    const accounts = await findAccountsByUserId(req.user.id);
    const connected = accounts.find((a) => a.connection_status === 'connected');

    if (!connected) {
      return res.status(400).json({
        status: 'error',
        message: 'Connect an Instagram Professional account before activating the agent.'
      });
    }

    const agent = await updateAgentStatus(req.user.id, 'active', connected.id);
    await createNotification(
      req.user.id,
      'Agent Activated',
      `InstaGPT agent is now active for @${connected.username || connected.instagram_user_id}.`,
      'success'
    );

    res.json({ status: 'success', message: 'Agent activated.', agent });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

router.post('/start', handleStartOrResume);
router.post('/resume', handleStartOrResume);

// Pause agent
router.post('/pause', async (req, res) => {
  try {
    const agent = await updateAgentStatus(req.user.id, 'paused');
    await createNotification(req.user.id, 'Agent Paused', 'InstaGPT agent has been paused.', 'info');
    res.json({ status: 'success', message: 'Agent paused.', agent });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Stop agent
router.post('/stop', async (req, res) => {
  try {
    const agent = await updateAgentStatus(req.user.id, 'stopped');
    await createNotification(req.user.id, 'Agent Stopped', 'InstaGPT agent has been stopped.', 'info');
    res.json({ status: 'success', message: 'Agent stopped.', agent });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Update agent preferences
router.put('/preferences', async (req, res) => {
  try {
    const agent = await updateAgentPreferences(req.user.id, req.body || {});
    res.json({ status: 'success', message: 'Preferences updated.', agent });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Chat with InstaGPT LLM
router.post('/chat', async (req, res) => {
  try {
    const { message, history, images, mediaSummary, postType, videos } = req.body || {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ status: 'error', message: 'Message is required.' });
    }

    const reply = await chatWithAgent(
      message.trim(),
      Array.isArray(history) ? history : [],
      Array.isArray(images) ? images : [],
      typeof mediaSummary === 'string' ? mediaSummary : '',
      postType,
      Array.isArray(videos) ? videos : []
    );
    res.json({ status: 'success', ...reply });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Create a post draft without uploading media or publishing it.
router.post('/posts/drafts', async (req, res) => {
  try {
    const { accountId, caption, postType, mediaTypes } = req.body || {};
    if (!accountId || !caption || !postType || !Array.isArray(mediaTypes)) {
      return res.status(400).json({
        status: 'error',
        message: 'accountId, caption, postType, and mediaTypes are required.'
      });
    }

    const draft = await createAgentPostDraft(req.user.id, {
      accountId,
      caption,
      postType,
      mediaTypes
    });

    res.status(201).json({
      status: 'success',
      message: 'Post draft is ready for your review.',
      draft
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({ status: 'error', message: error.message });
  }
});

const receiveApprovedMedia = (req, res, next) => {
  upload.array('media', 10)(req, res, (error) => {
    if (error) {
      return res.status(400).json({ status: 'error', message: error.message });
    }
    next();
  });
};

// This authenticated endpoint is the only route that publishes agent-prepared posts.
router.post('/posts/drafts/:draftId/approve', receiveApprovedMedia, async (req, res) => {
  const files = Array.isArray(req.files) ? req.files : [];

  try {
    const draftId = Number(req.params.draftId);
    if (!Number.isSafeInteger(draftId) || draftId < 1) {
      return res.status(400).json({ status: 'error', message: 'Invalid post draft ID.' });
    }

    const result = await publishApprovedAgentPost({
      userId: req.user.id,
      draftId,
      caption: req.body.caption,
      files
    });

    res.json({
      status: 'success',
      message: 'Instagram post published successfully.',
      ...result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({ status: 'error', message: error.message });
  } finally {
    await cleanupUploadedFiles(files);
  }
});

// Generate caption and hashtags for user-prepared post
router.post('/caption', async (req, res) => {
  try {
    const { topic, tone } = req.body;
    if (!topic) {
      return res.status(400).json({ status: 'error', message: 'Topic or post description is required.' });
    }

    const generated = await generateCaptionAndHashtags(topic, tone);
    res.json({ status: 'success', ...generated });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Parse natural-language schedule date/time using LLM
router.post('/parse-schedule', async (req, res) => {
  try {
    const { text, timezoneOffsetMinutes = 0 } = req.body || {};
    if (!text || typeof text !== 'string') {
      return res.status(400).json({ status: 'error', message: 'Date/time text is required.' });
    }
    const iso = await parseScheduleDateTime(text.trim(), Number(timezoneOffsetMinutes) || 0);
    res.json({ status: 'success', iso });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Schedule a user-prepared post
router.post('/posts/schedule', async (req, res) => {
  try {
    const { accountId, mediaUrl, mediaType, caption, hashtags, scheduledFor } = req.body;

    if (!accountId || !mediaUrl || !caption || !scheduledFor) {
      return res.status(400).json({
        status: 'error',
        message: 'accountId, mediaUrl, caption, and scheduledFor are required.'
      });
    }

    const post = await createScheduledPost({
      userId: req.user.id,
      instagramAccountId: accountId,
      mediaUrl,
      mediaType,
      caption,
      hashtags,
      scheduledFor
    });

    res.status(201).json({ status: 'success', message: 'Post scheduled.', post });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// List scheduled posts
router.get('/posts', async (req, res) => {
  try {
    const posts = await getScheduledPosts(req.user.id);
    res.json({ status: 'success', posts });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// List notifications
router.get('/notifications', async (req, res) => {
  try {
    const notifications = await getNotifications(req.user.id);
    res.json({ status: 'success', notifications });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

module.exports = router;

