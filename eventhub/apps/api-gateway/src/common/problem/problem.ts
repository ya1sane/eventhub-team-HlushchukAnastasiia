import { HttpException } from "@nestjs/common";
import type { Problem } from "@eventhub/contracts";
import * as E from "./domain-errors";

export type ProblemBody = Problem & { errors?: E.ValidationIssue[]; seatIds?: string[] };

type ErrorClass = abstract new (...args: never[]) => E.DomainError;

const MAP: [ErrorClass, string, string, number][] = [
  [E.InvalidCursor, "invalid-query", "Некоректний параметр запиту", 400],
  [E.EventNotFound, "not-found", "Подію не знайдено", 404],
  [E.OrderNotFound, "not-found", "Замовлення не знайдено", 404],
  [E.Unauthenticated, "unauthenticated", "Потрібно увійти в систему", 401],
  [E.InvalidCredentials, "invalid-credentials", "Невірна пошта або пароль", 401],
  [E.InvalidRefreshToken, "invalid-refresh-token", "Сеанс недійсний", 401],
  [E.EmailTaken, "email-taken", "Ця пошта вже зареєстрована", 409],
  [E.Forbidden, "forbidden", "Дію заборонено", 403],
  [E.VenueNotFound, "venue-not-found", "Майданчик не існує", 422],
  [E.OAuthStateMismatch, "oauth-state-mismatch", "Сеанс входу недійсний", 400],
  [E.OAuthEmailNotVerified, "oauth-email-not-verified", "Пошту не підтверджено", 403],
  [E.AccountExistsWithPassword, "account-exists-with-password", "Пошта вже зареєстрована з паролем", 409],
  [E.OAuthNotConfigured, "oauth-not-configured", "Вхід через Google не налаштовано", 503],
  [E.SeatsUnavailable, "seats-unavailable", "Місця вже зайняті", 409],
  [E.OrderStateConflict, "order-state", "Стан замовлення не дозволяє дію", 409],
  [E.IdempotencyKeyReused, "idempotency-key-reused", "Ключ ідемпотентності вже використано", 422],
  [E.EventCancelled, "event-cancelled", "Подію скасовано організатором", 410],
];

export function toProblem(err: unknown): ProblemBody {
  if (err instanceof E.RequestValidationFailed) {
    return {
      type: "/errors/invalid-query",
      title: "Некоректний параметр запиту",
      status: 400,
      detail: err.issues.map((i) => `${i.field}: ${i.message}`).join("; "),
      errors: err.issues,
    };
  }
  if (err instanceof E.SeatsUnavailable) {
    return { type: "/errors/seats-unavailable", title: "Місця вже зайняті", status: 409, detail: err.message, seatIds: err.seatIds };
  }
  for (const [cls, slug, title, status] of MAP) {
    if (err instanceof cls) return { type: `/errors/${slug}`, title, status, detail: err.message };
  }
  if (err instanceof HttpException) {
    return { type: "about:blank", title: err.message, status: err.getStatus() };
  }
  return { type: "about:blank", title: "Внутрішня помилка сервера", status: 500 };
}
