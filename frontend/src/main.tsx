import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";

import { queryClient } from "./api/queryClient";
import { GuestOnly } from "./components/GuestOnly";
import { Layout } from "./components/Layout";
import "./index.css";
import { DemoUsersPage } from "./pages/demo-users/DemoUsersPage";
import { HomePage } from "./pages/home/HomePage";
import { NotFoundPage } from "./pages/not-found/NotFoundPage";
import { SignInPage } from "./pages/sign-in/SignInPage";

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <HomePage /> },
      {
        element: <GuestOnly />,
        children: [
          { path: "/demo-users", element: <DemoUsersPage /> },
          { path: "/sign-in", element: <SignInPage /> },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

const root = document.getElementById("root");
if (!root) {
  throw new Error("The page has no root element.");
}

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
