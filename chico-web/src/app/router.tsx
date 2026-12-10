import { createBrowserRouter } from "react-router-dom";
import { ProtectedRoute } from "@/shared/components/ProtectedRoute";
import { AppLayout } from "@/shared/layouts/AppLayout";
import { LandingPage } from "@/features/landing/pages/LandingPage";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { SignupPage } from "@/features/auth/pages/SignupPage";
import { DashboardPage } from "@/features/dashboard/pages/DashboardPage";
import { BaiasPage } from "@/features/baias/pages/BaiasPage";
import { LotesPage } from "@/features/lotes/pages/LotesPage";
import { LoteDetailPage } from "@/features/lotes/pages/LoteDetailPage";
import { ManejoPage } from "@/features/manejo/pages/ManejoPage";

export const router = createBrowserRouter([
  { path: "/", element: <LandingPage /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/signup", element: <SignupPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: "/app", element: <DashboardPage /> },
          { path: "/app/baias", element: <BaiasPage /> },
          { path: "/app/lotes", element: <LotesPage /> },
          { path: "/app/lotes/:id", element: <LoteDetailPage /> },
          { path: "/app/manejo", element: <ManejoPage /> }
        ]
      }
    ]
  }
]);
