/** Базовая ошибка приложения с HTTP-статусом. */
export class HttpError extends Error {
  constructor(
    message: string,
    readonly _statusCode = 500,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
