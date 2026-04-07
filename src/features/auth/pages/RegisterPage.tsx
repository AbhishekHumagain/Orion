import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { registerSchema, type RegisterFormValues } from "@/lib/validators";
import { ROUTES } from "@/lib/constants";
import { useRegister } from "../hooks/useAuth";

const roleOptions = [
  { value: "Student", label: "Student — I want to learn" },
  { value: "Teacher", label: "Teacher — I want to teach" },
];

export function RegisterPage() {
  const { mutate: register_, isPending } = useRegister();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({ resolver: zodResolver(registerSchema) });

  return (
    <div>
      <h2 className="heading-3 mb-1">Create account</h2>
      <p className="body-sm mb-6">Join Orion and start your SE journey.</p>

      <form onSubmit={handleSubmit((v) => register_(v))} className="space-y-4" noValidate>

        {/* Role selector — drives which API endpoint is called */}
        <Select
          {...register("role")}
          label="I am a"
          options={roleOptions}
          placeholder="Select your role"
          error={errors.role?.message}
          required
        />

        {/* Name row */}
        <div className="grid grid-cols-2 gap-3">
          <Input
            {...register("firstName")}
            label="First name"
            placeholder="Jane"
            autoComplete="given-name"
            error={errors.firstName?.message}
            required
          />
          <Input
            {...register("lastName")}
            label="Last name"
            placeholder="Doe"
            autoComplete="family-name"
            error={errors.lastName?.message}
            required
          />
        </div>

        <Input
          {...register("username")}
          label="Username"
          type="text"
          placeholder="jane_doe"
          autoComplete="username"
          helperText="Letters, numbers, dots, hyphens and underscores only."
          error={errors.username?.message}
          required
        />

        <Input
          {...register("email")}
          label="Email"
          type="email"
          placeholder="jane@university.edu"
          autoComplete="email"
          error={errors.email?.message}
          required
        />

        <Input
          {...register("password")}
          label="Password"
          type="password"
          placeholder="Min. 8 characters"
          autoComplete="new-password"
          error={errors.password?.message}
          required
        />

        <Input
          {...register("confirmPassword")}
          label="Confirm password"
          type="password"
          placeholder="••••••••"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          required
        />

        <Button type="submit" fullWidth loading={isPending}>
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link
          to={ROUTES.LOGIN}
          className="text-primary-700 font-medium hover:text-primary-900 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
