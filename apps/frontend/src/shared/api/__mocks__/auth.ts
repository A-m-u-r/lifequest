import type { Registration } from "../contracts";
import { createAccount, DemoError, type Store } from "./store";

async function digest(email: string, password: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${email}:${password}`),
  );
  return Array.from(new Uint8Array(bytes), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function code() {
  return String(
    crypto.getRandomValues(new Uint32Array(1))[0] % 1000000,
  ).padStart(6, "0");
}

export async function authRequest(
  store: Store,
  path: string,
  payload: Registration & { code: string },
) {
  if (path === "/auth/me") {
    const account = store.accounts.find(
      ({ user }) => user.id === store.session,
    );
    if (!account) throw new DemoError(401, "Войдите в аккаунт.");
    return account.user;
  }
  if (path === "/auth/logout") {
    delete store.session;
    return null;
  }

  const email = payload.email.trim().toLowerCase();
  const account = store.accounts.find(({ user }) => user.email === email);
  switch (path) {
    case "/auth/register": {
      if (account)
        throw new DemoError(409, "Аккаунт с этим адресом уже существует.");
      const demoCode = code();
      store.accounts.push(
        createAccount(
          {
            id: crypto.randomUUID(),
            name: payload.name.trim(),
            email,
            role: "USER_FREE",
            onboardingCompleted: false,
          },
          await digest(email, payload.password),
          demoCode,
        ),
      );
      return { demoCode };
    }
    case "/auth/verify":
      if (
        !account ||
        !account.verificationCode ||
        account.verificationCode !== payload.code
      )
        throw new DemoError(400, "Введите верный код подтверждения.");
      account.verificationCode = "";
      store.session = account.user.id;
      return null;
    case "/auth/login":
      if (
        !account ||
        account.passwordHash !== (await digest(email, payload.password))
      )
        throw new DemoError(401, "Проверьте почту и пароль.");
      if (account.verificationCode)
        throw new DemoError(403, "Сначала подтвердите почту.");
      store.session = account.user.id;
      return null;
    case "/auth/forgot-password":
      if (account) account.resetCode = code();
      return { demoCode: account?.resetCode };
    case "/auth/reset-password":
      if (!account?.resetCode || account.resetCode !== payload.code)
        throw new DemoError(400, "Введите верный код восстановления.");
      account.passwordHash = await digest(email, payload.password);
      delete account.resetCode;
      if (store.session === account.user.id) delete store.session;
      return null;
    default:
      throw new DemoError(404, "Маршрут не найден.");
  }
}
