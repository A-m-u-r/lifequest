import { HttpError } from "./http.error";

export class NotFoundError extends HttpError {
  constructor(message = "Запись не найдена") {
    super(message, 404);
  }
}
