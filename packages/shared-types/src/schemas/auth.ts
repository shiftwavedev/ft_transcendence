import { z } from 'zod';

// Password validation regex (same as current)
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).+$/;

// Login schema
export const loginSchema = z
  .object({
    username: z.string().min(1, 'Username is required'),
    password: z.string().min(1, 'Password is required'),
  })
  .strict();

export type LoginInfos = z.infer<typeof loginSchema>;

// Register schema with custom validation
export const registerSchema = z
  .object({
    firstname: z.string().trim().min(1).max(50),
    lastname: z.string().trim().min(1).max(50),
    username: z.string().trim().min(3).max(30),
    password: z
      .string()
      .min(12, 'Password must be at least 12 characters')
      .max(128)
      .regex(
        PASSWORD_REGEX,
        'Password must contain lowercase, uppercase, digit, and special character'
      ),
    email: z.string().email().max(255),
    consentPrivacyPolicy: z.literal(true, {
      message: 'You must accept the privacy policy',
    }),
    language: z.enum(['en', 'fr', 'es']).optional().default('en'),
  })
  .strict();

export type RegisterInfos = z.infer<typeof registerSchema>;
