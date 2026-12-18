import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Toast } from "@repo/ui/molecules/toast";

function setup() {
  vi.useFakeTimers();
  const onClose = vi.fn();
  render(<Toast message="Готово" onClose={onClose} duration={4000} closable />);
  const toast = screen.getByRole("status");
  toast.setPointerCapture = vi.fn();
  Object.defineProperty(toast, "offsetWidth", { value: 240 });
  function pointer(type: string, x: number, y = 0) {
    const event = new MouseEvent(type, {
      bubbles: true,
      clientX: x,
      clientY: y,
    });
    Object.defineProperties(event, {
      pointerId: { value: 1 },
      isPrimary: { value: true },
    });
    fireEvent(toast, event);
  }
  pointer("pointerdown", 0);
  return { toast, pointer, onClose };
}
afterEach(() => {
  vi.useRealTimers();
});
it.each([-100, 100])(
  "смахивает уведомление в сторону %i и закрывает один раз",
  (dx) => {
    const { toast, pointer, onClose } = setup();
    pointer("pointermove", dx);
    expect(toast.style.translate).toBe(dx + "px");
    pointer("pointerup", dx);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.animationEnd(toast);
    act(() => vi.advanceTimersByTime(4500));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("status")).toBeNull();
  },
);
it.each([
  [20, 0, "pointerup"],
  [100, 150, "pointerup"],
  [100, 0, "pointercancel"],
  [100, 0, "lostpointercapture"],
] as const)(
  "возвращает уведомление после короткого, вертикального или прерванного жеста %i %i %s",
  (dx, dy, end) => {
    const { toast, pointer, onClose } = setup();
    pointer("pointermove", dx, dy);
    pointer(end, dx, dy);
    expect(toast.style.translate).toBe("");
    act(() => vi.advanceTimersByTime(1000));
    expect(onClose).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(3000));
    act(() => vi.advanceTimersByTime(220));
    expect(onClose).toHaveBeenCalledOnce();
  },
);
it("не убирает уведомление из-под пальца по таймеру", () => {
  const { pointer, onClose } = setup();
  pointer("pointermove", 12);
  act(() => vi.advanceTimersByTime(4500));
  expect(onClose).not.toHaveBeenCalled();
  pointer("pointerup", 12);
  act(() => vi.advanceTimersByTime(250));
  expect(onClose).toHaveBeenCalledOnce();
});
