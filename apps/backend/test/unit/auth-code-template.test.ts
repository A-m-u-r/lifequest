import { describe, expect, it } from "vitest";
import { authCodeTemplate } from "@mail";

describe("authCodeTemplate", () => {
  it("включает код и действие в html", () => {
    const html = authCodeTemplate("123456", "Подтвердите почту");
    expect(html).toContain("123456");
    expect(html).toContain("Подтвердите почту");
    expect(html).toContain("<div");
  });
});
