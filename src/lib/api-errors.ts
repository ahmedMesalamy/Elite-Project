/**
 * Pulls the useful message out of a Payload REST error response.
 *
 * Payload nests validation failures two levels down and puts a generic summary
 * on top, so the obvious `errors[0].message` reads "The following field is
 * invalid: email" — which tells a shopper trying to register with an address
 * they already used precisely nothing. The message they need is inside:
 *
 *   { errors: [{ message: 'The following field is invalid: email',
 *                data: { errors: [{ path: 'email',
 *                                   message: 'A user with the given email is
 *                                             already registered.' }] } }] }
 */
export type FieldError = { path: string; message: string }

type PayloadErrorBody = {
  errors?: {
    message?: string
    data?: { errors?: { path?: string; message?: string }[] }
  }[]
}

/** Every per-field error in the response, in the order Payload reported them. */
export function fieldErrors(body: unknown): FieldError[] {
  const errors = (body as PayloadErrorBody | null)?.errors
  if (!Array.isArray(errors)) return []

  return errors.flatMap((error) =>
    (error.data?.errors ?? []).flatMap((fieldError) =>
      typeof fieldError?.path === 'string' && typeof fieldError?.message === 'string'
        ? [{ path: fieldError.path, message: fieldError.message }]
        : [],
    ),
  )
}

/** True when the response says this email already belongs to an account. */
export function isDuplicateEmail(body: unknown): boolean {
  return fieldErrors(body).some(
    (error) =>
      error.path === 'email' &&
      // Payload's wording, matched loosely so a rephrasing upstream degrades to
      // the generic message rather than to a wrong one.
      /already\s+registered|duplicate|already\s+exists/i.test(error.message),
  )
}
