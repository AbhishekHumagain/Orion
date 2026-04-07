import { createBrowserRouter, Navigate } from "react-router-dom";
import { AuthGuard } from "./guards/AuthGuard";
import { RoleGuard } from "./guards/RoleGuard";
import { GuestGuard } from "./guards/GuestGuard";
import { ROUTES } from "@/lib/constants";

// Lazy-loaded pages
import { lazy } from "react";

const AuthLayout       = lazy(() => import("@/components/layout/AuthLayout").then((m) => ({ default: m.AuthLayout })));
const AppLayout        = lazy(() => import("@/components/layout/AppLayout").then((m) => ({ default: m.AppLayout })));

// Auth
const LoginPage        = lazy(() => import("@/features/auth/pages/LoginPage").then((m) => ({ default: m.LoginPage })));
const RegisterPage     = lazy(() => import("@/features/auth/pages/RegisterPage").then((m) => ({ default: m.RegisterPage })));
const ForgotPage       = lazy(() => import("@/features/auth/pages/ForgotPasswordPage").then((m) => ({ default: m.ForgotPasswordPage })));

// Dashboard (role-aware single route — redirects internally)
const DashboardPage    = lazy(() => import("@/features/dashboard/pages/DashboardPage").then((m) => ({ default: m.DashboardPage })));

// Classes
const ClassesPage      = lazy(() => import("@/features/classes/pages/ClassesPage").then((m) => ({ default: m.ClassesPage })));
const ClassDetailPage  = lazy(() => import("@/features/classes/pages/ClassDetailPage").then((m) => ({ default: m.ClassDetailPage })));

// Content
const ContentPage      = lazy(() => import("@/features/content/pages/ContentPage").then((m) => ({ default: m.ContentPage })));
const ContentDetailPage = lazy(() => import("@/features/content/pages/ContentDetailPage").then((m) => ({ default: m.ContentDetailPage })));

// Playground
const PlaygroundPage   = lazy(() => import("@/features/playground/pages/PlaygroundPage").then((m) => ({ default: m.PlaygroundPage })));

// SDLC
const SrsPage          = lazy(() => import("@/features/sdlc/pages/SrsPage").then((m) => ({ default: m.SrsPage })));
const UmlPage          = lazy(() => import("@/features/sdlc/pages/UmlPage").then((m) => ({ default: m.UmlPage })));
const WbsPage          = lazy(() => import("@/features/sdlc/pages/WbsPage").then((m) => ({ default: m.WbsPage })));

// Admin
const AdminDashboardPage = lazy(() => import("@/features/admin/pages/AdminDashboardPage").then((m) => ({ default: m.AdminDashboardPage })));
const AdminUsersPage     = lazy(() => import("@/features/admin/pages/AdminUsersPage").then((m) => ({ default: m.AdminUsersPage })));
const AdminFeaturesPage  = lazy(() => import("@/features/admin/pages/AdminFeaturesPage").then((m) => ({ default: m.AdminFeaturesPage })));

// Profile
const ProfilePage      = lazy(() => import("@/features/profile/pages/ProfilePage").then((m) => ({ default: m.ProfilePage })));

// Misc
const NotFoundPage     = lazy(() => import("@/components/shared/NotFound").then((m) => ({ default: m.NotFound })));

export const router = createBrowserRouter([
  // ─── Root redirect ──────────────────────────────────────────────────────────
  { path: ROUTES.HOME, element: <Navigate to={ROUTES.DASHBOARD} replace /> },

  // ─── Guest routes (no auth) ─────────────────────────────────────────────────
  {
    element: <GuestGuard />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: ROUTES.LOGIN,    element: <LoginPage /> },
          { path: ROUTES.REGISTER, element: <RegisterPage /> },
          { path: ROUTES.FORGOT,   element: <ForgotPage /> },
        ],
      },
    ],
  },

  // ─── Protected routes ───────────────────────────────────────────────────────
  {
    element: <AuthGuard />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: ROUTES.DASHBOARD,       element: <DashboardPage /> },
          { path: ROUTES.PROFILE,         element: <ProfilePage /> },
          { path: ROUTES.CLASSES,         element: <ClassesPage /> },
          { path: ROUTES.CLASS_DETAIL,    element: <ClassDetailPage /> },
          { path: ROUTES.CONTENT,         element: <ContentPage /> },
          { path: ROUTES.CONTENT_DETAIL,  element: <ContentDetailPage /> },
          { path: ROUTES.PLAYGROUND,      element: <PlaygroundPage /> },
          { path: ROUTES.SRS,             element: <SrsPage /> },
          { path: ROUTES.UML,             element: <UmlPage /> },
          { path: ROUTES.WBS,             element: <WbsPage /> },

          // Admin-only routes
          {
            element: <RoleGuard allowedRoles={["SuperAdmin"]} />,
            children: [
              { path: ROUTES.ADMIN,          element: <AdminDashboardPage /> },
              { path: ROUTES.ADMIN_USERS,    element: <AdminUsersPage /> },
              { path: ROUTES.ADMIN_FEATURES, element: <AdminFeaturesPage /> },
            ],
          },
        ],
      },
    ],
  },

  // ─── 404 ────────────────────────────────────────────────────────────────────
  { path: "*", element: <NotFoundPage /> },
]);
