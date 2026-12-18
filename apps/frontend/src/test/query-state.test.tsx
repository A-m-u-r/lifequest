import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { QueryState } from "@/shared/ui/query-state";
import { renderWithProviders } from "./utils";

interface ListData {
  items: string[];
}

/** Наблюдатель: использует useQuery и прокидывает результат в QueryState. */
/* eslint-disable @typescript-eslint/no-explicit-any -- generic-мост useQuery → QueryState */
function Observer<Value>({
  options,
  children,
}: {
  options: any;
  children: (value: Value) => React.ReactNode;
}) {
  const query = useQuery<Value>(options);
  return <QueryState query={query}>{children}</QueryState>;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

const slowList = queryOptions({
  queryKey: ["slow"],
  queryFn: async (): Promise<ListData> => {
    await new Promise((resolve) => setTimeout(resolve, 50));
    return { items: ["Дело"] };
  },
});

describe("QueryState", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("показывает загрузку и затем данные", async () => {
    renderWithProviders(
      <Observer<ListData> options={slowList}>
        {(value) => (
          <ul>
            {value.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </Observer>,
    );

    expect(
      screen.getByRole("status").querySelector("[data-skeleton]"),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Дело")).toBeInTheDocument());
    expect(screen.queryByTestId("query-loading")).toBeNull();
  });

  it("показывает ошибку с кнопкой повторить при отказе запроса", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const failing = queryOptions({
      queryKey: ["failing"],
      queryFn: async () => {
        throw new Error("offline");
      },
      retry: false,
    });
    renderWithProviders(
      <Observer<string> options={failing as never}>
        {() => <p>данные</p>}
      </Observer>,
    );

    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(
      screen.getByRole("button", { name: "Повторить" }),
    ).toBeInTheDocument();
  });
});
