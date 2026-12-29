// Llama a la IA de Kihap (Edge Function "ai", que usa Claude en el servidor).
import { supabase, hasCloud } from './supabase'

export const aiAvailable = () => hasCloud

export async function callAi(action, payload = {}) {
  if (!hasCloud) throw Object.assign(new Error('La IA funciona con tu cuenta en la nube (la app instalada).'), { code: 'local' })
  const { data, error } = await supabase.functions.invoke('ai', { body: { action, ...payload } })
  if (error) {
    let msg = 'No pude hablar con Kihap. Revisa tu internet.'
    let code
    try {
      const j = await error.context?.json?.()
      if (j?.error) msg = j.error
      code = j?.code
    } catch {
      /* respuesta sin JSON */
    }
    throw Object.assign(new Error(msg), { code })
  }
  return data
}

/** Foto → JPEG en base64 (sin el prefijo data:). */
export async function imageToBase64(file, max = 1024, q = 0.8) {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', q).split(',')[1]
}
