import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { authApi } from "@/api";
import { ROUTES } from "@/lib/constants";
import toast from "react-hot-toast";

const schema = z.object({ email: z.string().email() });
type FormValues = z.infer<typeof schema>;

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async ({ email }: FormValues) => {
    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } catch {
      toast.error("Failed to send reset email. Try again.");
    }
  };

  if (sent) {
    return (
      <div className="text-center">
        <div className="w-12 h-12 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-6 h-6 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="heading-4">Check your email</h2>
        <p className="body-sm mt-2">We've sent a password reset link to your inbox.</p>
        <Link to={ROUTES.LOGIN} className="mt-6 inline-block text-sm text-primary-600 hover:underline">
          Back to login
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h2 className="heading-3 mb-1">Reset password</h2>
      <p className="body-sm mb-6">Enter your email and we'll send you a reset link.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          {...register("email")}
          label="Email"
          type="email"
          placeholder="you@university.edu"
          error={errors.email?.message}
          required
        />
        <Button type="submit" fullWidth loading={isSubmitting}>
          Send reset link
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        <Link to={ROUTES.LOGIN} className="text-primary-600 hover:underline">
          Back to login
        </Link>
      </p>
    </div>
  );
}
