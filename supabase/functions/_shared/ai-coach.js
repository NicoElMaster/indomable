// Coach semanal: analiza la semana con Claude y guarda la nota (la usan la app y el reloj del domingo).
import { askClaude, modelFor } from './ai-call.js'
import { KIHAP_SYSTEM, coachContext, coachPrompt, SCHEMAS } from './ai-prompts.js'

export async function generateCoach(admin, userId, settings, days, key, hour, { reuse = false, store = true, model = modelFor('coach') } = {}) {
  const { mon, text } = coachContext(days, settings, key, hour)
  if (reuse) {
    const { data: prev } = await admin.from('ai_notes').select('data').eq('user_id', userId).eq('kind', 'coach').eq('ref', mon).order('created_at', { ascending: false }).limit(1).maybeSingle()
    if (prev?.data) return { note: prev.data, usage: null, reused: true }
  }
  const res = await askClaude({
    system: [
      { type: 'text', text: KIHAP_SYSTEM, cache_control: { type: 'ephemeral' } },
      { type: 'text', text: `Datos del atleta:\n${text}` },
    ],
    messages: [{ role: 'user', content: coachPrompt(mon) }],
    effort: 'high',
    maxTokens: 16000,
    schema: SCHEMAS.coach,
    model,
  })
  const note = { ...res.data, semana: mon, creado: new Date().toISOString() }
  if (store) await admin.from('ai_notes').insert({ user_id: userId, kind: 'coach', ref: mon, data: note })
  return { note, usage: res.usage, reused: false }
}
