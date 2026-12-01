const pool = require('./database');

async function initAgentTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS agent_configs (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      instagram_account_id INTEGER REFERENCES instagram_accounts(id) ON DELETE SET NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'stopped',
      preferences JSONB NOT NULL DEFAULT '{
        "tone": "friendly and authentic",
        "targetNiches": [],
        "dailyLikeLimit": 15,
        "dailyCommentLimit": 5,
        "dailyDmLimit": 3,
        "skipProbability": 0.3,
        "allowOccasionalBreaks": true,
        "followUpDelayDays": 21,
        "maxFollowUps": 1
      }'::jsonb,
      break_until TIMESTAMP NULL,
      last_run_at TIMESTAMP NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
      UNIQUE(user_id)
    );

    CREATE TABLE IF NOT EXISTS scheduled_posts (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      instagram_account_id INTEGER NOT NULL REFERENCES instagram_accounts(id) ON DELETE CASCADE,
      media_url TEXT NOT NULL,
      media_type VARCHAR(20) NOT NULL DEFAULT 'IMAGE',
      caption TEXT NOT NULL,
      hashtags TEXT DEFAULT '',
      scheduled_for TIMESTAMP NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'scheduled',
      container_id TEXT NULL,
      published_media_id TEXT NULL,
      error_message TEXT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS agent_interactions (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      instagram_account_id INTEGER REFERENCES instagram_accounts(id) ON DELETE SET NULL,
      target_username VARCHAR(255),
      target_post_id VARCHAR(255),
      action_type VARCHAR(30) NOT NULL,
      content TEXT NULL,
      relevance_score NUMERIC(4,2) NULL,
      reason TEXT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS follower_profiles (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      instagram_account_id INTEGER REFERENCES instagram_accounts(id) ON DELETE SET NULL,
      username VARCHAR(255) NOT NULL,
      bio TEXT NULL,
      interests JSONB DEFAULT '[]'::jsonb,
      public_email VARCHAR(255) NULL,
      website_url TEXT NULL,
      dm_status VARCHAR(30) NOT NULL DEFAULT 'none',
      last_contacted_at TIMESTAMP NULL,
      followup_due_at TIMESTAMP NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      UNIQUE(user_id, username)
    );

    CREATE TABLE IF NOT EXISTS agent_notifications (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(255) NOT NULL,
      message TEXT NOT NULL,
      type VARCHAR(30) NOT NULL DEFAULT 'info',
      is_read BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);
}

module.exports = initAgentTables;

