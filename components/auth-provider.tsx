"use client";

import { createContext, useContext } from "react";
import { authClient } from "@/lib/auth-client";
import type { Session } from "@/lib/auth-client";

type AuthContext = {
  session: Session | null;
  user: Session["user"] | null;
  isPending: boolean;
  refetch: () => void;
  isAdmin: boolean;
};

const AuthContext = createContext<AuthContext | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data: session, isPending, refetch } = authClient.useSession();

  const isAdmin = session?.user.role == "ADMIN";

  return (
    <AuthContext.Provider value={{ 
      session: session ?? null, 
      user: session?.user ?? null, 
      isPending,
      refetch,
      isAdmin
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
