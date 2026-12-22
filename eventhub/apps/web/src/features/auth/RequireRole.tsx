import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import type { User } from "@eventhub/contracts";
import { useAuth } from "./auth-context";

/** Лише прибирає недоступний екран. Дані захищає сервер. */
export function RequireRole({ roles, children }: { roles: User["role"][]; children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p>Завантаження…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <p role="alert">Недостатньо прав.</p>;
  return children;
}
