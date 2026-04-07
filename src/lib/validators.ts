import { z } from "zod";

export const loginSchema = z.object({
  email:    z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z
  .object({
    firstName:       z.string().min(2, "First name is required"),
    lastName:        z.string().min(2, "Last name is required"),
    email:           z.string().email("Invalid email address"),
    password:        z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
    role:            z.enum(["Student", "Teacher", "Admin"]),
    classCode:       z.string().optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z
  .object({
    currentPassword:  z.string().min(1, "Current password is required"),
    newPassword:      z.string().min(8, "New password must be at least 8 characters"),
    confirmNewPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmNewPassword, {
    message: "Passwords do not match",
    path: ["confirmNewPassword"],
  });

export const createClassSchema = z.object({
  name:        z.string().min(3, "Class name must be at least 3 characters"),
  description: z.string().min(10, "Please add a brief description"),
});

export const enrollSchema = z.object({
  classCode: z.string().length(8, "Class code must be 8 characters"),
});

export type LoginFormValues      = z.infer<typeof loginSchema>;
export type RegisterFormValues   = z.infer<typeof registerSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
export type CreateClassValues    = z.infer<typeof createClassSchema>;
export type EnrollFormValues     = z.infer<typeof enrollSchema>;
