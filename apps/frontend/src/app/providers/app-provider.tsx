import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/shared/config/query-client";
import { ToastsProvider } from "./toasts-provider";

export function AppProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastsProvider>{children}</ToastsProvider>
    </QueryClientProvider>
  );
}
