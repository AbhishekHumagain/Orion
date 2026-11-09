import { z } from "zod";

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z
  .object({
    username:        z.string()
                       .min(3, "Username must be at least 3 characters")
                       .max(50, "Username too long")
                       .regex(/^[a-zA-Z0-9._-]+$/, "Only letters, numbers, dots, hyphens and underscores"),
    email:           z.string().email("Invalid email address"),
    firstName:       z.string().min(2, "First name is required"),
    lastName:        z.string().min(2, "Last name is required"),
    password:        z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
    // Student is the only self-service role. Teacher accounts are created by
    // redeeming an admin invitation, so offering it here would be a dead end.
    role:            z.literal("Student").default("Student"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z
  .object({
    currentPassword:    z.string().min(1, "Current password is required"),
    newPassword:        z.string().min(8, "New password must be at least 8 characters"),
    confirmNewPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmNewPassword, {
    message: "Passwords do not match",
    path: ["confirmNewPassword"],
  });

// ─── Teacher invitations ──────────────────────────────────────────────────────

export const inviteTeacherSchema = z.object({
  email:     z.string().email("Invalid email address"),
  firstName: z.string().max(100, "First name too long").optional().or(z.literal("")),
  lastName:  z.string().max(100, "Last name too long").optional().or(z.literal("")),
  note:      z.string().max(500, "Note too long").optional().or(z.literal("")),
});

/** The invitee's side: they choose a username and password; the email is fixed by the invitation. */
export const acceptInviteSchema = z
  .object({
    username:        z.string()
                       .min(3, "Username must be at least 3 characters")
                       .max(50, "Username too long")
                       .regex(/^[a-zA-Z0-9._-]+$/, "Only letters, numbers, dots, hyphens and underscores"),
    firstName:       z.string().min(2, "First name is required"),
    lastName:        z.string().min(2, "Last name is required"),
    password:        z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

/** Admin creating a teacher directly, setting the initial password themselves. */
export const createTeacherSchema = z.object({
  username:  z.string()
               .min(3, "Username must be at least 3 characters")
               .max(50, "Username too long")
               .regex(/^[a-zA-Z0-9._-]+$/, "Only letters, numbers, dots, hyphens and underscores"),
  email:     z.string().email("Invalid email address"),
  firstName: z.string().min(2, "First name is required"),
  lastName:  z.string().min(2, "Last name is required"),
  password:  z.string().min(8, "Password must be at least 8 characters"),
});

// ─── Profile ──────────────────────────────────────────────────────────────────

export const profileDetailsSchema = z.object({
  firstName:   z.string().min(2, "First name is required").max(100, "First name too long"),
  lastName:    z.string().min(2, "Last name is required").max(100, "Last name too long"),
  nickName:    z.string().max(50, "Nickname too long").optional().or(z.literal("")),
  phoneNumber: z.string()
                 .max(30, "Phone number too long")
                 .regex(/^[0-9+()\-\s]*$/, "Only digits, spaces and + ( ) - are allowed")
                 .optional()
                 .or(z.literal("")),
});

export const preferencesSchema = z.object({
  localization:               z.enum(["English", "Nepali"]),
  isEmailNotificationEnabled: z.boolean(),
  isPushNotificationEnabled:  z.boolean(),
});

// ─── Classes ──────────────────────────────────────────────────────────────────

export const createClassSchema = z.object({
  name:        z.string().min(3, "Class name must be at least 3 characters"),
  description: z.string().min(10, "Please add a brief description"),
});

export const enrollSchema = z.object({
  classCode: z.string().length(8, "Class code must be 8 characters"),
});

// ─── Inferred types ───────────────────────────────────────────────────────────

export type LoginFormValues      = z.infer<typeof loginSchema>;
export type RegisterFormValues   = z.infer<typeof registerSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
export type CreateClassValues    = z.infer<typeof createClassSchema>;
export type EnrollFormValues     = z.infer<typeof enrollSchema>;
export type InviteTeacherValues  = z.infer<typeof inviteTeacherSchema>;
export type AcceptInviteValues   = z.infer<typeof acceptInviteSchema>;
export type CreateTeacherValues  = z.infer<typeof createTeacherSchema>;
export type ProfileDetailsValues = z.infer<typeof profileDetailsSchema>;
export type PreferencesValues    = z.infer<typeof preferencesSchema>;
