import { useMutation } from "@tanstack/react-query";
import { useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { authApi, usersApi } from "@/api";
import { useAuthStore, normalizeUser } from "@/store";
import { ROUTES, ROLES } from "@/lib/constants";
import type { LoginFormValues, RegisterFormValues } from "@/lib/validators";

// ─── Login ────────────────────────────────────────────────────────────────────

export function useLogin() {
  const { setSession }  = useAuthStore();
  const navigate        = useNavigate();
  const location        = useLocation();
  const from            = (location.state as { from?: Location })?.from?.pathname ?? ROUTES.DASHBOARD;

  return useMutation({
    mutationFn: async ({ username, password }: LoginFormValues) => {
      // 1. Exchange credentials for Keycloak tokens
      const tokens = await authApi.login({ username, password });

      // 2. Immediately fetch OIDC userinfo to get name, email, roles
      //    The interceptor will attach the new access_token automatically
      //    because we set it in localStorage before this call
      localStorage.setItem("orion_access_token", tokens.access_token);
      const userInfo = await authApi.getUserInfo();

      return { tokens, userInfo };
    },

    onSuccess: ({ tokens, userInfo }) => {
      const user = normalizeUser(userInfo, tokens.access_token);
      setSession(tokens, user);
      // SuperAdmins land in the admin console; everyone else goes to their
      // intended destination (or the dashboard). A genuine deep-link in
      // `from` still wins for admins.
      const explicitFrom = (location.state as { from?: Location })?.from?.pathname;
      const target =
        user.role === ROLES.SUPER_ADMIN ? (explicitFrom ?? ROUTES.ADMIN) : from;
      navigate(target, { replace: true });
      toast.success(`Welcome back, ${user.firstName}!`);
    },

    onError: () => {
      toast.error("Invalid username or password.");
    },
  });
}

// ─── Register ─────────────────────────────────────────────────────────────────

export function useRegister() {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async (values: RegisterFormValues) => {
      const payload = {
        username:  values.username,
        email:     values.email,
        firstName: values.firstName,
        lastName:  values.lastName,
        password:  values.password,
      };

      // Route to role-specific endpoint
      if (values.role === "Teacher") {
        await usersApi.registerTeacher(payload);
      } else {
        await usersApi.registerStudent(payload);
      }

      // Auto-login after registration
      const tokens = await authApi.login({
        username: values.username,
        password: values.password,
      });

      localStorage.setItem("orion_access_token", tokens.access_token);
      const userInfo = await authApi.getUserInfo();

      return { tokens, userInfo };
    },

    onSuccess: ({ tokens, userInfo }) => {
      const { setSession } = useAuthStore.getState();
      const user = normalizeUser(userInfo, tokens.access_token);
      setSession(tokens, user);
      navigate(ROUTES.DASHBOARD, { replace: true });
      toast.success(`Account created! Welcome to Orion, ${user.firstName}.`);
    },

    onError: (error: unknown) => {
      // 409 = username or email already in use
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 409) {
        toast.error("An account with that username or email already exists.");
      } else {
        toast.error("Registration failed. Please try again.");
      }
    },
  });
}

// ─── Logout ───────────────────────────────────────────────────────────────────

export function useLogout() {
  const { clearSession, refreshToken } = useAuthStore();
  const navigate = useNavigate();

  return async () => {
    try {
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch {
      // best-effort — clear locally regardless
    } finally {
      clearSession();
      navigate(ROUTES.LOGIN, { replace: true });
      toast.success("Logged out successfully.");
    }
  };
}
