import { useMutation } from "@tanstack/react-query";
import { useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { authApi } from "@/api";
import { useAuthStore } from "@/store";
import { ROUTES } from "@/lib/constants";
import type { LoginRequest, RegisterRequest } from "@/types";

export function useLogin() {
  const { setAuth } = useAuthStore();
  const navigate    = useNavigate();
  const location    = useLocation();
  const from        = (location.state as { from?: Location })?.from?.pathname ?? ROUTES.DASHBOARD;

  return useMutation({
    mutationFn: (body: LoginRequest) => authApi.login(body),
    onSuccess: ({ data }) => {
      setAuth(data.user, data.accessToken, data.refreshToken);
      navigate(from, { replace: true });
      toast.success(`Welcome back, ${data.user.firstName}!`);
    },
    onError: () => {
      toast.error("Invalid email or password.");
    },
  });
}

export function useRegister() {
  const { setAuth } = useAuthStore();
  const navigate    = useNavigate();

  return useMutation({
    mutationFn: (body: RegisterRequest) => authApi.register(body),
    onSuccess: ({ data }) => {
      setAuth(data.user, data.accessToken, data.refreshToken);
      navigate(ROUTES.DASHBOARD, { replace: true });
      toast.success("Account created! Welcome to Orion.");
    },
    onError: () => {
      toast.error("Registration failed. Please try again.");
    },
  });
}
