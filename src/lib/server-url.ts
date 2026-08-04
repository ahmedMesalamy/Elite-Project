/**
 * The absolute base URL this app is reachable at.
 *
 * Lives in its own module because both server-only code (the email adapter,
 * Payload's `serverURL`) and client components (media URL normalisation) need
 * it — importing it from `lib/email` would pull nodemailer into the browser
 * bundle. `NEXT_PUBLIC_` so the value is inlined client-side too.
 */
export const SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
