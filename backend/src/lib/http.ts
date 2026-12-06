import { z } from 'zod'

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: Record<string, unknown>,
  ) {
    super(message)
  }
}

// Remove caracteres de controle e sinais de marcação; mantém acentos e apóstrofos.
export function clean(value: string): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export const text = (max: number, min = 1) =>
  z.string().max(max * 4).transform(clean).pipe(z.string().min(min).max(max))

export const optionalText = (max: number) =>
  z
    .string()
    .max(max * 4)
    .transform(clean)
    .pipe(z.string().max(max))
    .nullish()
    .transform(v => (v ? v : null))

// Valida o corpo/consulta e devolve só os campos conhecidos (o resto é descartado).
export function parse<S extends z.ZodType>(schema: S, data: unknown): z.infer<S> {
  const result = schema.safeParse(data ?? {})
  if (!result.success) {
    const fields: Record<string, string> = {}
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || '_'
      if (!fields[key]) fields[key] = issue.message
    }
    throw new HttpError(400, 'Dados inválidos. Confira os campos e tente de novo.', { fields })
  }
  return result.data
}
