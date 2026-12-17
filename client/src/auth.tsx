import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api } from "./api/client";
import { User } from "./types";

interface Credentials { identifier: string; password: string; captchaId: string; captcha: string }

interface AuthCtx {
  user: User | null;
  loading: boolean;
  login: (c: Credentials) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  afterRegister: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>(null as any);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      const { data } = await api.get<User>("/auth/me");
      setUser(data);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  async function login(c: Credentials) {
    await api.post("/auth/login", c);
    await refresh();
  }
  async function afterRegister() { await refresh(); }
  async function logout() {
    await api.post("/auth/logout");
    setUser(null);
  }

  return (
    <Ctx.Provider value={{ user, loading, login, logout, refresh, afterRegister }}>
      {children}
    </Ctx.Provider>
  );
}
