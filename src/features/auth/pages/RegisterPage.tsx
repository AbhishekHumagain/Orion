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
  { value: "Student", label: "Student" },
  { value: "Teacher", label: "Teacher" },
];

export function RegisterPage() {
  const { mutate: register_, isPending } = useRegister();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterFormValues>({ resolver: zodResolver(registerSchema) });

  const role = watch("role");

  return (
    <div>
      <h2 className="heading-3 mb-1">Create account</h2>
      <p className="body-sm mb-6">Join Orion and start learning.</p>

      <form onSubmit={handleSubmit((v) => register_(v))} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input
            {...register("firstName")}
            label="First name"
            placeholder="Jane"
            error={errors.firstName?.message}
            required
          />
          <Input
            {...register("lastName")}
            label="Last name"
            placeholder="Doe"
            error={errors.lastName?.message}
            required
          />
        </div>

        <Input
          {...register("email")}
          label="Email"
          type="email"
          placeholder="you@university.edu"
          error={errors.email?.message}
          required
        />

        <Select
          {...register("role")}
          label="I am a"
          options={roleOptions}
          placeholder="Select role"
          error={errors.role?.message}
          required
        />

        {role === "Student" && (
          <Input
            {...register("classCode")}
            label="Class code (optional)"
            placeholder="ABC12345"
            helperText="Enter the code your teacher provided."
            error={errors.classCode?.message}
          />
        )}

        <Input
          {...register("password")}
          label="Password"
          type="password"
          placeholder="Min. 8 characters"
          error={errors.password?.message}
          required
        />

        <Input
          {...register("confirmPassword")}
          label="Confirm password"
          type="password"
          placeholder="••••••••"
          error={errors.confirmPassword?.message}
          required
        />

        <Button type="submit" fullWidth loading={isPending}>
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link to={ROUTES.LOGIN} className="text-primary-600 font-medium hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
