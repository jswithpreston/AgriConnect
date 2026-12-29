import axios from 'axios';
import { useAuthStore } from '../stores/useAuthStore';
import { API_URL, USE_MOCKS } from '../config';

if (!__DEV__ && !USE_MOCKS && !API_URL.startsWith('https://')) {
  throw new Error('EXPO_PUBLIC_API_URL must use https in production builds');
}

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 30000,
});

// Attach JWT token to every request
apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// On 401 (expired/invalid token) log out; AppNavigator reacts to the store.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && useAuthStore.getState().token) {
      useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  }
);
