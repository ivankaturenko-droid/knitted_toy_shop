import {
  apiRequest,
  unwrapApiData,
} from '../../../shared/services/apiRequest.js';

export async function getMyProfile() {
  const result = await apiRequest('/users/me', { onUnauthorized: true });
  return unwrapApiData(result);
}

export async function updateMyProfile(profile) {
  const result = await apiRequest('/users/me', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
    onUnauthorized: true,
  });
  return unwrapApiData(result);
}

export function changeMyPassword(passwords) {
  return apiRequest('/users/me/password', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(passwords),
    onUnauthorized: true,
  });
}
