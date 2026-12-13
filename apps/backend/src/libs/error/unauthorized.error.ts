import { HttpError } from "./http.error";

export class UnauthorizedError extends HttpError {
  constructor(message = "Требуется авторизация") {
    super(message, 401);
  }
}
