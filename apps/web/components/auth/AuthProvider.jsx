"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";

const AuthContext = createContext(null);

export function homeForRole(role) {
  if (role === "ADMIN") return "/admin";
  if (role === "MERCHANT_OWNER" || role === "MERCHANT_STAFF") return "/merchant";
  if (role === "PERSONAL") return "/personal";
  return "/login";
}

export function AuthProvider({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch("/api/auth/me");
      setUser(data);
      return data;
    } catch (error) {
      if (error.status !== 401) {
        // eslint-disable-next-line no-console
        console.error(error);
      }
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (email, password) => {
    const data = await apiFetch("/api/auth/login", {
      method: "POST",
      body: { email, password },
    });
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await apiFetch("/api/auth/register", {
      method: "POST",
      body: payload,
    });
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      router.push("/login");
      router.refresh();
    }
  }, [router]);

  const attachWallet = useCallback(
    async (stellarPublicKey) => {
      const wallet = await apiFetch("/api/auth/wallet", {
        method: "POST",
        body: { stellarPublicKey },
      });
      await refresh();
      return wallet;
    },
    [refresh],
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      refresh,
      login,
      register,
      logout,
      attachWallet,
    }),
    [user, loading, refresh, login, register, logout, attachWallet],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
