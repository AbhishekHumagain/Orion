import { createBrowserRouter, Navigate } from "react-router-dom";
import { lazy } from "react";
import { AuthGuard }  from "./guards/AuthGuard";
import { RoleGuard }  from "./guards/RoleGuard";
import { FeatureGuard } from "./guards/FeatureGuard";
import { RouteError } from "@/components/shared/RouteError";
import { GuestGuard } from "./guards/GuestGuard";
import { ROUTES }     from "@/lib/constants";
import { PLAYGROUND_CATEGORIES } from "@/features/playground/categories";

// ─── Layouts ──────────────────────────────────────────────────────────────────
const AuthLayout = lazy(() => import("@/components/layout/AuthLayout").then((m) => ({ default: m.AuthLayout })));
const AppLayout  = lazy(() => import("@/components/layout/AppLayout").then((m) => ({ default: m.AppLayout })));

// ─── Auth pages ───────────────────────────────────────────────────────────────
const LoginPage        = lazy(() => import("@/features/auth/pages/LoginPage").then((m) => ({ default: m.LoginPage })));
const RegisterPage     = lazy(() => import("@/features/auth/pages/RegisterPage").then((m) => ({ default: m.RegisterPage })));
const AcceptInvitePage = lazy(() => import("@/features/auth/pages/AcceptInvitePage").then((m) => ({ default: m.AcceptInvitePage })));
const GoogleCallbackPage = lazy(() => import("@/features/auth/pages/GoogleCallbackPage").then((m) => ({ default: m.GoogleCallbackPage })));
const ForgotPage       = lazy(() => import("@/features/auth/pages/ForgotPasswordPage").then((m) => ({ default: m.ForgotPasswordPage })));

// ─── Dashboard ────────────────────────────────────────────────────────────────
const DashboardPage    = lazy(() => import("@/features/dashboard/pages/DashboardPage").then((m) => ({ default: m.DashboardPage })));

// ─── Content ──────────────────────────────────────────────────────────────────
const ContentPage = lazy(() => import("@/features/content/pages/ContentPage").then((m) => ({ default: m.ContentPage })));

// ─── Analytics ────────────────────────────────────────────────────────────────
const AnalyticsPage = lazy(() => import("@/features/analytics/pages/AnalyticsPage").then((m) => ({ default: m.AnalyticsPage })));

// ─── Playground ───────────────────────────────────────────────────────────────
const PlaygroundPage         = lazy(() => import("@/features/playground/pages/PlaygroundPage").then((m) => ({ default: m.PlaygroundPage })));
const PlaygroundCategoryPage = lazy(() => import("@/features/playground/pages/PlaygroundCategoryPage").then((m) => ({ default: m.PlaygroundCategoryPage })));

// ─── SDLC ─────────────────────────────────────────────────────────────────────
const SrsPage = lazy(() => import("@/features/sdlc/pages/SrsPage").then((m) => ({ default: m.SrsPage })));
const UmlPage = lazy(() => import("@/features/sdlc/pages/UmlPage").then((m) => ({ default: m.UmlPage })));
const WbsPage = lazy(() => import("@/features/sdlc/pages/WbsPage").then((m) => ({ default: m.WbsPage })));


// ─── Profile ──────────────────────────────────────────────────────────────────
const ProfilePage = lazy(() => import("@/features/profile/pages/ProfilePage").then((m) => ({ default: m.ProfilePage })));

// ─── Admin ────────────────────────────────────────────────────────────────────
const AdminDashboardPage = lazy(() => import("@/features/admin/pages/AdminDashboardPage").then((m) => ({ default: m.AdminDashboardPage })));
const AdminUsersPage     = lazy(() => import("@/features/admin/pages/AdminUsersPage").then((m) => ({ default: m.AdminUsersPage })));
const AdminInvitationsPage = lazy(() => import("@/features/admin/pages/AdminInvitationsPage").then((m) => ({ default: m.AdminInvitationsPage })));
const AdminContentPage   = lazy(() => import("@/features/admin/pages/AdminContentPage").then((m) => ({ default: m.AdminContentPage })));
const AdminFeaturesPage  = lazy(() => import("@/features/admin/pages/AdminFeaturesPage").then((m) => ({ default: m.AdminFeaturesPage })));

// ─── 404 ──────────────────────────────────────────────────────────────────────
const NotFoundPage = lazy(() => import("@/components/shared/NotFound").then((m) => ({ default: m.NotFound })));

// ─── Router ───────────────────────────────────────────────────────────────────
export const router = createBrowserRouter([
  {
    // One error screen for every route: a page that throws, or whose code cannot be
    // loaded because a deployment replaced it, lands here.
    errorElement: <RouteError />,
    children: [
  { path: ROUTES.HOME, element: <Navigate to={ROUTES.DASHBOARD} replace /> },

  // Public, and deliberately outside GuestGuard: an invitation link must render
  // whoever is holding it, including someone already signed in as another user.
  {
    element: <AuthLayout />,
    children: [
      { path: ROUTES.INVITE, element: <AcceptInvitePage /> },
      // The return leg of Google sign-in. Not behind GuestGuard: it is the page that
      // creates the session, and must finish doing so before anything redirects.
      { path: ROUTES.AUTH_CALLBACK, element: <GoogleCallbackPage /> },
    ],
  },

  // Guest-only (redirects away if already logged in)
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

  // Protected (requires auth)
  {
    element: <AuthGuard />,
    children: [
      {
        element: <AppLayout />,
        children: [
          // Home
          { path: ROUTES.DASHBOARD, element: <DashboardPage /> },

          // Profile
          { path: ROUTES.PROFILE, element: <ProfilePage /> },

          // Content Library
          { path: ROUTES.CONTENT, element: <ContentPage /> },

          // Programming Concepts — an index, then one route per subject.
          // Each feature sits behind its flag, which an administrator can switch off per role.
          {
            element: <FeatureGuard feature="Playground" />,
            children: [
              { path: ROUTES.PLAYGROUND, element: <PlaygroundPage /> },
              ...PLAYGROUND_CATEGORIES.map((c) => ({
                path:    c.path,
                element: <PlaygroundCategoryPage />,
              })),
            ],
          },

          // SDLC tools
          { element: <FeatureGuard feature="Srs" />, children: [{ path: ROUTES.SRS, element: <SrsPage /> }] },
          { element: <FeatureGuard feature="Uml" />, children: [{ path: ROUTES.UML, element: <UmlPage /> }] },
          { element: <FeatureGuard feature="Wbs" />, children: [{ path: ROUTES.WBS, element: <WbsPage /> }] },

          // Student progress — for the people who teach
          {
            element: <RoleGuard allowedRoles={["Teacher", "SuperAdmin"]} />,
            children: [
              // Analytics reports on Programming Concepts, so it goes when that does.
              { element: <FeatureGuard feature="Playground" />, children: [{ path: ROUTES.ANALYTICS, element: <AnalyticsPage /> }] },
            ],
          },

          // Admin-only
          {
            element: <RoleGuard allowedRoles={["SuperAdmin"]} />,
            children: [
              { path: ROUTES.ADMIN,          element: <AdminDashboardPage /> },
              { path: ROUTES.ADMIN_USERS,    element: <AdminUsersPage /> },
              { path: ROUTES.ADMIN_INVITES,  element: <AdminInvitationsPage /> },
              { path: ROUTES.ADMIN_CONTENT,  element: <AdminContentPage /> },
              { path: ROUTES.ADMIN_FEATURES, element: <AdminFeaturesPage /> },
            ],
          },
        ],
      },
    ],
  },

  { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
