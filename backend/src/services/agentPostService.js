const fs = require('fs/promises');
const pool = require('../config/database');
const uploadToCloudinary = require('./cloudinary');
const { deleteFromCloudinary } = require('./cloudinary');
const {
  createInstagramMedia,
  createInstagramCarousel,
  waitForMediaContainer,
  publishInstagramMedia
} = require('./instagramApi');
const { decryptToken } = require('../utils/tokenEncryption');

const MAX_CAPTION_LENGTH = 2200;
const MAX_MEDIA_ITEMS = 10;

function createRequestError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function validateDraft({ caption, postType, mediaTypes }) {
  if (typeof caption !== 'string' || !caption.trim() || caption.length > MAX_CAPTION_LENGTH) {
    throw createRequestError(`Caption must be between 1 and ${MAX_CAPTION_LENGTH} characters.`);
  }

  if (postType !== 'POST' && postType !== 'REEL') {
    throw createRequestError('Post type must be POST or REEL.');
  }

  if (
    !Array.isArray(mediaTypes) ||
    mediaTypes.length < 1 ||
    mediaTypes.length > MAX_MEDIA_ITEMS ||
    mediaTypes.some((type) => type !== 'image' && type !== 'video')
  ) {
    throw createRequestError('Provide between 1 and 10 supported media items.');
  }

  if (postType === 'REEL' && (mediaTypes.length !== 1 || mediaTypes[0] !== 'video')) {
    throw createRequestError('A Reel requires exactly one video.');
  }
}

function validateUploadedMediaTypes(expectedTypes, files) {
  const uploadedTypes = files.map((file) =>
    file.mimetype.startsWith('video/') ? 'video' : 'image'
  );

  if (
    uploadedTypes.length !== expectedTypes.length ||
    uploadedTypes.some((type, index) => type !== expectedTypes[index])
  ) {
    throw createRequestError('The approved media does not match the reviewed draft.');
  }
}

async function createAgentPostDraft(userId, draft) {
  validateDraft(draft);

  const account = await pool.query(
    `SELECT id
     FROM instagram_accounts
     WHERE id = $1 AND user_id = $2 AND connection_status = 'connected'`,
    [draft.accountId, userId]
  );

  if (account.rowCount === 0) {
    throw createRequestError('Connected Instagram account not found.', 404);
  }

  const result = await pool.query(
    `INSERT INTO agent_post_drafts
       (user_id, instagram_account_id, caption, post_type, media_types)
     VALUES ($1, $2, $3, $4, $5::jsonb)
     RETURNING id, caption, post_type, media_types, status, expires_at`,
    [
      userId,
      draft.accountId,
      draft.caption.trim(),
      draft.postType,
      JSON.stringify(draft.mediaTypes)
    ]
  );

  return result.rows[0];
}

async function claimDraftForPublishing({ userId, draftId, caption, files }) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const result = await client.query(
      `SELECT d.id, d.instagram_account_id, d.caption, d.post_type, d.media_types,
              d.status, d.expires_at, d.published_media_id,
              a.instagram_user_id, a.access_token_encrypted, a.connection_status
       FROM agent_post_drafts d
       JOIN instagram_accounts a ON a.id = d.instagram_account_id
       WHERE d.id = $1 AND d.user_id = $2
       FOR UPDATE OF d`,
      [draftId, userId]
    );

    const draft = result.rows[0];

    if (!draft) {
      throw createRequestError('Post draft not found.', 404);
    }

    if (draft.status === 'published') {
      await client.query('COMMIT');
      return { ...draft, alreadyPublished: true };
    }

    if (draft.status === 'publishing') {
      throw createRequestError('This post is already being published. Wait before checking again.', 409);
    }

    if (draft.status !== 'pending_approval') {
      throw createRequestError('This post draft has already been used or is no longer awaiting approval.', 409);
    }

    if (new Date(draft.expires_at).getTime() <= Date.now()) {
      await client.query(
        `UPDATE agent_post_drafts SET status = 'expired' WHERE id = $1`,
        [draft.id]
      );
      await client.query('COMMIT');
      throw createRequestError('This post draft expired. Please prepare it again.', 410);
    }

    if (draft.connection_status !== 'connected') {
      throw createRequestError('The Instagram account is no longer connected.', 409);
    }

    validateDraft({
      caption,
      postType: draft.post_type,
      mediaTypes: draft.media_types
    });

    validateUploadedMediaTypes(draft.media_types, files);

    await client.query(
      `UPDATE agent_post_drafts
       SET caption = $3, status = 'publishing', approved_at = NOW()
       WHERE id = $1 AND user_id = $2 AND status = 'pending_approval'`,
      [draft.id, userId, caption.trim()]
    );
    await client.query('COMMIT');

    return {
      ...draft,
      caption: caption.trim()
    };
  } catch (error) {
    if (error.statusCode !== 410) {
      await client.query('ROLLBACK');
    }
    throw error;
  } finally {
    client.release();
  }
}

async function markDraftFailed(userId, draftId, error) {
  await pool.query(
    `UPDATE agent_post_drafts
     SET status = 'failed', error_message = $3
     WHERE id = $1 AND user_id = $2 AND status = 'publishing'`,
    [draftId, userId, String(error.message || error).slice(0, 1000)]
  );
}

async function publishApprovedAgentPost({ userId, draftId, caption, files }) {
  const draft = await claimDraftForPublishing({ userId, draftId, caption, files });
  if (draft.alreadyPublished) {
    return {
      mediaId: draft.published_media_id,
      postType: draft.post_type === 'POST' && draft.media_types.length > 1
        ? 'CAROUSEL'
        : draft.post_type
    };
  }

  const uploadedAssets = [];

  try {
    const accessToken = decryptToken(draft.access_token_encrypted);
    const items = [];

    for (const file of files) {
      const asset = await uploadToCloudinary(file.path);
      uploadedAssets.push(asset);
      items.push({
        mediaUrl: asset.mediaUrl,
        mediaType: asset.mediaType
      });
    }

    const isCarousel = draft.post_type === 'POST' && items.length > 1;
    const container = isCarousel
      ? await createInstagramCarousel(
          draft.instagram_user_id,
          accessToken,
          items,
          draft.caption
        )
      : await createInstagramMedia(draft.instagram_user_id, accessToken, {
          mediaUrl: items[0].mediaUrl,
          mediaType: items[0].mediaType,
          postType: draft.post_type,
          caption: draft.caption
        });

    if (draft.post_type === 'REEL' || isCarousel || items[0].mediaType === 'video') {
      await waitForMediaContainer(container.id, accessToken);
    }

    const published = await publishInstagramMedia(
      draft.instagram_user_id,
      accessToken,
      container.id
    );

    await pool.query(
      `UPDATE agent_post_drafts
       SET status = 'published', published_media_id = $3, error_message = NULL
       WHERE id = $1 AND user_id = $2 AND status = 'publishing'`,
      [draft.id, userId, published.id]
    );

    for (const asset of uploadedAssets) {
      try {
        await deleteFromCloudinary(asset.publicId, asset.mediaType);
      } catch (error) {
        console.warn('Cloudinary cleanup warning:', error.message);
      }
    }

    return {
      mediaId: published.id,
      postType: isCarousel ? 'CAROUSEL' : draft.post_type
    };
  } catch (error) {
    await markDraftFailed(userId, draft.id, error);
    throw error;
  }
}

async function cleanupUploadedFiles(files) {
  await Promise.all(
    files.map(async (file) => {
      try {
        await fs.unlink(file.path);
      } catch (error) {
        if (error.code !== 'ENOENT') {
          console.warn('Temporary media cleanup warning:', error.message);
        }
      }
    })
  );
}

module.exports = {
  createAgentPostDraft,
  publishApprovedAgentPost,
  cleanupUploadedFiles,
  validateDraft,
  validateUploadedMediaTypes
};
