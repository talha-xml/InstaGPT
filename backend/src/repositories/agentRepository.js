const pool = require('../config/database');

async function getOrCreateAgentConfig(userId) {
  const existing = await pool.query('SELECT * FROM agent_configs WHERE user_id = $1', [userId]);
  if (existing.rows.length > 0) {
    return existing.rows[0];
  }

  const inserted = await pool.query(
    `INSERT INTO agent_configs (user_id) VALUES ($1) RETURNING *`,
    [userId]
  );
  return inserted.rows[0];
}

async function updateAgentStatus(userId, status, instagramAccountId = null) {
  await getOrCreateAgentConfig(userId);
  const result = await pool.query(
    `UPDATE agent_configs
     SET status = $2,
         instagram_account_id = COALESCE($3, instagram_account_id),
         updated_at = NOW()
     WHERE user_id = $1
     RETURNING *`,
    [userId, status, instagramAccountId]
  );
  return result.rows[0];
}

async function updateAgentPreferences(userId, preferences) {
  await getOrCreateAgentConfig(userId);
  const result = await pool.query(
    `UPDATE agent_configs
     SET preferences = preferences || $2::jsonb,
         updated_at = NOW()
     WHERE user_id = $1
     RETURNING *`,
    [userId, JSON.stringify(preferences)]
  );
  return result.rows[0];
}

async function getAgentStats(userId) {
  const [published, interactions, followers, notifications] = await Promise.all([
    pool.query(
      `SELECT COUNT(*)::int AS count FROM scheduled_posts WHERE user_id = $1 AND status = 'published'`,
      [userId]
    ),
    pool.query(
      `SELECT COUNT(*)::int AS count FROM agent_interactions WHERE user_id = $1 AND action_type != 'skip'`,
      [userId]
    ),
    pool.query(
      `SELECT COUNT(*)::int AS count FROM follower_profiles WHERE user_id = $1`,
      [userId]
    ),
    pool.query(
      `SELECT COUNT(*)::int AS count FROM agent_notifications WHERE user_id = $1 AND is_read = FALSE`,
      [userId]
    )
  ]);

  return {
    publishedCount: published.rows[0].count,
    interactionsCount: interactions.rows[0].count,
    followersAnalyzedCount: followers.rows[0].count,
    unreadNotificationsCount: notifications.rows[0].count
  };
}

async function createScheduledPost({
  userId,
  instagramAccountId,
  mediaUrl,
  mediaType,
  caption,
  hashtags,
  scheduledFor
}) {
  const result = await pool.query(
    `INSERT INTO scheduled_posts (user_id, instagram_account_id, media_url, media_type, caption, hashtags, scheduled_for)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [userId, instagramAccountId, mediaUrl, mediaType || 'IMAGE', caption, hashtags || '', scheduledFor]
  );
  return result.rows[0];
}

async function getScheduledPosts(userId) {
  const result = await pool.query(
    `SELECT * FROM scheduled_posts WHERE user_id = $1 ORDER BY scheduled_for ASC`,
    [userId]
  );
  return result.rows;
}

async function createNotification(userId, title, message, type = 'info') {
  const result = await pool.query(
    `INSERT INTO agent_notifications (user_id, title, message, type)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [userId, title, message, type]
  );
  return result.rows[0];
}

async function getNotifications(userId, limit = 20) {
  const result = await pool.query(
    `SELECT * FROM agent_notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2`,
    [userId, limit]
  );
  return result.rows;
}

module.exports = {
  getOrCreateAgentConfig,
  updateAgentStatus,
  updateAgentPreferences,
  getAgentStats,
  createScheduledPost,
  getScheduledPosts,
  createNotification,
  getNotifications
};

