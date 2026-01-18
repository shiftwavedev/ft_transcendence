import type { ZodError, ZodSchema } from 'zod';

/**
 * Convert Zod errors to field-level error object
 *
 * @example
 * ```typescript
 * const result = schema.safeParse(data);
 * if (!result.success) {
 *   const errors = zodErrorsToFieldErrors(result.error);
 *   // { username: 'Username is required', email: 'Invalid email' }
 * }
 * ```
 */
export function zodErrorsToFieldErrors(error: ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  error.issues.forEach((issue) => {
    if (issue.path[0]) {
      fieldErrors[issue.path[0].toString()] = issue.message;
    }
  });
  return fieldErrors;
}

/**
 * Validate form data with Zod schema
 * Returns either validated data or field-level errors
 *
 * @param formData - FormData object from form submission
 * @param schema - Zod schema to validate against
 *
 * @example
 * ```typescript
 * const result = validateFormData(formData, loginSchema);
 * if (result.success) {
 *   await api.login(result.data);
 * } else {
 *   setFieldErrors(result.fieldErrors);
 * }
 * ```
 */
export function validateFormData<T>(
  formData: FormData,
  schema: ZodSchema<T>
): { success: true; data: T } | { success: false; fieldErrors: Record<string, string> } {
  const data = Object.fromEntries(formData);
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, fieldErrors: zodErrorsToFieldErrors(result.error) };
}
