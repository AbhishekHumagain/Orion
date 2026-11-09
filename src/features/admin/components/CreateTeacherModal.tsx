import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { createTeacherSchema, type CreateTeacherValues } from "@/lib/validators";
import { useCreateTeacher } from "../hooks/useInvitations";

interface Props {
  open:    boolean;
  onClose: () => void;
}

/**
 * Creates a teacher account outright, with the administrator setting the first password.
 *
 * The alternative to inviting someone — useful when onboarding in person. Inviting is
 * preferable where possible, since it avoids an administrator ever knowing the
 * teacher's password.
 */
export function CreateTeacherModal({ open, onClose }: Props) {
  const createTeacher = useCreateTeacher();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateTeacherValues>({ resolver: zodResolver(createTeacherSchema) });

  const close = () => {
    reset();
    onClose();
  };

  const submit = (values: CreateTeacherValues) =>
    createTeacher.mutate(values, { onSuccess: close });

  return (
    <Modal
      open={open}
      onClose={close}
      title="Create a teacher account"
      footer={
        <>
          <Button variant="ghost" onClick={close}>Cancel</Button>
          <Button onClick={handleSubmit(submit)} loading={createTeacher.isPending}>
            Create account
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
          <p className="text-sm text-slate-600">
            You will be setting this person's password. Prefer sending an invitation so
            they choose their own.
          </p>
        </div>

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
          {...register("username")}
          label="Username"
          placeholder="jane_doe"
          autoComplete="off"
          helperText="Letters, numbers, dots, hyphens and underscores only."
          error={errors.username?.message}
          required
        />

        <Input
          {...register("email")}
          label="Email address"
          type="email"
          placeholder="teacher@school.edu"
          autoComplete="off"
          error={errors.email?.message}
          required
        />

        <Input
          {...register("password")}
          label="Initial password"
          type="password"
          autoComplete="new-password"
          helperText="At least 8 characters. Ask them to change it after first sign-in."
          error={errors.password?.message}
          required
        />
      </form>
    </Modal>
  );
}
