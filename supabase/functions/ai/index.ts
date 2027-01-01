// @ts-nocheck
// IA de Kihap (Claude): chat, foto del plato, práctica de inglés y coach semanal.
// Solo responde a la sesión del usuario (JWT de Supabase) y con límites diarios.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { mergeSettings, settingsFor, kcalOf, proteinOf } from '../_shared/rules.js'
import { zonedNow } from '../_shared/dates.js'
import { KIHAP_SYSTEM, LIMITS, SCHEMAS, buildContext, englishPrompt, foodPrompt } from '../_shared/ai-prompts.js'
import { AI_MODEL, askClaude, friendlyError, hasAiKey, modelFor } from '../_shared/ai-call.js'
import { generateCoach } from '../_shared/ai-coach.js'

const env = (k) => Deno.env.get(k) ?? ''
const admin = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } })
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
}
const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const clip = (s, n) => String(s ?? '').slice(0, n)

async function loadUser(userId) {
  const [{ data: prof }, { data: rows }] = await Promise.all([
    admin.from('profiles').select('data').eq('id', userId).maybeSingle(),
    admin.from('days').select('date, data').eq('user_id', userId).limit(5000),
  ])
  const settings = mergeSettings(prof?.data || {})
  const days = Object.fromEntries((rows || []).map((r) => [r.date, r.data]))
  return { settings, days }
}

async function usageToday(userId, day) {
  const { data } = await admin.from('ai_usage').select('kind, count, tokens_in, tokens_out').eq('user_id', userId).eq('day', day)
  return Object.fromEntries((data || []).map((r) => [r.kind, r]))
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const body = await req.json().catch(() => ({}))

  // Diagnóstico de costos (solo con la clave secreta del servidor): no cuenta para los límites
  const secret = env('CRON_SECRET')
  const diag = Boolean(body.diag && secret && req.headers.get('x-cron-secret') === secret)
  let user = null
  if (diag) {
    const { data: p } = await admin.from('profiles').select('id').limit(1).maybeSingle()
    user = p ? { id: p.id } : null
  } else {
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
    const { data: auth } = await admin.auth.getUser(jwt)
    user = auth?.user
  }
  if (!user) return json({ error: 'Inicia sesión para usar la IA.' }, 401)

  const action = body.action
  const { settings, days } = await loadUser(user.id)
  const { key, hour } = zonedNow(settings.timezone || 'America/Bogota')
  const used = await usageToday(user.id, key)

  if (action === 'status') {
    return json({
      key: hasAiKey(),
      model: AI_MODEL,
      models: Object.fromEntries(Object.keys(LIMITS).map((k) => [k, modelFor(k)])),
      limits: LIMITS,
      used: Object.fromEntries(Object.keys(LIMITS).map((k) => [k, used[k]?.count || 0])),
    })
  }
  if (!LIMITS[action]) return json({ error: 'Acción desconocida.' }, 400)
  if (!hasAiKey()) return json({ error: 'Falta conectar la llave de IA en Supabase (secreto ANTHROPIC_API_KEY).', code: 'no_key' }, 503)
  if (!diag && (used[action]?.count || 0) >= LIMITS[action]) return json({ error: `Llegaste al límite de hoy (${LIMITS[action]}). Mañana seguimos.`, code: 'limit' }, 429)

  const model = diag && body.model ? String(body.model) : modelFor(action)
  const t0 = Date.now()
  try {
    let result
    let usage
    if (action === 'chat') {
      const history = (Array.isArray(body.history) ? body.history : [])
        .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
        .slice(-12)
        .map((m) => ({ role: m.role, content: clip(m.content, 2000) }))
      while (history.length && history[0].role !== 'user') history.shift()
      const text = clip(body.text, 2000).trim()
      if (!text) return json({ error: 'Escribe algo para Kihap.' }, 400)
      const res = await askClaude({
        system: [
          { type: 'text', text: KIHAP_SYSTEM, cache_control: { type: 'ephemeral' } },
          { type: 'text', text: `Datos del atleta:\n${buildContext(days, settings, key, hour)}` },
        ],
        messages: [...history, { role: 'user', content: text }],
        effort: 'low',
        maxTokens: 8000,
        model,
      })
      result = { reply: res.text || '…' }
      usage = res.usage
    } else if (action === 'food') {
      const image = String(body.image || '')
      const text = clip(body.text, 600).trim()
      if (!text && (!image || image.length > 3_000_000)) return json({ error: image ? 'La foto no llegó bien. Intenta de nuevo.' : 'Cuéntame qué comiste.' }, 400)
      const today = days[key] || {}
      const sd = settingsFor(today, settings)
      const prompt = foodPrompt({ note: clip(body.note, 200), text, kcalGoal: sd.kcalGoal, kcalNow: kcalOf(today), protGoal: sd.proteinGoal, protNow: proteinOf(today) })
      const res = await askClaude({
        system: [{ type: 'text', text: KIHAP_SYSTEM, cache_control: { type: 'ephemeral' } }],
        messages: [
          {
            role: 'user',
            content: text
              ? [{ type: 'text', text: prompt }]
              : [
                  { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } },
                  { type: 'text', text: prompt },
                ],
          },
        ],
        effort: 'medium',
        maxTokens: 8000,
        schema: SCHEMAS.food,
        model,
      })
      result = res.data
      usage = res.usage
    } else if (action === 'english') {
      const sentence = clip(body.sentence, 500).trim()
      if (!sentence) return json({ error: 'Escribe una frase en inglés.' }, 400)
      const res = await askClaude({
        system: [{ type: 'text', text: KIHAP_SYSTEM, cache_control: { type: 'ephemeral' } }],
        messages: [{ role: 'user', content: englishPrompt({ word: clip(body.word, 60), meaning: clip(body.meaning, 80), sentence }) }],
        effort: 'low',
        maxTokens: 8000,
        schema: SCHEMAS.english,
        model,
      })
      result = res.data
      usage = res.usage
    } else if (action === 'coach') {
      const out = await generateCoach(admin, user.id, settings, days, key, hour, { store: !diag, model })
      result = out.note
      usage = out.usage
    }
    await admin.rpc('ai_bump', { p_user: user.id, p_day: key, p_kind: diag ? `diag_${action}` : action, p_in: usage?.input || 0, p_out: usage?.output || 0 })
    if (diag) return json({ result, usage, model, ms: Date.now() - t0 })
    return json(result)
  } catch (e) {
    console.error('ai', action, e?.status, e?.message)
    const [msg, status] = friendlyError(e)
    return json({ error: msg }, status)
  }
})
