import { randomBytes, createHash } from "node:crypto";

/** Случайный 6-значный код подтверждения. */
export function generateCode(): string {
  return String(randomBytes(4).readUInt32BE(0) % 1_000_000)
    .toString()
    .padStart(6, "0");
}

/** Стохастический токен сессии. */
export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

/** sha256-хэш для хранения кодов и токенов. */
export function hashToken(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
