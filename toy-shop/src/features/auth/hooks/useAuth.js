import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { unwrapApiData } from '../../../shared/services/apiRequest.js';
import {
  fetchCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  register,
  removeLegacyAuthArtifacts,
} from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState({ user: null, loading: true, error: null });

  useEffect(() => {
    let active = true;
    removeLegacyAuthArtifacts();

    function handleSessionExpired() {
      setAuth({ user: null, loading: false, error: null });
    }

    window.addEventListener('auth:session-expired', handleSessionExpired);

    fetchCurrentUser()
      .then((user) => {
        if (!active) return;
        setAuth((current) =>
          current.loading ? { user, loading: false, error: null } : current
        );
      })
      .catch((error) => {
        if (!active) return;
        setAuth((current) =>
          current.loading ? { user: null, loading: false, error } : current
        );
      });

    return () => {
      active = false;
      window.removeEventListener('auth:session-expired', handleSessionExpired);
    };
  }, []);

  const setAuthenticatedUser = useCallback((user) => {
    setAuth({ user, loading: false, error: null });
  }, []);

  const signIn = useCallback(
    async (credentials) => {
      const user = await loginRequest(credentials);
      setAuthenticatedUser(user);
      return user;
    },
    [setAuthenticatedUser]
  );

  const signUp = useCallback(
    async (details) => {
      const user = await register(details);
      setAuthenticatedUser(user);
      return user;
    },
    [setAuthenticatedUser]
  );

  const signOut = useCallback(async () => {
    await logoutRequest();
    setAuthenticatedUser(null);
  }, [setAuthenticatedUser]);

  const updateUser = useCallback((user) => {
    setAuth((current) => ({
      ...current,
      user: unwrapApiData(user),
      loading: false,
      error: null,
    }));
  }, []);

  const value = useMemo(
    () => ({
      ...auth,
      isAuthenticated: Boolean(auth.user),
      signIn,
      signUp,
      logout: signOut,
      updateUser,
    }),
    [auth, signIn, signUp, signOut, updateUser]
  );

  return createElement(AuthContext.Provider, { value }, children);
}

export function useAuth() {
  const auth = useContext(AuthContext);

  if (!auth) {
    throw new Error('useAuth потрібно використовувати всередині AuthProvider.');
  }

  return auth;
}
