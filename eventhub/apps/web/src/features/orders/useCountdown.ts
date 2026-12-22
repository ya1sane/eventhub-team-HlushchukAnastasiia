import { useEffect, useState } from "react";

/** Секунди до дедлайну. Рішення про резерв ухвалює сервер, не таймер. */
export function useCountdown(deadlineIso: string): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return Math.max(0, Math.round((new Date(deadlineIso).getTime() - now) / 1000));
}
