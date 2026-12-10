import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { authApi } from "../api/auth.api";
import { getToken, setToken, clearToken } from "@/shared/lib/authToken";
import type { Role, User } from "@/types/api";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  entrarComoVisitante: () => Promise<void>;
  signup: (input: {
    name: string;
    email: string;
    password: string;
    farmName: string;
  }) => Promise<void>;
  logout: () => void;
  /** RBAC no front: esconda ações que o backend vai negar (requireRole). */
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Sessão inicial: se há token salvo, valida com /auth/me
  useEffect(() => {
    if (!getToken()) {
      setIsLoading(false);
      return;
    }
    authApi
      .me()
      .then(setUser)
      .catch(() => clearToken())
      .finally(() => setIsLoading(false));
  }, []);

  // O apiClient dispara este evento em qualquer 401 (token expirado)
  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener("chico:unauthorized", onUnauthorized);
    return () => window.removeEventListener("chico:unauthorized", onUnauthorized);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { user: u, token } = await authApi.login(email, password);
    setToken(token);
    setUser(u);
  }, []);

  const entrarComoVisitante = useCallback(async () => {
    const { user: u, token } = await authApi.demo();
    setToken(token);
    setUser(u);
  }, []);

  const signup = useCallback(
    async (input: { name: string; email: string; password: string; farmName: string }) => {
      const { user: u, token } = await authApi.signup(input);
      setToken(token);
      setUser(u);
    },
    []
  );

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (...roles: Role[]) => (user ? roles.includes(user.role) : false),
    [user]
  );

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, entrarComoVisitante, signup, logout, hasRole }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de <AuthProvider>");
  return ctx;
}
