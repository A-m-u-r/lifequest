import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

describe("test-окружение", () => {
  it("рендерит и обрабатывает клик", async () => {
    const onClick = vi.fn();

    render(
      <button type="button" onClick={onClick}>
        Нажми
      </button>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Нажми" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
