"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { DEMO_ACCOUNTS } from "@/domain/seed";
import type { User } from "@/domain/types";
import { usePersistentState } from "@/lib/use-persistent-state";

interface Auth {
  user: User | null;
  /** Returns false when the credentials do not match. */
  login: (email: string, password: string) => boolean;
  logout: () => void;
}

const AuthContext = createContext<Auth | null>(null);
const isSession = (value: unknown): value is string | null =>
  value === null || typeof value === "string";

/** Demo-only sign-in: it picks a role, it does not protect anything. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = usePersistentState<string | null>("session", null, isSession);

  const login = useCallback(
    (email: string, password: string) => {
      const account = DEMO_ACCOUNTS.find(
        (candidate) =>
          candidate.email === email.trim().toLowerCase() && candidate.password === password
      );
      if (!account) return false;
      setUserId(account.id);
      return true;
    },
    [setUserId]
  );

  const value = useMemo<Auth>(
    () => ({
      user: DEMO_ACCOUNTS.find((account) => account.id === userId) ?? null,
      login,
      logout: () => setUserId(null),
    }),
    [userId, login, setUserId]
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): Auth {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

/** For screens rendered inside the signed-in shell. */
export function useCurrentUser(): User {
  const { user } = useAuth();
  if (!user) throw new Error("useCurrentUser must be used behind the sign-in guard");
  return user;
}
