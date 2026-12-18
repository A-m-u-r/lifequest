import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { createAppRouter } from "./app/app-router";
import { AppProvider } from "./app/providers/app-provider";
import "@repo/ui/tokens.css";
import "./index.css";

const router = createAppRouter();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppProvider>
      <RouterProvider router={router} />
    </AppProvider>
  </StrictMode>,
);
