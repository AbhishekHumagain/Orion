import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { EnvelopeIcon, LockClosedIcon } from "@heroicons/react/24/outline";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { loginSchema, type LoginFormValues } from "@/lib/validators";
import { ROUTES } from "@/lib/constants";
import { useLogin } from "../hooks/useAuth";

export function LoginPage() {
  const { mutate: login, isPending } = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  return (
    <div>
      <h2 className="heading-3 mb-1">Sign in</h2>
      <p className="body-sm mb-6">Welcome back — enter your credentials.</p>

      <form onSubmit={handleSubmit((v) => login(v))} className="space-y-4">
        <Input
          {...register("email")}
          label="Email"
          type="email"
          placeholder="you@university.edu"
          autoComplete="email"
          leftAddon={<EnvelopeIcon className="w-4 h-4" />}
          error={errors.email?.message}
          required
        />

        <Input
          {...register("password")}
          label="Password"
          type="password"
          placeholder="••••••••"
          autoComplete="current-password"
          leftAddon={<LockClosedIcon className="w-4 h-4" />}
          error={errors.password?.message}
          required
        />

        <div className="flex items-center justify-end">
          <Link to={ROUTES.FORGOT} className="text-sm text-primary-600 hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" fullWidth loading={isPending}>
          Sign in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Don't have an account?{" "}
        <Link to={ROUTES.REGISTER} className="text-primary-600 font-medium hover:underline">
          Create one
        </Link>
      </p>
    </div>
  );
}
