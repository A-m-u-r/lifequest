import { AppRouter } from "@/app/app-router";
import { createAccount, saveStore } from "@/shared/api/__mocks__/store";
import { useEffect } from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { SceneProps } from "@repo/ui/organisms/scene";
import { expect, it, vi } from "vitest";
import { rememberReaction, takeReaction } from "@/entities/hero";
import HeroViewer from "@/entities/hero/ui/model/HeroViewer";
import { createTestQueryClient, Providers, renderWithoutRouter } from "./utils";

vi.mock("@repo/ui/organisms/scene", () => ({
  Scene: ({
    style,
    onModelReady,
    animation,
    blendSeconds,
    onClipFinished,
    paused,
    modelRotation,
    poseOnly,
    loop,
  }: SceneProps) => {
    useEffect(() => {
      onModelReady?.([
        "6. StreakReward (Серия)",
        "7. LevelUp (Уровень)",
        "3. IdleFidget (Разминка)",
        "1. Idle (Покой)",
        "12. SadTired (Усталость)",
        "4. TouchReaction (Касание)",
        "4. TouchReactionLeft (Касание слева)",
        "2. IdleBlink (Моргание)",
        "5. TaskSuccess (Дело)",
        "11. BuySuccess (Обмен)",
        "8. FocusMode (Чтение)",
        "9. FocusComplete (Готово)",
      ]);
    }, [onModelReady]);
    return (
      <button
        data-testid="clip"
        style={style}
        data-angle={modelRotation?.[1]}
        data-blend={blendSeconds}
        data-still={poseOnly}
        data-loop={loop}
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
  expect(clip).toHaveAttribute("data-loop", "true");
  fireEvent.click(screen.getByRole("button", { name: "Погладить спутника" }));
  expect(clip).toHaveTextContent("TouchReaction");
  expect(clip).toHaveAttribute("data-loop", "false");
  fireEvent.click(clip);
  expect(clip).toHaveAttribute("data-loop", "true");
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
  vi.spyOn(zone, "getBoundingClientRect").mockReturnValue(
    new DOMRect(50, 0, 360, 300),
  );
  fireEvent.click(zone, { detail: 1, clientX: 100 });
  expect(clip).toHaveTextContent("TouchReactionLeft");
  fireEvent.click(zone, { detail: 1, clientX: 300 });
  expect(clip).toHaveTextContent("TouchReaction (");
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

it("моргает в покое, разминается после минуты бездействия и уступает касанию", () => {
  vi.useFakeTimers();
  try {
    render(
      <Providers client={createTestQueryClient()}>
        <HeroViewer id="OWL" />
      </Providers>,
    );
    const clip = screen.getByTestId("clip");
    act(() => vi.advanceTimersByTime(5000));
    expect(clip).toHaveTextContent("IdleBlink");
    expect(clip).toHaveAttribute("data-blend", "0.04");
    fireEvent.click(clip);
    act(() => vi.advanceTimersByTime(55000));
    expect(clip).toHaveTextContent("IdleFidget");
    fireEvent.click(screen.getByRole("button", { name: "Погладить спутника" }));
    expect(clip).toHaveTextContent("TouchReaction");
  } finally {
    vi.useRealTimers();
  }
});

it("в состоянии усталости зацикливает вздохи, пока герой не восстановится", () => {
  const client = createTestQueryClient();
  const view = (tired: boolean) => (
    <Providers client={client}>
      <HeroViewer id="NOIR" tired={tired} />
    </Providers>
  );
  const { rerender } = render(view(true));
  const clip = screen.getByTestId("clip");
  expect(clip).toHaveTextContent("SadTired");
  expect(clip).toHaveAttribute("data-loop", "true");
  rerender(view(false));
  expect(clip).toHaveTextContent("Idle (");
});

it("на Сегодня открывает всю модель одновременно с удалением заглушки", async () => {
  render(
    <Providers client={createTestQueryClient()}>
      <HeroViewer id="NOIR" poster={<span>Заглушка</span>} />
    </Providers>,
  );
  const scene = screen.getByTestId("clip");
  expect(screen.getByText("Заглушка")).toBeVisible();
  expect(scene).not.toBeVisible();
  await waitFor(() => expect(scene).toBeVisible());
  expect(screen.queryByText("Заглушка")).toBeNull();
});

it("сохраняет сцену и поворот при переходах в дела, привычки и настройки", async () => {
  const account = createAccount(
    {
      id: "a",
      email: "a@example.test",
      name: "Анна",
      role: "USER_FREE",
      heroId: "NOIR",
      onboardingCompleted: true,
    },
    "",
    "",
  );
  saveStore({ session: account.user.id, accounts: [account] });
  window.history.replaceState({}, "", "/today");
  vi.stubGlobal("WebGL2RenderingContext", class {});
  try {
    renderWithoutRouter(<AppRouter />);
    const scene = await screen.findByTestId("clip", {}, { timeout: 4000 });
    fireEvent.keyDown(
      await screen.findByRole("button", { name: "Погладить спутника" }),
      { key: "ArrowRight" },
    );
    const angle = scene.dataset.angle;
    expect(Number(angle)).toBeGreaterThan(0);
    for (const name of ["Дела", "Привычки", "Настройки"]) {
      fireEvent.click(
        screen.getByRole("link", { name: name === "Привычки" ? "Дела" : name }),
      );
      await waitFor(() => expect(scene).not.toBeInTheDocument());
      expect(scene).toBeDisabled();
      if (name === "Привычки") {
        fireEvent.click(await screen.findByRole("radio", { name }));
        await waitFor(() => expect(window.location.pathname).toBe("/habits"));
        expect(await screen.findByTestId("habits-empty-state")).toBeVisible();
      }
      fireEvent.click(
        within(screen.getByRole("navigation")).getByRole("link", {
          name: "Сегодня",
        }),
      );
      expect(await screen.findByTestId("clip")).toBe(scene);
      expect(scene).toBeEnabled();
      expect(scene.dataset.angle).toBe(angle);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

it("переключает ту же сцену в режим чтения и один раз завершает фокус", () => {
  const client = createTestQueryClient();
  const view = (focus?: "reading" | "finished") => (
    <Providers client={client}>
      <HeroViewer id="NOIR" focus={focus} />
    </Providers>
  );
  const { rerender } = render(view());
  const scene = screen.getByTestId("clip");
  rerender(view("reading"));
  expect(scene).toHaveTextContent("FocusMode");
  expect(screen.queryByText("360°")).toBeNull();
  rerender(view("finished"));
  expect(scene).toHaveTextContent("FocusComplete");
  expect(scene).toHaveAttribute("data-loop", "false");
  fireEvent.click(scene);
  expect(scene).toHaveTextContent("Idle (");
  rerender(view());
  expect(screen.getByTestId("clip")).toBe(scene);
});
