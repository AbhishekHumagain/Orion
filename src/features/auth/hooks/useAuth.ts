import { useMutation } from "@tanstack/react-query";
import { useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { authApi, usersApi, invitationsApi } from "@/api";
import { useAuthStore, normalizeUser } from "@/store";
import { getRefreshToken, storeTokens } from "@/api/session";
import { ROUTES, ROLES } from "@/lib/constants";
import type { AcceptInviteValues, LoginFormValues, RegisterFormValues } from "@/lib/validators";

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
      //    The interceptor attaches the new access token because it is stored
      //    first — together with its refresh token, so the pair always match
      storeTokens(tokens);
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

      // Students only. Teachers arrive through an invitation, which has its own
      // page and mutation (useAcceptInvite below).
      await usersApi.registerStudent(payload);

      // Auto-login after registration
      const tokens = await authApi.login({
        username: values.username,
        password: values.password,
      });

      storeTokens(tokens);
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
  const { clearSession } = useAuthStore();
  const navigate = useNavigate();

  return async () => {
    try {
      // Read at the moment of logging out: the refresh token is replaced on every
      // refresh, so one captured earlier may no longer be the session's current one.
      const refreshToken = getRefreshToken();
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

// ─── Accept a teacher invitation ──────────────────────────────────────────────

/**
 * Redeems an invitation token, then signs the new teacher in.
 *
 * Mirrors {@link useRegister}: the account is created and immediately used to sign in,
 * so the invitee never has to retype credentials they just chose. The email is not sent
 * — the server takes it from the invitation, so a token cannot create an account for a
 * different address.
 */
export function useAcceptInvite(token: string) {
  const { setSession } = useAuthStore();
  const navigate       = useNavigate();

  return useMutation({
    mutationFn: async (values: AcceptInviteValues) => {
      await invitationsApi.accept(token, {
        username:  values.username,
        firstName: values.firstName,
        lastName:  values.lastName,
        password:  values.password,
      });

      const tokens = await authApi.login({
        username: values.username,
        password: values.password,
      });

      storeTokens(tokens);
      const userInfo = await authApi.getUserInfo();

      return { tokens, userInfo };
    },

    onSuccess: ({ tokens, userInfo }) => {
      const user = normalizeUser(userInfo, tokens.access_token);
      setSession(tokens, user);
      navigate(ROUTES.DASHBOARD, { replace: true });
      toast.success(`Welcome to Orion, ${user.firstName}!`);
    },
  });
}
