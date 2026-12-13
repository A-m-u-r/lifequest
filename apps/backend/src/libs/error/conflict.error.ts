import { HttpError } from "./http.error";

export class ConflictError extends HttpError {
  constructor(message = "Конфликт данных") {
    super(message, 409);
  }
}
