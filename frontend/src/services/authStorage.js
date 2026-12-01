import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'instagpt_auth_token';

// Save JWT securely
export async function saveToken(token) {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

// Retrieve saved JWT
export async function getToken() {
  return await SecureStore.getItemAsync(TOKEN_KEY);
}

// Remove JWT during logout
export async function removeToken() {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}
