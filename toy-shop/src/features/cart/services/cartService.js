import {
  apiRequest,
  unwrapApiData,
} from '../../../shared/services/apiRequest.js';

async function requestCart(path, options) {
  const result = await apiRequest(path, { ...options, onUnauthorized: true });
  return unwrapApiData(result);
}

export async function getMyCart() {
  return requestCart('/cart', {});
}

export async function addCartItem(productId, quantity) {
  return requestCart('/cart/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId, quantity }),
  });
}

export async function mergeCart(mergeId, items) {
  return requestCart('/cart/merge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mergeId, items }),
  });
}

export async function setCartItemQuantity(productId, quantity) {
  return requestCart(`/cart/items/${encodeURIComponent(productId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity }),
  });
}

export async function removeCartItem(productId) {
  return requestCart(`/cart/items/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
  });
}

export async function clearMyCart() {
  return requestCart('/cart', { method: 'DELETE' });
}
