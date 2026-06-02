import { createBrowserRouter, Navigate } from "react-router-dom";
import { AdminMessagesPage } from "../pages/admin/AdminMessagesPage";
import { AdminPagesPage } from "../pages/admin/AdminPagesPage";
import { AdminPage } from "../pages/admin/AdminPage";
import { AdminResourcesPage } from "../pages/admin/AdminResourcesPage";
import { AdminsPage } from "../pages/admin/AdminsPage";
import { ContactPage } from "../pages/contact/ContactPage";
import { HomePage } from "../pages/home/HomePage";
import { LoginPage } from "../pages/login/LoginPage";
import { NotFoundPage } from "../pages/not-found/NotFoundPage";
import { AppBootstrap } from "../providers/AppBootstrap";

export const router = createBrowserRouter([
  {
    element: (
      <AppBootstrap>
        <HomePage />
      </AppBootstrap>
    ),
    path: "/",
  },
  {
    element: (
      <AppBootstrap redirectAuthenticated>
        <LoginPage />
      </AppBootstrap>
    ),
    path: "/login",
  },
  {
    element: (
      <AppBootstrap>
        <ContactPage />
      </AppBootstrap>
    ),
    path: "/contact",
  },
  {
    element: (
      <AppBootstrap requireAuth>
        <AdminPage />
      </AppBootstrap>
    ),
    path: "/admin",
    children: [
      {
        index: true,
        element: <Navigate to="/admin/messages" replace />,
      },
      {
        path: "messages",
        element: <AdminMessagesPage />,
      },
      {
        path: "structure",
        element: <AdminPagesPage />,
      },
      {
        path: "pages",
        element: <Navigate to="/admin/structure" replace />,
      },
      {
        path: "admins",
        element: <AdminsPage />,
      },
      {
        path: "resources",
        element: <AdminResourcesPage />,
      },
    ],
  },
  {
    element: (
      <AppBootstrap>
        <NotFoundPage />
      </AppBootstrap>
    ),
    path: "*",
  },
]);
