import { useState } from "react";
import type { User } from "@eventhub/contracts";
import { api, setAccessToken } from "../../api/client";

const oauthMessages: Record<string, string> = {
  "oauth-state-mismatch": "Сеанс входу недійсний. Спробуйте ще раз.",
  "oauth-email-not-verified": "Google не підтвердив вашу пошту.",
  "account-exists-with-password": "Ця пошта вже зареєстрована з паролем. Увійдіть паролем.",
  "oauth-not-configured": "Вхід через Google не налаштовано.",
};

export function LoginPage({ onSuccess }: { onSuccess: (user: User) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const oauthError = new URLSearchParams(window.location.search).get("oauthError");

  async function submit() {
    const body = { email, password };
    const { data, error } =
      mode === "login"
        ? await api.POST("/auth/login", { body })
        : await api.POST("/auth/register", { body });
    if (!data) {
      setError(error?.title ?? "Помилка");
      return;
    }
    setAccessToken(data.accessToken);
    onSuccess(data.user);
  }

  return (
    <form
      className="auth"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <h2>{mode === "login" ? "Вхід" : "Реєстрація"}</h2>
      <input type="email" placeholder="Пошта" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <input
        type="password"
        placeholder="Пароль"
        value={password}
        minLength={mode === "register" ? 10 : 1}
        maxLength={128}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      {error && <p role="alert">{error}</p>}
      {oauthError && <p role="alert">{oauthMessages[oauthError] ?? "Не вдалося увійти через Google."}</p>}
      <button type="submit">{mode === "login" ? "Увійти" : "Зареєструватися"}</button>
      <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? "Створити акаунт" : "Уже є акаунт"}
      </button>
      {/* посилання, а не fetch: це перехід браузера на сторінку Google */}
      <a href={`${import.meta.env.VITE_API_URL}/auth/google`}>Увійти через Google</a>
    </form>
  );
}
