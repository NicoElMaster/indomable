// Llamadas a Claude desde las Edge Functions (Deno). La llave vive en el secreto ANTHROPIC_API_KEY.
import Anthropic from 'npm:@anthropic-ai/sdk@1.25.0'

export const AI_MODEL = Deno.env.get('AI_MODEL') || 'claude-opus-5-5'
export const hasAiKey = () => Boolean(Deno.env.get('ANTHROPIC_API_KEY'))
/** Modelo por función: AI_MODEL_CHAT, AI_MODEL_FOOD, AI_MODEL_ENGLISH, AI_MODEL_COACH (o AI_MODEL). */
export const modelFor = (action) => Deno.env.get(`AI_MODEL_${String(action).toUpperCase()}`) || AI_MODEL

let client = null
const getClient = () => (client ??= new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY'), maxRetries: 2, timeout: 120_000 }))

export class AiError extends Error {
  constructor(message, status = 500) {
    super(message)
    this.status = status
  }
}

/**
 * Una llamada a Claude. Con `schema` devuelve JSON validado (structured outputs).
 * Respaldo automático en el servidor si el modelo declina (fallbacks: "default").
 */
export async function askClaude({ system, messages, effort = 'medium', maxTokens = 8000, schema, model = AI_MODEL }) {
  const params = {
    model,
    max_tokens: maxTokens,
    system,
    messages,
    output_config: { effort, ...(schema ? { format: { type: 'json_schema', schema } } : {}) },
  }
  // Haiku no tiene respaldo en el servidor
  if (!model.startsWith('claude-haiku')) {
    params.betas = ['server-side-fallback-2026-07-01']
    params.fallbacks = 'default'
  }
  const res = await getClient().beta.messages.create(params)
  if (res.stop_reason === 'refusal') throw new AiError('Kihap no puede responder eso. Prueba a preguntarlo de otra forma.', 422)
  if (res.stop_reason === 'schema_enforcement_failed') throw new AiError('La respuesta no salió bien. Intenta de nuevo.', 502)
  const text = res.content
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim()
  if (schema && res.stop_reason === 'max_tokens') throw new AiError('La respuesta quedó incompleta. Intenta de nuevo.', 502)
  const u = res.usage || {}
  const usage = {
    input: (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0),
    output: u.output_tokens || 0,
    uncached: u.input_tokens || 0,
    cacheRead: u.cache_read_input_tokens || 0,
    cacheWrite: u.cache_creation_input_tokens || 0,
    thinking: u.output_tokens_details?.thinking_tokens ?? null,
  }
  let data = null
  if (schema) {
    try {
      data = JSON.parse(text)
    } catch {
      throw new AiError('La respuesta no salió bien. Intenta de nuevo.', 502)
    }
  }
  return { text, data, usage, model: res.model }
}

/** Mensaje claro para la app según el tipo de error (del más específico al más general). */
export function friendlyError(e) {
  if (e instanceof AiError) return [e.message, e.status]
  if (e instanceof Anthropic.AuthenticationError) return ['La llave de IA no es válida. Revísala en Supabase → Edge Functions → Secrets.', 500]
  if (e instanceof Anthropic.PermissionDeniedError) return ['Tu llave de IA no tiene permiso para este modelo.', 500]
  if (e instanceof Anthropic.RateLimitError) return ['Demasiadas solicitudes a la IA. Espera un minuto.', 429]
  if (e instanceof Anthropic.BadRequestError) return [`Solicitud rechazada por la IA: ${e.message}`, 400]
  if (e instanceof Anthropic.APIConnectionError) return ['No hubo conexión con la IA. Intenta de nuevo.', 503]
  if (e instanceof Anthropic.APIError) return [`Error de la IA (${e.status ?? '?'}). Intenta de nuevo.`, 502]
  return ['Error inesperado de la IA.', 500]
}
