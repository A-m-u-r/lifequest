import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Modal } from "@repo/ui/organisms/modal";

function setup() {
  render(<div id="portals" />);
  const onClose = vi.fn();
  const view = (title?: string) => (
    <Modal isOpen={Boolean(title)} title={title} onClose={onClose}>
      <Modal.Body>
        {title && <input aria-label="Название" defaultValue={title} />}
      </Modal.Body>
      {title && <Modal.Footer>Сохранить {title}</Modal.Footer>}
    </Modal>
  );
  const { rerender } = render(view("Дело"));
  return {
    dialog: screen.getByRole("dialog"),
    input: screen.getByRole("textbox"),
    close: () => rerender(view()),
    reopen: () => rerender(view("Привычка")),
    onClose,
  };
}

it("сохраняет заголовок, заполненную форму и кнопки до конца анимации окна", () => {
  const overflow = document.body.style.overflow;
  const { dialog, input, close, reopen } = setup();
  fireEvent.change(input, { target: { value: "Пробежка" } });
  close();
  expect(dialog).toHaveAttribute("inert");
  expect(dialog).toHaveTextContent("Дело");
  expect(dialog).toHaveTextContent("Сохранить Дело");
  expect(dialog.querySelector("input")).toBe(input);
  expect(input).toHaveValue("Пробежка");
  expect(document.body.style.overflow).toBe("hidden");
  fireEvent.animationEnd(input);
  expect(dialog).toBeInTheDocument();
  fireEvent.animationEnd(dialog);
  expect(dialog).not.toBeInTheDocument();
  expect(document.body.style.overflow).toBe(overflow);
  reopen();
  expect(screen.getByRole("textbox")).toHaveValue("Привычка");
});

it("отменяет отложенное закрытие при повторном открытии и убирает окно без animationend", () => {
  vi.useFakeTimers();
  try {
    const { dialog, close, reopen, onClose } = setup();
    close();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    reopen();
    fireEvent.animationEnd(dialog);
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Привычка");
    expect(dialog).not.toHaveAttribute("inert");
    close();
    act(() => vi.advanceTimersByTime(1000));
    expect(dialog).not.toBeInTheDocument();
  } finally {
    vi.useRealTimers();
  }
});
