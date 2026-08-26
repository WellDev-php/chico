import { createBrowserRouter } from "react-router-dom";
import { ProtectedRoute } from "@/shared/components/ProtectedRoute";
import { AppLayout } from "@/shared/layouts/AppLayout";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { SignupPage } from "@/features/auth/pages/SignupPage";
import { DashboardPage } from "@/features/dashboard/pages/DashboardPage";
import { BaiasPage } from "@/features/baias/pages/BaiasPage";
import { LotesPage } from "@/features/lotes/pages/LotesPage";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  { path: "/signup", element: <SignupPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: "/", element: <DashboardPage /> },
          { path: "/baias", element: <BaiasPage /> },
          { path: "/lotes", element: <LotesPage /> }
        ]
      }
    ]
  }
]);
