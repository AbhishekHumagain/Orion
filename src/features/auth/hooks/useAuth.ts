import { useMutation } from "@tanstack/react-query";
import { useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { authApi, usersApi, invitationsApi } from "@/api";
import { useAuthStore, normalizeUser } from "@/store";
import { clearTokens, getRefreshToken, storeTokens } from "@/api/session";
import { apiErrorMessage, apiErrorStatus } from "@/lib/apiError";
import { ROUTES, ROLES } from "@/lib/constants";
import type { AcceptInviteValues, LoginFormValues, RegisterFormValues } from "@/lib/validators";

// ─── Shared sign-in ───────────────────────────────────────────────────────────

/**
 * Exchanges credentials for tokens and loads the user they belong to.
 *
 * The tokens have to be stored before the user can be fetched (the request needs them),
 * so if that fetch fails they are removed again: a token pair with no user behind it
 * would otherwise sit in storage and be picked up as a session on the next page load.
 */
async function signIn(username: string, password: string) {
  const tokens = await authApi.login({ username, password });
  storeTokens(tokens);

  try {
    const userInfo = await authApi.getUserInfo();
    return { tokens, userInfo };
  } catch (error) {
    clearTokens();
    throw error;
  }
}

/** The account exists, but signing in to it straight afterwards did not work. */
class AccountCreatedError extends Error {}

/** Creates an account with `create`, then signs in to it. */
async function createAccountAndSignIn(create: () => Promise<unknown>, username: string, password: string) {
  await create();

  try {
    return await signIn(username, password);
  } catch {
    // Reported separately from a failed creation: telling someone to "try again" would
    // send them into "that username already exists".
    throw new AccountCreatedError();
  }
}

// ─── Login ────────────────────────────────────────────────────────────────────

export function useLogin() {
  const { setSession }  = useAuthStore();
  const navigate        = useNavigate();
  const location        = useLocation();
  const from            = (location.state as { from?: Location })?.from?.pathname ?? ROUTES.DASHBOARD;

  return useMutation({
    mutationFn: ({ username, password }: LoginFormValues) => signIn(username, password),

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

    onError: (error) => {
      // Only a rejected credential is "invalid". An outage or a network failure is not
      // the user's mistake, and telling them their password is wrong sends them off to
      // reset one that works.
      const status = apiErrorStatus(error);
      toast.error(
        status === 400 || status === 401
          ? "Invalid username or password."
          : apiErrorMessage(error, "Could not sign you in. Please try again."),
      );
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
      return createAccountAndSignIn(
        () => usersApi.registerStudent(payload), values.username, values.password);
    },

    onSuccess: ({ tokens, userInfo }) => {
      const { setSession } = useAuthStore.getState();
      const user = normalizeUser(userInfo, tokens.access_token);
      setSession(tokens, user);
      navigate(ROUTES.DASHBOARD, { replace: true });
      toast.success(`Account created! Welcome to Orion, ${user.firstName}.`);
    },

    onError: (error: unknown) => {
      if (error instanceof AccountCreatedError) {
        navigate(ROUTES.LOGIN, { replace: true });
        toast.success("Your account was created. Please sign in.");
        return;
      }

      // 409 = username or email already in use
      toast.error(
        apiErrorStatus(error) === 409
          ? "An account with that username or email already exists."
          : apiErrorMessage(error, "Registration failed. Please try again."),
      );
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
    mutationFn: (values: AcceptInviteValues) =>
      createAccountAndSignIn(
        () => invitationsApi.accept(token, {
          username:  values.username,
          firstName: values.firstName,
          lastName:  values.lastName,
          password:  values.password,
        }),
        values.username, values.password),

    onSuccess: ({ tokens, userInfo }) => {
      const user = normalizeUser(userInfo, tokens.access_token);
      setSession(tokens, user);
      navigate(ROUTES.DASHBOARD, { replace: true });
      toast.success(`Welcome to Orion, ${user.firstName}!`);
    },

    onError: (error: unknown) => {
      if (error instanceof AccountCreatedError) {
        navigate(ROUTES.LOGIN, { replace: true });
        toast.success("Your account was created. Please sign in.");
        return;
      }

      toast.error(apiErrorMessage(error, "Could not accept the invitation. Please try again."));
    },
  });
}
