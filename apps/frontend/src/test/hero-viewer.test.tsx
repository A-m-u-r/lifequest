import { useEffect } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { SceneProps } from "@repo/ui/organisms/scene";
import { expect, it, vi } from "vitest";
import { rememberReaction, takeReaction } from "@/entities/hero";
import HeroViewer from "@/entities/hero/ui/model/HeroViewer";
import { createTestQueryClient, Providers } from "./utils";

vi.mock("@repo/ui/organisms/scene", () => ({
  Scene: ({
    onModelReady,
    animation,
    blendSeconds,
    onClipFinished,
    paused,
    modelRotation,
    poseOnly,
  }: SceneProps) => {
    useEffect(() => {
      onModelReady?.([
        "6. StreakReward (Серия)",
        "7. LevelUp (Уровень)",
        "3. IdleFidget (Разминка)",
        "1. Idle (Покой)",
        "4. TouchReaction (Касание)",
        "2. IdleBlink (Моргание)",
        "5. TaskSuccess (Дело)",
        "11. BuySuccess (Обмен)",
      ]);
    }, [onModelReady]);
    return (
      <button
        data-testid="clip"
        data-angle={modelRotation?.[1]}
        data-blend={blendSeconds}
        data-still={poseOnly}
        disabled={paused}
        onClick={onClipFinished}
      >
        {animation}
      </button>
    );
  },
}));

it("сохраняет спокойную позу и возвращается к ней после касания", () => {
  render(
    <Providers client={createTestQueryClient()}>
      <HeroViewer id="NOIR" />
    </Providers>,
  );
  const clip = screen.getByTestId("clip");
  expect(clip).toHaveAttribute("data-blend", "0.3");
  expect(screen.getByText("360°")).toBeVisible();
  expect(screen.queryByText("Пауза")).not.toBeInTheDocument();
  expect(screen.queryByText("Нуар в 3D")).not.toBeInTheDocument();
  expect(clip).toHaveTextContent("Idle (");
  expect(clip).toHaveAttribute("data-still", "true");
  fireEvent.click(screen.getByRole("button", { name: "Погладить спутника" }));
  expect(clip).toHaveTextContent("TouchReaction");
  expect(clip).toHaveAttribute("data-still", "false");
  fireEvent.click(clip);
  expect(clip).toHaveAttribute("data-still", "true");
  expect(clip).toHaveTextContent("Idle (");
});

it.each(["TaskSuccess", "LevelUp", "BuySuccess"] as const)(
  "один раз показывает %s при открытии профиля",
  (event) => {
    const client = createTestQueryClient();
    rememberReaction(client, event);
    render(
      <Providers client={client}>
        <HeroViewer id="OWL" />
      </Providers>,
    );
    const clip = screen.getByTestId("clip");
    expect(clip).toHaveTextContent(event);
    expect(takeReaction(client)).toBeUndefined();
    fireEvent.click(clip);
    expect(clip).toHaveTextContent("Idle (");
  },
);

it("оставляет модель в покое при системном ограничении движения", () => {
  vi.mocked(window.matchMedia).mockReturnValueOnce({
    ...window.matchMedia("(prefers-reduced-motion: reduce)"),
    matches: true,
  });
  render(
    <Providers client={createTestQueryClient()}>
      <HeroViewer id="ZEFIR" />
    </Providers>,
  );
  expect(screen.getByTestId("clip")).toBeDisabled();
  expect(screen.getByTestId("clip")).toHaveAttribute("data-blend", "0");
  expect(
    screen.queryByRole("button", { name: "Погладить спутника" }),
  ).not.toBeInTheDocument();
});

it("вращает героя пальцем и мышью, отличает свайп от поглаживания", () => {
  render(
    <Providers client={createTestQueryClient()}>
      <HeroViewer id="NOIR" />
    </Providers>,
  );
  const zone = screen.getByRole("button", { name: "Погладить спутника" });
  const clip = screen.getByTestId("clip");
  Object.defineProperty(zone, "clientWidth", { value: 360 });
  zone.setPointerCapture = vi.fn();
  function pointer(type: string, x: number, y: number, pointerType: string) {
    const event = new MouseEvent(type, {
      clientX: x,
      clientY: y,
      bubbles: true,
    });
    Object.assign(event, { pointerId: 1, isPrimary: true, pointerType });
    fireEvent(zone, event);
  }
  for (const device of ["touch", "mouse"]) {
    pointer("pointerdown", 20, 20, device);
    pointer("pointermove", 200, 20, device);
    pointer("pointerup", 200, 20, device);
    fireEvent.click(zone, { detail: 1 });
    expect(Number(clip.dataset.angle)).toBeCloseTo(Math.PI);
    expect(clip).toHaveTextContent("Idle (");
    fireEvent.click(clip);
    expect(Number(clip.dataset.angle)).toBeCloseTo(Math.PI);
    fireEvent.keyDown(zone, { key: "Home" });
    expect(Number(clip.dataset.angle)).toBe(0);
    fireEvent.click(clip);
  }
  pointer("pointerdown", 20, 20, "touch");
  pointer("pointermove", 25, 90, "touch");
  pointer("pointercancel", 25, 90, "touch");
  pointer("pointermove", 180, 90, "touch");
  expect(Number(clip.dataset.angle)).toBe(0);
  pointer("pointerdown", 20, 20, "touch");
  pointer("pointerup", 21, 20, "touch");
  fireEvent.click(zone, { detail: 1 });
  expect(clip).toHaveTextContent("TouchReaction");
  fireEvent.keyDown(zone, { key: "ArrowLeft" });
  expect(Number(clip.dataset.angle)).toBeCloseTo(-Math.PI / 6);
});

it("на Сегодня проигрывает новые события без перезагрузки и ждёт закрытия поздравления", async () => {
  const client = createTestQueryClient();
  const view = (blocked: boolean) => (
    <Providers client={client}>
      <HeroViewer id="ZEFIR" poster={<span>Портрет</span>} blocked={blocked} />
    </Providers>
  );
  const { rerender } = render(view(false));
  const clip = screen.getByTestId("clip");
  expect(screen.queryByText("360°")).not.toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Погладить спутника" }),
  ).toBeEnabled();
  rememberReaction(client, "TaskSuccess");
  await waitFor(() => expect(clip).toHaveTextContent("TaskSuccess"));
  fireEvent.click(clip);
  for (const name of ["LevelUp", "StreakReward"] as const) {
    rerender(view(true));
    rememberReaction(client, name);
    rerender(view(true));
    expect(clip).toBeDisabled();
    expect(clip).toHaveTextContent("Idle (");
    rerender(view(false));
    await waitFor(() => expect(clip).toHaveTextContent(name));
    fireEvent.click(clip);
    expect(clip).toHaveTextContent("Idle (");
  }
  expect(takeReaction(client)).toBeUndefined();
});
