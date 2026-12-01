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
async function apiRequest(endpoint, options = {}, token = null) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong.');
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
