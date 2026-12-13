// Field name → first message, from a failed zod parse (for forms kept in plain state)
import * as z from "zod/mini";

export function fieldErrors(error: z.core.$ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return errors;
}

// A form checked with its shared schema: the body to send, or what to fix
export type FormCheck<T> = { body?: T; errors: Record<string, string> };

export function checkForm<S extends z.core.$ZodType>(schema: S, input: unknown): FormCheck<z.output<S>> {
  const result = z.safeParse(schema, input);
  return result.success ? { body: result.data, errors: {} } : { errors: fieldErrors(result.error) };
}
