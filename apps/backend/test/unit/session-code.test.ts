import { describe, expect, it } from "vitest";
import { generateCode, generateToken, hashToken } from "@utils/session-code";

describe("session-code", () => {
  it("generateCode — шесть цифр", () => {
    for (let i = 0; i < 50; i++) {
      expect(generateCode()).toMatch(/^\d{6}$/u);
    }
  });

  it("generateToken — длинный base64url токен", () => {
    const token = generateToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/u);
    expect(token.length).toBeGreaterThanOrEqual(40);
  });

  it("hashToken стабилен и не раскрывает вход", () => {
    expect(hashToken("abc")).toBe(hashToken("abc"));
    expect(hashToken("abc")).not.toBe(hashToken("abd"));
    expect(hashToken("abc")).not.toContain("abc");
    expect(hashToken("abc")).toMatch(/^[0-9a-f]{64}$/u);
  });
});
