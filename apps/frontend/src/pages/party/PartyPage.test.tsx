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
