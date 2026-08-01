"use client";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import {
  User,
  authApi,
  saveTokens,
  clearTokens,
  getAccess,
  getRefresh,
} from "@/lib/api";

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, username: string, password: string) => Promise<void>;
  googleLogin: (idToken: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthState>({} as AuthState);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount — restore session from stored tokens
  useEffect(() => {
    const restore = async () => {
      const token = getAccess();
      if (!token) { setLoading(false); return; }
      try {
        const me = await authApi.me();
        setUser(me);
      } catch {
        // Access token expired — try refresh
        const refresh = getRefresh();
        if (refresh) {
          try {
            const { access } = await authApi.refresh(refresh);
            saveTokens(access, refresh);
            const me = await authApi.me();
            setUser(me);
          } catch {
            clearTokens();
          }
        } else {
          clearTokens();
        }
      } finally {
        setLoading(false);
      }
    };
    restore();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await authApi.login(email, password);
    saveTokens(data.tokens.access, data.tokens.refresh);
    setUser(data.user);
  }, []);

  const register = useCallback(
    async (email: string, username: string, password: string) => {
      const data = await authApi.register(email, username, password);
      saveTokens(data.tokens.access, data.tokens.refresh);
      setUser(data.user);
    },
    []
  );

  const googleLogin = useCallback(async (idToken: string) => {
    const data = await authApi.googleLogin(idToken);
    saveTokens(data.tokens.access, data.tokens.refresh);
    setUser(data.user);
  }, []);

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        googleLogin,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
