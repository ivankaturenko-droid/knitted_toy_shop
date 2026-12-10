import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  addItem,
  getCartItemCount,
  getCartTotal,
  updateQuantity,
} from '../cartUtils.js';
import {
  addCartItem,
  clearMyCart,
  getMyCart,
  mergeCart,
  removeCartItem,
  setCartItemQuantity,
} from '../services/cartService.js';
import { useAuth } from '../../auth/hooks/useAuth.js';

const CartContext = createContext(null);
const STORAGE_KEY = 'knitted-toy-carts-by-user';
const LEGACY_STORAGE_KEY = 'knitted-toy-cart';
const MERGE_KEY_PREFIX = 'knitted-toy-cart-merge-';
const mutationVersions = new Map();

function isCartMap(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readLocalCarts() {
  const savedCarts = localStorage.getItem(STORAGE_KEY);
  if (savedCarts !== null) {
    const parsed = JSON.parse(savedCarts);
    if (!isCartMap(parsed)) {
      throw new Error('Локальні дані кошика мають некоректний формат.');
    }
    return parsed;
  }

  const legacyCart = JSON.parse(
    localStorage.getItem(LEGACY_STORAGE_KEY) || '[]'
  );
  if (!Array.isArray(legacyCart)) {
    throw new Error('Локальні дані кошика мають некоректний формат.');
  }
  return { guest: legacyCart };
}

function readInitialLocalState() {
  try {
    return { carts: readLocalCarts(), error: null };
  } catch (error) {
    return { carts: {}, error };
  }
}

function normalizeLocalItems(items) {
  if (!Array.isArray(items)) return [];
  return items
    .filter(
      (item) =>
        item &&
        (typeof item.id === 'string' || typeof item.id === 'number') &&
        Number.isSafeInteger(item.quantity) &&
        item.quantity > 0
    )
    .map((item) => ({ ...item, id: String(item.id) }));
}

function persistLocalCarts(carts) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(carts));
}

function saveGuestCart(items) {
  const carts = readLocalCarts();
  persistLocalCarts({ ...carts, guest: items });
}

function getLocalItemsForUser(userId) {
  const carts = readLocalCarts();
  return [
    ...normalizeLocalItems(carts.guest),
    ...normalizeLocalItems(carts[userId]),
  ].map((item) => ({ productId: item.id, quantity: item.quantity }));
}

function getMergeId(userId, items) {
  const storageKey = `${MERGE_KEY_PREFIX}${userId}`;
  const fingerprint = JSON.stringify(items);
  const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
  if (saved?.fingerprint === fingerprint && saved.id) return saved.id;
  const id = crypto.randomUUID();
  localStorage.setItem(storageKey, JSON.stringify({ id, fingerprint }));
  return id;
}

function clearMigratedLocalItems(userId) {
  const carts = readLocalCarts();
  delete carts.guest;
  delete carts[userId];
  persistLocalCarts(carts);
  localStorage.removeItem(LEGACY_STORAGE_KEY);
  localStorage.removeItem(`${MERGE_KEY_PREFIX}${userId}`);
}

function readCartResponse(response) {
  if (
    !response ||
    !Array.isArray(response.items) ||
    !Number.isFinite(response.total) ||
    !Number.isSafeInteger(response.itemCount)
  ) {
    throw new Error('Сервер повернув некоректні дані кошика.');
  }
  return response;
}

function getErrorMessage(error) {
  return error?.message || 'Не вдалося синхронізувати кошик із сервером.';
}

function beginMutation(userId) {
  const version = (mutationVersions.get(userId) || 0) + 1;
  mutationVersions.set(userId, version);
  return version;
}

function isLatestMutation(userId, version) {
  return mutationVersions.get(userId) === version;
}

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id != null ? String(user.id) : null;
  const userKey = userId || 'guest';
  const [initialLocalState] = useState(readInitialLocalState);
  const [serverCart, setServerCart] = useState({ userId: null, items: [] });
  const [guestItems, setGuestItems] = useState(() =>
    normalizeLocalItems(initialLocalState.carts.guest)
  );
  const [localError, setLocalError] = useState(initialLocalState.error);
  const [loadState, setLoadState] = useState({
    userId: null,
    loading: false,
  });
  const [errorState, setErrorState] = useState({
    userId: null,
    message: null,
  });

  useEffect(() => {
    if (authLoading || userId) return undefined;
    Promise.resolve().then(() => {
      try {
        saveGuestCart(guestItems);
        setLocalError(null);
      } catch (error) {
        setLocalError(error);
      }
    });
    return undefined;
  }, [authLoading, guestItems, userId]);

  const loadServerCart = useCallback(async () => {
    if (!userId) return false;
    const requestUserId = userId;
    setLoadState({ userId: requestUserId, loading: true });
    setErrorState({ userId: requestUserId, message: null });
    try {
      let cart = readCartResponse(await getMyCart());
      const localItems = getLocalItemsForUser(requestUserId);
      if (localItems.length > 0) {
        try {
          const mergeId = getMergeId(requestUserId, localItems);
          cart = readCartResponse(await mergeCart(mergeId, localItems));
          clearMigratedLocalItems(requestUserId);
          setGuestItems([]);
          setLocalError(null);
        } catch (mergeError) {
          setServerCart({ userId: requestUserId, items: cart.items });
          setErrorState({
            userId: requestUserId,
            message: getErrorMessage(mergeError),
          });
          return false;
        }
      }
      setServerCart({ userId: requestUserId, items: cart.items });
      return true;
    } catch (requestError) {
      setServerCart({ userId: requestUserId, items: [] });
      setErrorState({
        userId: requestUserId,
        message: getErrorMessage(requestError),
      });
      return false;
    } finally {
      setLoadState({ userId: requestUserId, loading: false });
    }
  }, [userId]);

  useEffect(() => {
    if (authLoading || !userId) return undefined;
    let active = true;
    queueMicrotask(() => {
      if (active) loadServerCart();
    });
    return () => {
      active = false;
    };
  }, [authLoading, loadServerCart, userId]);

  const items = useMemo(
    () =>
      userId
        ? serverCart.userId === userId
          ? serverCart.items
          : []
        : guestItems,
    [guestItems, serverCart, userId]
  );
  const loading =
    authLoading ||
    Boolean(
      userId &&
      (serverCart.userId !== userId ||
        (loadState.userId === userId && loadState.loading))
    );
  const error =
    (errorState.userId === userId && errorState.message) ||
    localError?.message ||
    null;

  const runServerMutation = useCallback(
    async (operation) => {
      const requestUserId = userId;
      if (!requestUserId) return false;
      const version = beginMutation(requestUserId);
      try {
        const response = readCartResponse(await operation());
        if (isLatestMutation(requestUserId, version)) {
          setServerCart({ userId: requestUserId, items: response.items });
          setErrorState({ userId: requestUserId, message: null });
        }
        return true;
      } catch (requestError) {
        if (isLatestMutation(requestUserId, version)) {
          setErrorState({
            userId: requestUserId,
            message: getErrorMessage(requestError),
          });
        }
        return false;
      }
    },
    [userId]
  );

  const addToCart = useCallback(
    (product, quantity = 1) => {
      if (!userId) {
        setGuestItems((currentItems) =>
          addItem(currentItems, product, quantity)
        );
        return Promise.resolve(true);
      }
      if (serverCart.userId !== userKey || loading) {
        setErrorState({
          userId,
          message: 'Зачекайте, поки завантажиться серверний кошик.',
        });
        return Promise.resolve(false);
      }
      return runServerMutation(() => addCartItem(String(product.id), quantity));
    },
    [loading, runServerMutation, serverCart.userId, userId, userKey]
  );

  const setQuantity = useCallback(
    (productId, quantity) => {
      if (!userId) {
        setGuestItems((currentItems) =>
          updateQuantity(currentItems, productId, quantity)
        );
        return Promise.resolve(true);
      }
      if (serverCart.userId !== userKey || loading) {
        setErrorState({
          userId,
          message: 'Зачекайте, поки завантажиться серверний кошик.',
        });
        return Promise.resolve(false);
      }
      if (
        Number.isFinite(Number(quantity)) &&
        Math.floor(Number(quantity)) < 1
      ) {
        return runServerMutation(() => removeCartItem(String(productId)));
      }
      return runServerMutation(() =>
        setCartItemQuantity(String(productId), Math.floor(Number(quantity)))
      );
    },
    [loading, runServerMutation, serverCart.userId, userId, userKey]
  );

  const removeFromCart = useCallback(
    (productId) => {
      if (!userId) {
        setGuestItems((currentItems) =>
          currentItems.filter((item) => item.id !== productId)
        );
        return Promise.resolve(true);
      }
      if (serverCart.userId !== userKey || loading) {
        setErrorState({
          userId,
          message: 'Зачекайте, поки завантажиться серверний кошик.',
        });
        return Promise.resolve(false);
      }
      return runServerMutation(() => removeCartItem(String(productId)));
    },
    [loading, runServerMutation, serverCart.userId, userId, userKey]
  );

  const clearCart = useCallback(() => {
    if (!userId) {
      setGuestItems([]);
      return Promise.resolve(true);
    }
    if (serverCart.userId !== userKey || loading) {
      setErrorState({
        userId,
        message: 'Зачекайте, поки завантажиться серверний кошик.',
      });
      return Promise.resolve(false);
    }
    return runServerMutation(clearMyCart);
  }, [loading, runServerMutation, serverCart.userId, userId, userKey]);

  const clearCartAfterOrder = useCallback(() => {
    if (userId) setServerCart({ userId, items: [] });
    else setGuestItems([]);
    setErrorState({ userId, message: null });
  }, [userId]);
  const clearError = useCallback(() => {
    setErrorState({ userId, message: null });
    setLocalError(null);
  }, [userId]);

  const value = {
    items,
    total: getCartTotal(items),
    itemCount: getCartItemCount(items),
    loading,
    error,
    refreshCart: loadServerCart,
    clearError,
    addToCart,
    setQuantity,
    removeFromCart,
    clearCart,
    clearCartAfterOrder,
  };

  return createElement(CartContext.Provider, { value }, children);
}

export function useCart() {
  const cart = useContext(CartContext);

  if (!cart) {
    throw new Error('useCart потрібно використовувати всередині CartProvider.');
  }

  return cart;
}
