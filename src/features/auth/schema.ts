import { z } from 'zod'

const email = z.string().trim().min(1, 'Enter your email.').email('Enter a valid email address.')

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password.'),
})

/** The same rules the server enforces, so most mistakes are caught before the round trip. */
export const registerSchema = z
  .object({
    name: z.string().trim().min(1, 'Tell us your name.').max(80, 'Keep it under 80 characters.'),
    email,
    password: z
      .string()
      .min(8, 'Use at least 8 characters for your password.')
      .refine((value) => /[A-Za-z]/.test(value) && /\d/.test(value), {
        message: 'Use at least one letter and one number in your password.',
      })
      .refine((value) => value.trim() === value, {
        message: 'Your password cannot start or end with a space.',
      })
      .refine((value) => new TextEncoder().encode(value).length <= 72, {
        message: 'Keep your password under 72 bytes.',
      }),
    age: z
      .number({ message: 'Enter your age in whole years.' })
      .int('Enter your age in whole years.')
      .min(16, 'Enter an age between 16 and 100.')
      .max(100, 'Enter an age between 16 and 100.'),
    occupation: z
      .string()
      .trim()
      .min(1, 'Tell us what you do.')
      .max(80, 'Keep it under 80 characters.'),
  })
  .refine((data) => data.password.toLowerCase() !== data.email.trim().toLowerCase(), {
    message: 'Your password cannot be your email address.',
    path: ['password'],
  })

export type LoginValues = z.infer<typeof loginSchema>
export type RegisterValues = z.infer<typeof registerSchema>
