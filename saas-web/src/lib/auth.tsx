"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { authLogin, authMe, authSignup, updateOrgPlan } from "./api";
import { getAuthToken, setAuthToken } from "./token";
import type { SaaSUser } from "./types";

interface AuthContextValue {
  user: SaaSUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (
    name: string,
    email: string,
    password: string,
    orgName: string,
    plan?: SaaSUser["plan"]
  ) => Promise<void>;
  loginDemo: (email?: string) => void;
  logout: () => void;
  updatePlan: (plan: SaaSUser["plan"]) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const STORAGE_KEY = "sre_saas_user";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SaaSUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function restore() {
      const token = getAuthToken();
      if (token) {
        try {
          const res = await authMe();
          if (active) {
            setUser(res.user);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(res.user));
          }
          return;
        } catch {
          setAuthToken(null);
        }
      }
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw && active) {
          setUser(JSON.parse(raw) as SaaSUser);
        }
      } catch {
        // ignore
      }
    }
    restore().finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const persist = (next: SaaSUser | null, token?: string | null) => {
    setUser(next);
    if (token !== undefined) {
      setAuthToken(token);
    }
    try {
      if (next) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  };

  const login = async (email: string, password: string) => {
    const res = await authLogin({ email, password });
    persist(res.user, res.access_token);
  };

  const signup = async (
    name: string,
    email: string,
    password: string,
    orgName: string,
    plan: SaaSUser["plan"] = "pro"
  ) => {
    const res = await authSignup({
      name,
      email,
      password,
      org_name: orgName,
      plan,
    });
    persist(res.user, res.access_token);
  };

  const loginDemo = (email = "demo@aegissre.io") => {
    persist(
      {
        id: "usr-demo",
        name: "Demo SRE",
        email,
        orgName: "Acme Cloud (Demo)",
        plan: "pro",
        role: "admin",
        ingestionKey: "ags_demo_7f91c2b8e4a0d319",
      },
      null
    );
  };

  const logout = () => persist(null, null);

  const updatePlan = async (plan: SaaSUser["plan"]) => {
    if (!user) return;
    if (getAuthToken()) {
      await updateOrgPlan(plan);
    }
    persist({ ...user, plan });
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, signup, loginDemo, logout, updatePlan }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
