import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { hrApi } from '../api/hrApi';
import { canPerform, isSelfOnly } from '../utils/rbac';

const AuthContext = createContext(null);

function readStoredItem(key) {
  return localStorage.getItem(key) || sessionStorage.getItem(key);
}

function clearSessionStorageKeys() {
  for (const store of [localStorage, sessionStorage]) {
    store.removeItem('nexushr_token');
    store.removeItem('nexushr_user');
    store.removeItem('nexushr_permissions');
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = readStoredItem('nexushr_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });
  const [permissions, setPermissions] = useState(() => {
    const saved = readStoredItem('nexushr_permissions');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return {};
      }
    }
    return {};
  });
  const [initializing, setInitializing] = useState(true);

  const persistSession = useCallback((data, rememberMe) => {
    const usePersistent =
      typeof rememberMe === 'boolean'
        ? rememberMe
        : Boolean(localStorage.getItem('nexushr_token'));
    const targetStore = usePersistent ? localStorage : sessionStorage;
    const otherStore = usePersistent ? sessionStorage : localStorage;

    otherStore.removeItem('nexushr_token');
    otherStore.removeItem('nexushr_user');
    otherStore.removeItem('nexushr_permissions');

    if (data.token) targetStore.setItem('nexushr_token', data.token);
    targetStore.setItem('nexushr_user', JSON.stringify(data.user));
    targetStore.setItem('nexushr_permissions', JSON.stringify(data.permissions || {}));

    if (usePersistent) {
      localStorage.removeItem('nexushr_logged_out');
    } else {
      // Session-only login should prompt /login again after closing the browser
      localStorage.setItem('nexushr_logged_out', '1');
    }

    setUser(data.user);
    setPermissions(data.permissions || {});
  }, []);

  const login = useCallback(
    async (
      email,
      password,
      selfieUrl = '',
      clockInOnLogin = false,
      expectedRole = '',
      rememberMe = false
    ) => {
      const data = await hrApi.login({
        email,
        password,
        selfieUrl,
        clockInOnLogin,
        expectedRole,
        rememberMe,
      });

      if (rememberMe) {
        localStorage.setItem('nexushr_remember_me', '1');
        localStorage.setItem('nexushr_remember_email', String(email || '').trim());
        if (expectedRole || data.user?.role) {
          localStorage.setItem('nexushr_remember_role', expectedRole || data.user.role);
        }
      } else {
        localStorage.removeItem('nexushr_remember_me');
        localStorage.removeItem('nexushr_remember_email');
        localStorage.removeItem('nexushr_remember_role');
      }

      persistSession(data, Boolean(rememberMe));
      return data.user;
    },
    [persistSession]
  );

  const sendOtp = useCallback(async (payload) => {
    return hrApi.sendOtp(payload);
  }, []);

  const verifyOtp = useCallback(
    async (payload) => {
      const data = await hrApi.verifyOtp(payload);
      persistSession(data, true);
      return data.user;
    },
    [persistSession]
  );

  const switchDemoAccount = useCallback(
    async (email, selfieUrl = '', clockInOnLogin = false) => {
      const data = await hrApi.login({ email, password: 'Admin@123', selfieUrl, clockInOnLogin });
      persistSession(data, true);
      return data.user;
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    try {
      await hrApi.logout();
    } catch {
      // ignore if token already expired
    }
    clearSessionStorageKeys();
    localStorage.setItem('nexushr_logged_out', '1');
    setUser(null);
    setPermissions({});
  }, []);

  const enterDemoSession = useCallback(async () => {
    return switchDemoAccount('aarav.sharma@nexushr.io');
  }, [switchDemoAccount]);

  const updateProfile = useCallback(
    async (payload) => {
      const data = await hrApi.updateProfile(payload);
      persistSession(data);
      return data.user;
    },
    [persistSession]
  );

  useEffect(() => {
    let active = true;

    async function hydrateAuth() {
      const token = readStoredItem('nexushr_token');
      const explicitlyLoggedOut = localStorage.getItem('nexushr_logged_out') === '1';

      if (token) {
        try {
          const data = await hrApi.getMe();
          if (active) {
            const targetStore = localStorage.getItem('nexushr_token') ? localStorage : sessionStorage;
            targetStore.setItem('nexushr_user', JSON.stringify(data.user));
            targetStore.setItem('nexushr_permissions', JSON.stringify(data.permissions || {}));
            setUser(data.user);
            setPermissions(data.permissions || {});
          }
        } catch {
          if (active) {
            clearSessionStorageKeys();
            setUser(null);
          }
        } finally {
          if (active) setInitializing(false);
        }
        return;
      }

      if (!explicitlyLoggedOut) {
        try {
          const data = await hrApi.login({
            email: 'aarav.sharma@nexushr.io',
            password: 'Admin@123',
          });
          if (active) persistSession(data, false);
        } catch {
          // Backend offline
        }
      }

      if (active) setInitializing(false);
    }

    hydrateAuth();
    return () => {
      active = false;
    };
  }, [persistSession]);

  const can = useCallback(
    (resource, action = 'read') => canPerform(permissions, user?.role, resource, action),
    [permissions, user?.role]
  );

  const isSelfScoped = useCallback(
    (resource, action = 'read') => isSelfOnly(permissions, user?.role, resource, action),
    [permissions, user?.role]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        permissions,
        initializing,
        login,
        logout,
        sendOtp,
        verifyOtp,
        switchDemoAccount,
        enterDemoSession,
        updateProfile,
        can,
        isSelfScoped,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
