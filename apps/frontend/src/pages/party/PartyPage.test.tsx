import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { api } from "@/shared/api/api-instance";
import PartyPage from "./PartyPage";

vi.mock("@/entities/auth", () => ({
  useSession: () => ({ data: { email: "me@example.com" } }),
}));
vi.mock("@/shared/lib/contexts/toasts-context", () => ({
  useToast: () => ({ getToast: vi.fn() }),
}));
vi.mock("@/shared/api/api-instance", () => ({
  isDemo: false,
  api: { get: vi.fn(), post: vi.fn() },
}));

it("отличает свой адрес, отказ API и успешную заявку в друзья", async () => {
  const user = userEvent.setup();
  vi.mocked(api.get).mockResolvedValue({
    data: { friends: [], challenges: [] },
  });
  vi.mocked(api.post)
    .mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 404, data: { message: "Проверь адрес друга" } },
    })
    .mockResolvedValueOnce({ data: {} });
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <PartyPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  const email = await screen.findByLabelText(/Почта друга/);
  const send = screen.getByRole("button", {
    name: "Отправить заявку в друзья",
  });
  await user.type(email, "ME@example.com");
  expect(send).toBeDisabled();
  expect(screen.getByRole("alert")).toHaveTextContent("твоего аккаунта");
  await user.clear(email);
  await user.type(email, "Unknown@example.com");
  await user.click(send);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Проверь адрес друга",
  );
  await user.clear(email);
  await user.type(email, "Friend@example.com");
  vi.mocked(api.get).mockResolvedValue({
    data: {
      friends: [{ id: "1", friendId: "2", name: "Друг", status: "outgoing" }],
      challenges: [],
    },
  });
  await user.click(send);
  expect(await screen.findByText(/Заявка отправлена/)).toBeVisible();
  expect(api.post).toHaveBeenLastCalledWith("/party", {
    action: "friend",
    email: "friend@example.com",
  });
  expect(email).toHaveValue("");
});

it("объясняет оба режима на обеих вкладках и закрывается по Escape", async () => {
  const user = userEvent.setup();
  vi.mocked(api.get).mockResolvedValue({
    data: { friends: [], challenges: [] },
  });
  render(
    <MemoryRouter>
      <div id="portals" />
      <QueryClientProvider client={new QueryClient()}>
        <PartyPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  for (const tab of ["Друзья", "Челленджи"]) {
    await user.click(screen.getByRole("radio", { name: tab }));
    await user.click(screen.getByRole("button", { name: "Подсказка" }));
    const tip = await screen.findByRole("tooltip");
    expect(tip).toHaveTextContent("В кооперативе");
    expect(tip).toHaveTextContent("В соревновании");
    expect(tip).toHaveTextContent("«Сегодня»");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).toBeNull();
  }
});

it("показывает последствия удаления и ждёт подтверждения", async () => {
  const user = userEvent.setup();
  vi.mocked(api.post).mockClear().mockResolvedValue({ data: {} });
  const group = {
    id: "g",
    title: "Пробежка",
    startedOn: "2026-12-01",
    accepted: true,
    members: [
      { id: "a", accepted: true },
      { id: "b", accepted: true },
    ],
  };
  vi.mocked(api.get).mockResolvedValue({
    data: {
      friends: [{ id: "f", friendId: "b", status: "accepted", name: "Анна" }],
      challenges: [
        group,
        { ...group, id: "old", title: "История", finished: true },
      ],
    },
  });
  render(
    <MemoryRouter>
      <div id="portals" />
      <QueryClientProvider client={new QueryClient()}>
        <PartyPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  const open = await screen.findByRole("button", {
    name: /Удалить из друзей · Анна/,
  });
  await user.click(open);
  expect(await screen.findByRole("dialog")).toHaveTextContent(
    "«Пробежка» — закроется у вас обоих",
  );
  expect(screen.getByRole("dialog")).not.toHaveTextContent("История");
  await user.click(screen.getByRole("button", { name: "Отмена" }));
  expect(api.post).not.toHaveBeenCalled();
  await user.click(open);
  vi.mocked(api.get).mockResolvedValue({
    data: { friends: [], challenges: [] },
  });
  await user.click(
    await screen.findByRole("button", { name: "Удалить из друзей" }),
  );
  expect(api.post).toHaveBeenCalledWith("/party", {
    action: "unfriend",
    id: "f",
  });
  expect(
    await screen.findByRole("heading", { name: "Добавить друга" }),
  ).toBeVisible();
});
