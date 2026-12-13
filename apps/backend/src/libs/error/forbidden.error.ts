import { HttpError } from "./http.error";

export class ForbiddenError extends HttpError {
  constructor(message = "Доступ запрещён") {
    super(message, 403);
  }
}
