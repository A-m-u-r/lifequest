import { HttpError } from "./http.error";

export class InternalServerError extends HttpError {
  constructor(message = "Внутренняя ошибка сервера") {
    super(message, 500);
  }
}
