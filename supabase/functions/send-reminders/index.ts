// @ts-nocheck
// Cada hora (pg_cron): actualiza el resumen del widget y envía los recordatorios push.
// Con { test: true } y la sesión del usuario: notificación de prueba.
import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { mergeSettings } from '../_shared/rules.js'
import { zonedNow } from '../_shared/dates.js'
import { buildMessage } from '../_shared/messages.js'
import { buildSnapshot } from '../_shared/snapshot.js'
import { hasAiKey } from '../_shared/ai-call.js'
import { generateCoach } from '../_shared/ai-coach.js'

const env = (k) => Deno.env.get(k) ?? ''
const admin = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } })
webpush.setVapidDetails(env('VAPID_SUBJECT') || 'mailto:indomable@example.com', env('VAPID_PUBLIC_KEY'), env('VAPID_PRIVATE_KEY'))

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
}
const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

async function sendTo(userId, payload) {
  const { data: subs } = await admin.from('push_subscriptions').select('*').eq('user_id', userId)
  let sent = 0
  for (const s of subs || []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 3600 })
      sent++
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await admin.from('push_subscriptions').delete().eq('id', s.id)
      else console.error('push error', e.statusCode, e.body)
    }
  }
  return sent
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const body = await req.json().catch(() => ({}))

  if (body.test) {
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
    const { data, error } = await admin.auth.getUser(jwt)
    if (error || !data?.user) return json({ error: 'unauthorized' }, 401)
    const sent = await sendTo(data.user.id, { title: '🐯 Kihap dice: ¡funciona!', body: 'Los recordatorios desde la nube están listos. ¡A por todas!', tag: 'test' })
    return json({ sent })
  }

  const secret = env('CRON_SECRET')
  if (!secret || req.headers.get('x-cron-secret') !== secret) return json({ error: 'unauthorized' }, 401)

  const { data: profiles, error } = await admin.from('profiles').select('id, data')
  if (error) return json({ error: error.message }, 500)
  const results = []
  for (const prof of profiles || []) {
    const settings = mergeSettings(prof.data || {})
    const { key, hour } = zonedNow(settings.timezone || 'America/Bogota')
    const { data: rows } = await admin.from('days').select('date, data').eq('user_id', prof.id).limit(5000)
    const days = Object.fromEntries((rows || []).map((r) => [r.date, r.data]))
    // 1) resumen para el widget
    const snap = buildSnapshot(days, settings, key, hour)
    await admin.from('widget_state').upsert({ user_id: prof.id, data: snap, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
    // 2) recordatorio push si toca
    const msg = buildMessage(settings, days, key, hour)
    // 3) domingo en la noche: Kihap analiza la semana con IA (una vez por semana)
    if (msg?.tag === 'weekly' && hasAiKey()) {
      try {
        const out = await generateCoach(admin, prof.id, settings, days, key, hour, { reuse: true })
        if (out?.note?.titulo) msg.body = `🧠 Kihap: ${out.note.titulo}\n${msg.body}`
        if (out?.usage) await admin.rpc('ai_bump', { p_user: prof.id, p_day: key, p_kind: 'coach_auto', p_in: out.usage.input, p_out: out.usage.output })
      } catch (e) {
        console.error('coach auto', e?.message)
      }
    }
    results.push({ hour, tag: msg?.tag ?? null, sent: msg ? await sendTo(prof.id, msg) : 0 })
  }
  return json({ ok: true, results })
})
