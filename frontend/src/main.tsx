import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./index.css";
import { HomePage } from "./pages/home/HomePage";

const root = document.getElementById("root");
if (!root) {
  throw new Error("The page has no root element.");
}

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={new QueryClient()}>
      <HomePage />
    </QueryClientProvider>
  </StrictMode>,
);
