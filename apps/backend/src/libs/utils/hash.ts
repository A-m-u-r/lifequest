import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

/** Хэширование пароля и сверка. */
export class Hash {
  static async hash(value: string): Promise<string> {
    return bcrypt.hash(value, SALT_ROUNDS);
  }

  static async compare(value: string, hash: string): Promise<boolean> {
    return bcrypt.compare(value, hash);
  }
}
