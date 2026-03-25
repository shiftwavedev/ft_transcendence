import { z } from 'zod';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).+$/;

// Edit profile schema (all optional)
export const editProfileSchema = z
  .object({
    firstname: z.string().trim().min(1).max(50).optional(),
    lastname: z.string().trim().min(1).max(50).optional(),
    username: z.string().trim().min(3).max(30).optional(),
    email: z.string().trim().email().max(255).optional(),
    language: z.enum(['en', 'fr', 'es']).optional(),
  })
  .strict();

export type EditProfileRequest = z.infer<typeof editProfileSchema>;

// Change password schema with password matching
export const changePasswordSchema = z
  .object({
    oldPassword: z.string().min(1),
    newPassword: z
      .string()
      .min(12)
      .max(128)
      .regex(
        PASSWORD_REGEX,
        'Password must contain lowercase, uppercase, digit, and special character'
      ),
    newPasswordConfirm: z.string(),
  })
  .strict()
  .refine((data) => data.newPassword === data.newPasswordConfirm, {
    message: 'New password and confirmation do not match',
    path: ['newPasswordConfirm'], // Error on confirmation field
  });

export type ChangePasswordRequest = z.infer<typeof changePasswordSchema>;

// Delete account schema
export const deleteAccountSchema = z
  .object({
    password: z.string().min(1),
  })
  .strict();

export type DeleteAccountRequest = z.infer<typeof deleteAccountSchema>;
