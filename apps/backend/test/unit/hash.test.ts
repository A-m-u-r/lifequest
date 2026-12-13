import { describe, expect, it } from "vitest";
import { Hash } from "@utils/hash";

describe("Hash", () => {
  it("хранит пароль в виде bcrypt-хэша", async () => {
    const hash = await Hash.hash("secret-pass");
    expect(hash).not.toBe("secret-pass");
    expect(hash.startsWith("$2")).toBe(true);
  });

  it("compare сверяет пароль с хэшем", async () => {
    const hash = await Hash.hash("secret-pass");
    await expect(Hash.compare("secret-pass", hash)).resolves.toBe(true);
    await expect(Hash.compare("other-pass", hash)).resolves.toBe(false);
  });

  it("одинаковый пароль даёт разные соли и разные хэши", async () => {
    const a = await Hash.hash("same");
    const b = await Hash.hash("same");
    expect(a).not.toBe(b);
  });
});
