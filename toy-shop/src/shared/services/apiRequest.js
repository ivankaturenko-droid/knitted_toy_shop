import { API_BASE_PATH } from '../constants/api.js';

export async function apiRequest(
  path,
  { onUnauthorized = false, ...options } = {}
) {
  const response = await fetch(`${API_BASE_PATH}${path}`, {
    credentials: 'include',
    ...options,
  });
  const result = await response.json().catch(() => ({}));

  if (response.status === 401 && onUnauthorized) {
    window.dispatchEvent(new Event('auth:session-expired'));
  }

  if (!response.ok) {
    const error = new Error(result.message || 'Не вдалося виконати запит.');
    error.status = response.status;
    throw error;
  }

  return result;
}

export function unwrapApiData(result) {
  return result?.data?.user ?? result?.data ?? result?.user ?? result;
}
