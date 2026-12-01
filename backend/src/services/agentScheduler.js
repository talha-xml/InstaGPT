const pool = require('../config/database');
const { decryptToken } = require('../utils/tokenEncryption');
const { createInstagramMedia, publishInstagramMedia } = require('./instagramApi');
const { createNotification } = require('../repositories/agentRepository');

let schedulerInterval = null;

async function processScheduledPosts() {
  const duePosts = await pool.query(
    `SELECT sp.*, ia.instagram_user_id, ia.access_token_encrypted
     FROM scheduled_posts sp
     JOIN instagram_accounts ia ON ia.id = sp.instagram_account_id
     WHERE sp.status = 'scheduled'
       AND sp.scheduled_for <= NOW()
       AND ia.connection_status = 'connected'
     LIMIT 5`
  );

  for (const post of duePosts.rows) {
    try {
      const accessToken = decryptToken(post.access_token_encrypted);
      const fullCaption = post.hashtags ? `${post.caption}\n\n${post.hashtags}` : post.caption;

      const container = await createInstagramMedia(
        post.instagram_user_id,
        accessToken,
        post.media_url,
        fullCaption
      );

      const published = await publishInstagramMedia(
        post.instagram_user_id,
        accessToken,
        container.id
      );

      await pool.query(
        `UPDATE scheduled_posts
         SET status = 'published', container_id = $2, published_media_id = $3
         WHERE id = $1`,
        [post.id, container.id, published.id]
      );

      await createNotification(
        post.user_id,
        'Scheduled Post Published',
        'Your scheduled Instagram post was published successfully.',
        'success'
      );
    } catch (error) {
      await pool.query(
        `UPDATE scheduled_posts SET status = 'failed', error_message = $2 WHERE id = $1`,
        [post.id, error.message]
      );

      await createNotification(
        post.user_id,
        'Scheduled Post Failed',
        `Could not publish scheduled post: ${error.message}`,
        'error'
      );
    }
  }
}

async function runAgentCycle() {
  try {
    await processScheduledPosts();

    // Update last_run_at for active agents not currently on a break
    await pool.query(
      `UPDATE agent_configs
       SET last_run_at = NOW()
       WHERE status = 'active'
         AND (break_until IS NULL OR break_until <= NOW())`
    );
  } catch (error) {
    console.error('Agent scheduler cycle error:', error.message);
  }
}

function startAgentScheduler(intervalMs = 60000) {
  if (schedulerInterval) return;
  schedulerInterval = setInterval(runAgentCycle, intervalMs);
  console.log('InstaGPT Agent Scheduler started.');
}

module.exports = {
  startAgentScheduler,
  runAgentCycle
};

