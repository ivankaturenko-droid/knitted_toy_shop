import {
  createElement,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAuth } from '../auth/hooks/useAuth.js';
import {
  createMyAddress,
  deleteMyAddress,
  getMyAddresses,
  updateMyAddress,
} from './services/addressesService.js';
import { AccountDataContext } from './AccountContext.js';

const LEGACY_STORAGE_KEY = 'knitted-toy-account-data';

function getAddressLabel(address) {
  return [
    address.city,
    address.street,
    address.building && `буд. ${address.building}`,
    address.apartment && `кв. ${address.apartment}`,
    address.postalCode,
  ]
    .filter(Boolean)
    .join(', ');
}

function normalizeAddresses(value) {
  if (!Array.isArray(value)) {
    throw new Error('Сервер повернув некоректний список адрес.');
  }
  return value.map((address) => ({
    ...address,
    apartment: address.apartment || '',
    isDefault: Boolean(address.isDefault),
  }));
}

export function AccountDataProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id != null ? String(user.id) : null;
  const [addressState, setAddressState] = useState({
    userId: null,
    addresses: [],
  });
  const [requestState, setRequestState] = useState({
    userId: null,
    loading: false,
    error: null,
  });
  const [legacyCleanupError, setLegacyCleanupError] = useState(null);

  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      } catch (error) {
        setLegacyCleanupError(error);
      }
    });
  }, []);

  useEffect(() => {
    let active = true;
    if (authLoading || !userId)
      return () => {
        active = false;
      };

    Promise.resolve()
      .then(() => {
        if (active) setRequestState({ userId, loading: true, error: null });
        return getMyAddresses();
      })
      .then((addresses) => {
        if (!active) return;
        setAddressState({ userId, addresses: normalizeAddresses(addresses) });
        setRequestState({ userId, loading: false, error: null });
      })
      .catch((error) => {
        if (!active) return;
        setRequestState({ userId, loading: false, error });
      });

    return () => {
      active = false;
    };
  }, [authLoading, userId]);

  const refreshAddresses = useCallback(async () => {
    if (!userId || authLoading) {
      throw new Error('Потрібно увійти, щоб отримати адреси.');
    }
    setRequestState({ userId, loading: true, error: null });
    try {
      const addresses = await getMyAddresses();
      setAddressState({ userId, addresses: normalizeAddresses(addresses) });
      setRequestState({ userId, loading: false, error: null });
      return addresses;
    } catch (error) {
      setRequestState({ userId, loading: false, error });
      throw error;
    }
  }, [authLoading, userId]);

  const runAddressMutation = useCallback(
    async (operation) => {
      if (!userId || authLoading) {
        throw new Error('Потрібно увійти, щоб змінювати адреси.');
      }
      setRequestState({ userId, loading: true, error: null });
      try {
        const result = await operation();
        const addresses = await getMyAddresses();
        setAddressState({ userId, addresses: normalizeAddresses(addresses) });
        setRequestState({ userId, loading: false, error: null });
        return result;
      } catch (error) {
        setRequestState({ userId, loading: false, error });
        throw error;
      }
    },
    [authLoading, userId]
  );

  const addAddress = useCallback(
    (address) => runAddressMutation(() => createMyAddress(address)),
    [runAddressMutation]
  );
  const saveAddress = useCallback(
    (address) => {
      const { id, ...changes } = address;
      return runAddressMutation(() => updateMyAddress(id, changes));
    },
    [runAddressMutation]
  );
  const removeAddress = useCallback(
    (addressId) => runAddressMutation(() => deleteMyAddress(addressId)),
    [runAddressMutation]
  );
  const setDefaultAddress = useCallback(
    (addressId) =>
      runAddressMutation(() => updateMyAddress(addressId, { isDefault: true })),
    [runAddressMutation]
  );

  const addresses = useMemo(
    () =>
      userId && addressState.userId === userId ? addressState.addresses : [],
    [addressState, userId]
  );
  const loading =
    authLoading ||
    Boolean(userId && (requestState.userId !== userId || requestState.loading));
  const error =
    (requestState.userId === userId && requestState.error) ||
    legacyCleanupError;

  const value = useMemo(
    () => ({
      addresses,
      loading,
      error,
      refreshAddresses,
      addAddress,
      saveAddress,
      removeAddress,
      setDefaultAddress,
      getAddressLabel,
    }),
    [
      addresses,
      loading,
      error,
      refreshAddresses,
      addAddress,
      saveAddress,
      removeAddress,
      setDefaultAddress,
    ]
  );

  return createElement(AccountDataContext.Provider, { value }, children);
}
