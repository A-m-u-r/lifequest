import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactElement, ReactNode } from "react";
import { render, renderHook } from "@testing-library/react";
import type { RenderResult } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { ToastsProvider } from "@/app/providers/toasts-provider";

export interface TestRenderResult extends RenderResult {
  client: QueryClient;
}

/** Свежий клиент без повторов — как в production-конфиге. */
export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
}

/** Провайдеры приложения для тестов: query + router + toasts. */
export function Providers({
  children,
  client,
  route = "/",
}: {
  children: ReactNode;
  client: QueryClient;
  route?: string;
}) {
  return (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        <ToastsProvider>{children}</ToastsProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

/** Для AppRouter (внутри свой BrowserRouter) — query + toasts. */
export function renderWithoutRouter(ui: ReactElement): TestRenderResult {
  const client = createTestQueryClient();
  return {
    ...render(
      <QueryClientProvider client={client}>
        <ToastsProvider>{ui}</ToastsProvider>
      </QueryClientProvider>,
    ),
    client,
  };
}

export function renderWithProviders(ui: ReactElement): TestRenderResult {
  const client = createTestQueryClient();
  return { ...render(<Providers client={client}>{ui}</Providers>), client };
}

export function renderHookWithProviders<T>(callback: () => T): {
  result: { current: T };
  client: QueryClient;
} {
  const client = createTestQueryClient();
  const rendered = renderHook(callback, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <Providers client={client}>{children}</Providers>
    ),
  });
  return { ...rendered, client };
}
