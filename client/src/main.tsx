import React from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { ToastViewport } from "./components/ui/Toast";
import { router } from "./routes/router";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
    <ToastViewport />
  </React.StrictMode>,
);
