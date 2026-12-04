import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';

function getApiBaseUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  const hostUri = Constants.expoConfig?.hostUri || Constants.manifest2?.extra?.expoGo?.debuggerHost;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    return `http://${host}:5000`;
  }

  return Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';
}

const API_BASE_URL = getApiBaseUrl();
const REQUEST_TIMEOUT_MS = 10000;

// Reusable API request handler
async function apiRequest(endpoint, options = {}, token = null, timeoutMs = REQUEST_TIMEOUT_MS) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || `Request failed (${response.status}).`);
    }

    return data;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(`Request timed out. Could not reach server at ${API_BASE_URL}`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

// Register an InstaGPT user
export async function registerUser(name, email, password) {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password })
  });
}

// Login to InstaGPT
export async function loginUser(email, password) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
}

// Get currently authenticated user
export async function getCurrentUser(token) {
  return apiRequest('/api/auth/me', {}, token);
}

// Delete InstaGPT account
export async function deleteAccount(token, password) {
  return apiRequest(
    '/api/auth/account',
    {
      method: 'DELETE',
      body: JSON.stringify({ password })
    },
    token
  );
}

// Check backend connection
export async function checkBackend() {
  return apiRequest('/');
}

// Open Instagram browser
export async function openInstagramBrowser(token) {
  return apiRequest(
    '/api/instagram/browser/start',
    {
      method: 'POST'
    },
    token
  );
}

// Close Instagram browser
export async function closeInstagramBrowser(token) {
  return apiRequest(
    '/api/instagram/browser/close',
    {
      method: 'POST'
    },
    token
  );
}

// Start Instagram OAuth
export async function startInstagramOAuth(token) {
  const returnUrl = Linking.createURL('instagram-connected');
  console.log('Instagram OAuth Return URL:', returnUrl);
  return apiRequest(
    `/api/instagram/oauth/start?returnUrl=${encodeURIComponent(returnUrl)}`,
    {
      method: 'GET'
    },
    token
  );
}

// Get connected Instagram accounts
export async function getInstagramAccounts(token) {
  return apiRequest('/api/instagram/accounts', {}, token);
}

// Get AI Agent status & stats
export async function getAgentStatus(token) {
  return apiRequest('/api/agent/status', {}, token);
}

// Start / Activate AI Agent
export async function startAgent(token) {
  return apiRequest('/api/agent/start', { method: 'POST' }, token);
}

// Pause AI Agent
export async function pauseAgent(token) {
  return apiRequest('/api/agent/pause', { method: 'POST' }, token);
}

// Stop AI Agent
export async function stopAgent(token) {
  return apiRequest('/api/agent/stop', { method: 'POST' }, token);
}

// Parse natural-language schedule date/time via LLM
export async function parseScheduleDateTime(token, text) {
  return apiRequest(
    '/api/agent/parse-schedule',
    {
      method: 'POST',
      body: JSON.stringify({
        text,
        timezoneOffsetMinutes: new Date().getTimezoneOffset()
      })
    },
    token,
    30000
  );
}

// Schedule a post for future publishing
export async function schedulePost(token, payload) {
  return apiRequest(
    '/api/agent/posts/schedule',
    {
      method: 'POST',
      body: JSON.stringify(payload)
    },
    token
  );
}

// Disconnect Instagram account
export async function disconnectInstagram(token, accountId = null) {
  return apiRequest(
    '/api/instagram/disconnect',
    {
      method: 'POST',
      body: JSON.stringify({ accountId })
    },
    token
  );
}

// Upload media (image/video) to Cloudinary via backend
export async function uploadMedia(token, mediaAsset) {
  const formData = new FormData();
  const uri = mediaAsset.uri;
  const filename = mediaAsset.fileName || uri.split('/').pop() || 'upload.jpg';
  const match = /\.(\w+)$/.exec(filename);
  const ext = match ? match[1].toLowerCase() : 'jpg';
  const mimeType =
    mediaAsset.mimeType ||
    (mediaAsset.type === 'video' ? `video/${ext}` : `image/${ext === 'jpg' ? 'jpeg' : ext}`);

  formData.append('media', {
    uri,
    name: filename,
    type: mimeType
  });

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE_URL}/api/media/upload`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.timeout = 30000;

    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        data = {};
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
      } else {
        reject(new Error(data.details || data.message || `Media upload failed (${xhr.status}).`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading media.'));
    };

    xhr.ontimeout = () => {
      reject(new Error('Media upload timed out. Please try a smaller file or check your connection.'));
    };

    xhr.send(formData);
  });
}

// Chat with InstaGPT LLM (supports attached images & videos)
export async function chatWithAgent(
  token,
  message,
  history = [],
  images = [],
  mediaSummary = '',
  postType = 'POST',
  videos = []
) {
  return apiRequest(
    '/api/agent/chat',
    {
      method: 'POST',
      body: JSON.stringify({ message, history, images, mediaSummary, postType, videos })
    },
    token,
    90000
  );
}

export async function createAgentPostDraft(token, draft) {
  return apiRequest(
    '/api/agent/posts/drafts',
    {
      method: 'POST',
      body: JSON.stringify(draft)
    },
    token
  );
}

export async function approveAgentPostDraft(token, draftId, caption, media) {
  const formData = new FormData();
  formData.append('caption', caption);

  media.forEach((asset) => {
    const uri = asset.uri;
    const filename = asset.fileName || uri.split('/').pop() || 'upload.jpg';
    const extension = /\.(\w+)$/.exec(filename)?.[1]?.toLowerCase() || 'jpg';
    const contentType =
      asset.mimeType ||
      (asset.type === 'video' ? `video/${extension}` : `image/${extension === 'jpg' ? 'jpeg' : extension}`);

    formData.append('media', {
      uri,
      name: filename,
      type: contentType
    });
  });

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE_URL}/api/agent/posts/drafts/${draftId}/approve`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.timeout = 240000;

    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        data = {};
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
      } else {
        reject(new Error(data.message || `Post approval failed (${xhr.status}).`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while publishing the approved post.'));
    xhr.ontimeout = () => reject(new Error('Publishing timed out. Check your post status before retrying.'));
    xhr.send(formData);
  });
}

// Generate caption and hashtags using AI
export async function generateCaption(token, topic, tone = 'friendly and authentic') {
  return apiRequest(
    '/api/agent/caption',
    {
      method: 'POST',
      body: JSON.stringify({ topic, tone })
    },
    token,
    60000
  );
}

// Create Instagram media container (Single Image/Video, Reel, or Carousel)
export async function createInstagramMediaContainer(token, accountId, payload) {
  return apiRequest(
    '/api/instagram/media/container',
    {
      method: 'POST',
      body: JSON.stringify({ accountId, ...payload })
    },
    token,
    90000
  );
}

// Publish Instagram media container
export async function publishInstagramMedia(token, accountId, containerId, options = {}) {
  return apiRequest(
    '/api/instagram/media/publish',
    {
      method: 'POST',
      body: JSON.stringify({ accountId, containerId, ...options })
    },
    token,
    90000
  );
}
