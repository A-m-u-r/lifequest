import { Suspense } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { BottomNav } from "@/widgets/bottom-nav";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { AppLayout } from "@/app/layouts/app-layout/AppLayout";
import { createAccount, saveStore } from "@/shared/api/__mocks__/store";
import { renderWithProviders, Providers, createTestQueryClient } from "./utils";

it("скрывает магазин из основной навигации и открывает его через баланс монет", async () => {
  const account = createAccount(
    {
      id: "user",
      email: "user@example.test",
      name: "Лена",
      role: "USER_FREE",
      heroId: "NOIR",
      onboardingCompleted: true,
    },
    "",
    "",
  );
  saveStore({ session: account.user.id, accounts: [account] });
  renderWithProviders(<AppLayout />);

  expect(screen.queryByText("Демо")).not.toBeInTheDocument();
  const nav = screen.getByRole("navigation", { name: "Основные разделы" });
  expect(
    within(nav)
      .getAllByRole("link")
      .map((link) => link.textContent),
  ).toEqual(["Сегодня", "Дела", "Цели", "Друзья", "Герой"]);
  expect(
    within(nav).queryByRole("link", { name: "Награды" }),
  ).not.toBeInTheDocument();
  expect(await screen.findByTestId("app-coins-balance")).toHaveAttribute(
    "href",
    "/rewards",
  );
});

it("двигает подсветку до загрузки раздела и учитывает вложенные страницы", () => {
  const loading = new Promise<never>(() => {});
  function SlowPage(): never {
    throw loading;
  }
  render(
    <MemoryRouter initialEntries={["/tasks/123"]}>
      <Suspense fallback="Загрузка">
        <BottomNav />
        <Routes>
          <Route path="/tasks/:id" element={<p>Дело</p>} />
          <Route path="/goals" element={<SlowPage />} />
          <Route path="/hero" element={<p>Профиль</p>} />
        </Routes>
      </Suspense>
    </MemoryRouter>,
  );
  const tasks = screen.getByRole("link", { name: "Дела" });
  const goals = screen.getByRole("link", { name: "Цели" });
  const hero = screen.getByRole("link", { name: "Герой" });
  expect(tasks).toHaveAttribute("aria-current", "page");
  fireEvent.click(goals);
  expect(goals).toHaveAttribute("data-current", "true");
  expect(tasks).toHaveAttribute("aria-current", "page");
  fireEvent.click(hero);
  expect(hero).toHaveAttribute("aria-current", "page");
  expect(hero).toHaveAttribute("data-current", "true");
  expect(goals).toHaveAttribute("data-current", "false");
});

it("сразу заменяет предыдущую страницу скелетоном и оставляет табы доступными", () => {
  const pending = new Promise<never>(() => {});
  function LoadingPage(): never {
    throw pending;
  }
  render(
    <Providers client={createTestQueryClient()} route="/today">
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/today" element={<p>Мой план</p>} />
          <Route path="/goals" element={<LoadingPage />} />
          <Route path="/hero" element={<LoadingPage />} />
        </Route>
      </Routes>
    </Providers>,
  );
  const nav = screen.getByRole("navigation");
  const select = (name: string) => {
    const link = within(nav).getByRole("link", { name });
    fireEvent.click(link);
    expect(link).toHaveAttribute("aria-current", "page");
  };
  select("Цели");
  expect(screen.queryByText("Мой план")).toBeNull();
  expect(screen.getByRole("status", { name: "Загружаем цели…" })).toBeVisible();
  select("Герой");
  expect(screen.getByTestId("hero-profile-loading")).toBeVisible();
  select("Сегодня");
  expect(screen.getByText("Мой план")).toBeVisible();
  expect(screen.queryByTestId("hero-profile-loading")).toBeNull();
});

it.each([
  "/tasks",
  "/habits",
  "/settings/notifications",
  "/hero/select",
  "/rewards",
])("показывает скелетон внутри рабочего экрана при загрузке %s", (route) => {
  const pending = new Promise<never>(() => {});
  function SlowPage(): never {
    throw pending;
  }
  render(
    <Providers client={createTestQueryClient()} route={route}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path={route} element={<SlowPage />} />
        </Route>
      </Routes>
    </Providers>,
  );
  expect(
    screen.getByRole("main").querySelector("[data-skeleton]"),
  ).toBeInTheDocument();
  expect(screen.getByRole("navigation")).toBeVisible();
});
