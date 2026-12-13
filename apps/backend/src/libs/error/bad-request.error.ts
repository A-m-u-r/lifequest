import { HttpError } from "./http.error";

export class BadRequestError extends HttpError {
  constructor(message = "Некорректный запрос") {
    super(message, 400);
  }
}
