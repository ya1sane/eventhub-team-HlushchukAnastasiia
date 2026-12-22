import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@eventhub/contracts";
import { api, refreshSession, setAccessToken } from "../../api/client";
import { organizerKeys } from "../../api/keys";

interface Auth {
  user: User | null;
  loading: boolean;
  setUser: (user: User) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const qc = useQueryClient();

  // після F5 або повернення з Google сесію відновлює refresh-cookie
  useEffect(() => {
    void refreshSession()
      .then((session) => setUser(session?.user ?? null))
      .finally(() => setLoading(false));
  }, []);

  async function logout() {
    await api.POST("/auth/logout");
    setAccessToken(null);
    setUser(null);
    qc.removeQueries({ queryKey: organizerKeys.all });
  }

  return <AuthContext.Provider value={{ user, loading, setUser, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth поза AuthProvider");
  return auth;
}
