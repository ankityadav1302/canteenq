import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, refreshTokens, setOnAuthLost, tokenStore } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStore.get().user || null);
  const [accessToken, setAccessToken] = useState(() => tokenStore.get().accessToken || null);
  const [ready, setReady] = useState(false);

  const save = useCallback((data) => {
    tokenStore.set({ accessToken: data.accessToken, refreshToken: data.refreshToken, user: data.user });
    setUser(data.user);
    setAccessToken(data.accessToken);
  }, []);

  const clear = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setAccessToken(null);
  }, []);

  // On first load, validate the stored session (refreshing if needed)
  useEffect(() => {
    setOnAuthLost(clear);
    (async () => {
      if (tokenStore.get().refreshToken) {
        try {
          const data = await refreshTokens();
          setUser(data.user);
          setAccessToken(data.accessToken);
        } catch {
          clear();
        }
      }
      setReady(true);
    })();
  }, [clear]);

  // Refresh the access token a bit before it expires (default 15 min)
  useEffect(() => {
    if (!user) return undefined;
    const id = setInterval(async () => {
      try {
        const data = await refreshTokens();
        setAccessToken(data.accessToken);
      } catch {
        clear();
      }
    }, 12 * 60 * 1000);
    return () => clearInterval(id);
  }, [user, clear]);

  const login = async (email, password) => save(await api('/auth/login', { method: 'POST', body: { email, password } }));
  const register = async (name, email, password) =>
    save(await api('/auth/register', { method: 'POST', body: { name, email, password } }));
  const logout = async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    clear();
  };

  return (
    <AuthContext.Provider value={{ user, accessToken, ready, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
