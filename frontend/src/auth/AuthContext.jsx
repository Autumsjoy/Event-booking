import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { api, tokenStore } from '../api/client';

const USER_KEY = 'ticketing.user';
const AuthContext = createContext(null);

function readStoredUser() {
  try {
    return tokenStore.get() ? JSON.parse(localStorage.getItem(USER_KEY)) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  const accept = useCallback(({ token, user: u }) => {
    tokenStore.set(token);
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAdmin: user?.role === 'admin',
      login: async (credentials) => accept(await api.login(credentials)),
      register: async (details) => accept(await api.register(details)),
      logout: () => {
        tokenStore.clear();
        localStorage.removeItem(USER_KEY);
        setUser(null);
      },
    }),
    [user, accept],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
