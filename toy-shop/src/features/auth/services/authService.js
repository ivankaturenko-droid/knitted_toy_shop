import { API_BASE_PATH } from '../../../shared/constants/api.js';

const legacyAuthKeys = ['knitted-toy-token', 'knitted-toy-user'];

async function requestAuth(endpoint, { method = 'GET', body } = {}) {
  const response = await fetch(`${API_BASE_PATH}/auth/${endpoint}`, {
    method,
    credentials: 'include',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      result.message || 'Не вдалося виконати запит авторизації.'
    );
    error.status = response.status;
    throw error;
  }

  return result;
}

function readUserResponse(result) {
  const user = result?.data?.user;
  if (!user || typeof user !== 'object') {
    throw new Error('Сервер повернув некоректні дані користувача.');
  }
  return user;
}

export async function register(details) {
  const result = await requestAuth('register', {
    method: 'POST',
    body: details,
  });
  return readUserResponse(result);
}

export async function login(credentials) {
  const result = await requestAuth('login', {
    method: 'POST',
    body: credentials,
  });
  return readUserResponse(result);
}

export async function fetchCurrentUser() {
  try {
    const result = await requestAuth('me');
    return readUserResponse(result);
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

export async function logout() {
  return requestAuth('logout', { method: 'POST', body: {} });
}

export function removeLegacyAuthArtifacts() {
  try {
    legacyAuthKeys.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Storage may be unavailable; authentication itself uses the server session.
  }
}
