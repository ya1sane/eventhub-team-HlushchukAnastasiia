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

export class NotOrderOwner extends DomainError {
  constructor(readonly orderId: string) {
    super(`Замовлення ${orderId} належить іншому покупцю`);
  }
}

export class SeatHeld extends DomainError {
  constructor(readonly seatId: string) {
    super(`Місце ${seatId} утримує інший покупець`);
  }
}

export class EventCancelled extends DomainError {
  constructor(readonly eventId: string) {
    super(`Подію ${eventId} скасовано організатором`);
  }
}

export class OrderNotCancellable extends DomainError {
  constructor(readonly orderId: string) {
    super(`Замовлення ${orderId} вже скасоване`);
  }
}

export class SeatNotFound extends DomainError {
  constructor(readonly seatId: string) {
    super(`Місця ${seatId} немає в цій події`);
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
