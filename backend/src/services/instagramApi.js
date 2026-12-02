const GRAPH_API_VERSION = 'v27.0';

// Make an authenticated Instagram API request
const makeInstagramRequest = async (endpoint, accessToken, params = {}, method = 'GET') => {
  if (!accessToken) {
    throw new Error('Instagram access token is missing.');
  }

  const url = new URL(`https://graph.facebook.com/${GRAPH_API_VERSION}/${endpoint}`);

  const requestOptions = {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  };

  if (method === 'GET') {
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.set(key, value);
    });
  } else {
    requestOptions.headers['Content-Type'] = 'application/x-www-form-urlencoded';

    requestOptions.body = new URLSearchParams(params);
  }

  const response = await fetch(url, requestOptions);
  const data = await response.json();

  if (!response.ok || data.error) {
    throw new Error(data.error?.message || 'Instagram API request failed.');
  }

  return data;
};

// Get Instagram profile
const getInstagramProfile = async (accountId, accessToken) => {
  if (!accountId) {
    throw new Error('Instagram account ID is missing.');
  }

  return makeInstagramRequest(accountId, accessToken, {
    fields: 'id,username,name,biography,website,followers_count,media_count'
  });
};

// Get Instagram media
const getInstagramMedia = async (accountId, accessToken) => {
  if (!accountId) {
    throw new Error('Instagram account ID is missing.');
  }

  return makeInstagramRequest(`${accountId}/media`, accessToken, {
    fields: 'id,caption,media_type,media_url,permalink,timestamp,thumbnail_url'
  });
};

// Wait for Instagram media container to finish processing (required for videos/reels)
const waitForMediaContainer = async (containerId, accessToken, maxWaitMs = 60000) => {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    const status = await getInstagramMediaStatus(containerId, accessToken);
    if (status.status_code === 'FINISHED') {
      return status;
    }
    if (status.status_code === 'ERROR' || status.status_code === 'EXPIRED') {
      throw new Error(`Instagram media processing failed (${status.status_code}).`);
    }
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  throw new Error('Instagram media processing timed out.');
};

// Create an Instagram media container (Image, Video Post, Reel, or Carousel item)
const createInstagramMedia = async (accountId, accessToken, optionsOrUrl, legacyCaption) => {
  if (!accountId) {
    throw new Error('Instagram account ID is missing.');
  }

  const opts =
    typeof optionsOrUrl === 'string'
      ? { mediaUrl: optionsOrUrl, caption: legacyCaption, mediaType: 'image', postType: 'POST' }
      : optionsOrUrl;

  const { mediaUrl, mediaType = 'image', caption, postType = 'POST', isCarouselItem = false } = opts;
  const isVideo = mediaType === 'video';

  const params = {};
  if (isVideo) {
    params.video_url = mediaUrl;
    // Meta Graph API requires REELS for standalone video posts; VIDEO is only for carousel items
    params.media_type = isCarouselItem ? 'VIDEO' : 'REELS';
  } else {
    params.image_url = mediaUrl;
  }

  if (isCarouselItem) {
    params.is_carousel_item = true;
  } else if (caption) {
    params.caption = caption;
  }

  return makeInstagramRequest(`${accountId}/media`, accessToken, params, 'POST');
};

// Create a Carousel container (2 to 10 items)
const createInstagramCarousel = async (accountId, accessToken, items, caption) => {
  if (!accountId) {
    throw new Error('Instagram account ID is missing.');
  }
  if (!Array.isArray(items) || items.length < 2 || items.length > 10) {
    throw new Error('Carousel posts require between 2 and 10 media items.');
  }

  const childIds = [];
  for (const item of items) {
    const child = await createInstagramMedia(accountId, accessToken, {
      mediaUrl: item.mediaUrl,
      mediaType: item.mediaType || 'image',
      postType: 'POST',
      isCarouselItem: true
    });
    if (item.mediaType === 'video') {
      await waitForMediaContainer(child.id, accessToken);
    }
    childIds.push(child.id);
  }

  return makeInstagramRequest(
    `${accountId}/media`,
    accessToken,
    {
      media_type: 'CAROUSEL',
      children: childIds.join(','),
      caption
    },
    'POST'
  );
};

// Publish a previously created media container
const publishInstagramMedia = async (accountId, accessToken, creationId) => {
  if (!accountId) {
    throw new Error('Instagram account ID is missing.');
  }

  return makeInstagramRequest(
    `${accountId}/media_publish`,
    accessToken,
    {
      creation_id: creationId
    },
    'POST'
  );
};

// Check Instagram media container status
const getInstagramMediaStatus = async (containerId, accessToken) => {
  return makeInstagramRequest(containerId, accessToken, {
    fields: 'id,status_code,status'
  });
};

module.exports = {
  getInstagramProfile,
  getInstagramMedia,
  createInstagramMedia,
  createInstagramCarousel,
  waitForMediaContainer,
  publishInstagramMedia,
  getInstagramMediaStatus
};
