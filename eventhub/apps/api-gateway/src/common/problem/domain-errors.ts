export abstract class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export interface ValidationIssue {
  field: string;
  code: string;
  message: string;
}

export class RequestValidationFailed extends DomainError {
  constructor(readonly issues: ValidationIssue[]) {
    super("Запит не пройшов перевірку");
  }
}

export class EventNotFound extends DomainError {
  constructor(readonly eventId: string) {
    super(`Подію ${eventId} не знайдено`);
  }
}

export class InvalidCursor extends DomainError {
  constructor(readonly cursor: string) {
    super(`Некоректний курсор: ${cursor}`);
  }
}

export class OrderNotFound extends DomainError {
  constructor(readonly orderId: string) {
    super(`Замовлення ${orderId} не знайдено`);
  }
}

export class EventCancelled extends DomainError {
  constructor(readonly eventId: string) {
    super(`Подію ${eventId} скасовано організатором`);
  }
}

export class Unauthenticated extends DomainError {
  constructor() {
    super("Потрібно увійти в систему");
  }
}

export class InvalidCredentials extends DomainError {
  constructor() {
    super("Невірна пошта або пароль");
  }
}

export class InvalidRefreshToken extends DomainError {
  constructor() {
    super("Сеанс недійсний, увійдіть знову");
  }
}

export class EmailTaken extends DomainError {
  constructor() {
    super("Ця пошта вже зареєстрована");
  }
}

export class Forbidden extends DomainError {
  constructor() {
    super("Ваша роль не дозволяє цю дію");
  }
}

export class OAuthStateMismatch extends DomainError {
  constructor() {
    super("Сеанс входу недійсний");
  }
}

export class OAuthEmailNotVerified extends DomainError {
  constructor() {
    super("Google не підтвердив пошту");
  }
}

export class AccountExistsWithPassword extends DomainError {
  constructor() {
    super("Ця пошта вже зареєстрована з паролем");
  }
}

export class OAuthNotConfigured extends DomainError {
  constructor() {
    super("Вхід через Google не налаштовано");
  }
}

export class VenueNotFound extends DomainError {
  constructor(readonly venueId: string) {
    super(`Майданчика ${venueId} не існує`);
  }
}

export class SeatsUnavailable extends DomainError {
  constructor(readonly seatIds: string[]) {
    super("Хтось випередив вас: ці місця вже зайняті");
  }
}

export class OrderStateConflict extends DomainError {
  constructor(readonly current: string) {
    super(`Замовлення вже не очікує оплати (стан: ${current})`);
  }
}

export class IdempotencyKeyReused extends DomainError {
  constructor() {
    super("Цей ключ ідемпотентності вже використано з іншим запитом");
  }
}
