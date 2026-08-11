"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import type {
  AuthResponse,
  RegisterPayload,
  User,
} from "@/types/auth";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

type AuthContextValue = {
  user: User | null;
  status: AuthStatus;
  isAuthenticated: boolean;
  isEmailVerified: boolean;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (payload: RegisterPayload) => Promise<User>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
};

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = React.useState<User | null>(null);
  const [status, setStatus] = React.useState<AuthStatus>("loading");

  React.useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const me = await api.get<User>("/api/auth/me");
        if (!active) return;
        setUser(me);
        setStatus("authenticated");
      } catch (error) {
        if (!active) return;
        // Unauthorized or unreachable backend — treat as signed out.
        if (error instanceof ApiError && error.status === 401) {
          setUser(null);
          setStatus("unauthenticated");
          return;
        }
        // Backend down: surface the failure so the UI can decide.
        setUser(null);
        setStatus("unauthenticated");
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, []);

  const applyAuth = React.useCallback((res: AuthResponse) => {
    setUser(res.user);
    setStatus("authenticated");
    return res.user;
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAuthenticated: status === "authenticated",
      isEmailVerified: user?.isEmailVerified ?? false,
      async signIn(email, password) {
        const res = await api.post<AuthResponse>("/api/auth/login", {
          email,
          password,
        });
        return applyAuth(res);
      },
      async signUp(payload) {
        const res = await api.post<AuthResponse>("/api/auth/register", payload);
        return applyAuth(res);
      },
      async signOut() {
        try {
          await api.post("/api/auth/logout");
        } catch {
          // Best effort — clear local state regardless.
        }
        setUser(null);
        setStatus("unauthenticated");
        router.push("/login");
        router.refresh();
      },
      async refreshUser() {
        try {
          const me = await api.get<User>("/api/auth/me");
          setUser(me);
          setStatus("authenticated");
          return me;
        } catch {
          setUser(null);
          setStatus("unauthenticated");
          return null;
        }
      },
    }),
    [user, status, applyAuth, router]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an <AuthProvider>.");
  }
  return ctx;
}
