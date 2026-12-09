import {
  apiRequest,
  unwrapApiData,
} from '../../../shared/services/apiRequest.js';

async function requestAddresses(path, options) {
  const result = await apiRequest(path, { ...options, onUnauthorized: true });
  return unwrapApiData(result);
}

export async function getMyAddresses() {
  return requestAddresses('/addresses', {});
}

export async function createMyAddress(address) {
  return requestAddresses('/addresses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(address),
  });
}

export async function updateMyAddress(addressId, changes) {
  return requestAddresses(`/addresses/${encodeURIComponent(addressId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
  });
}

export async function deleteMyAddress(addressId) {
  return requestAddresses(`/addresses/${encodeURIComponent(addressId)}`, {
    method: 'DELETE',
  });
}
