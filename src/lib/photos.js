// Fotos de progreso: privadas en Supabase Storage (o en el celular en modo local).
import { supabase, hasCloud } from './supabase'

const DB = 'indomable-photos'
const idb = () =>
  new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore('p')
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
const tx = async (mode, fn) => {
  const db = await idb()
  return new Promise((res, rej) => {
    const t = db.transaction('p', mode)
    const req = fn(t.objectStore('p'))
    t.oncomplete = () => res(req?.result)
    t.onerror = () => rej(t.error)
  })
}

export async function compress(file, max = 1280, q = 0.82) {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((r) => c.toBlob(r, 'image/jpeg', q))
}

export async function savePhoto(userId, id, file) {
  const blob = await compress(file)
  if (hasCloud) {
    const path = `${userId}/${id}.jpg`
    const { error } = await supabase.storage.from('progress').upload(path, blob, { contentType: 'image/jpeg', upsert: true })
    if (error) throw error
    return path
  }
  await tx('readwrite', (s) => s.put(blob, id))
  return `local:${id}`
}

const cache = new Map()
export async function photoUrl(path) {
  if (cache.has(path)) return cache.get(path)
  let url = null
  if (path.startsWith('local:')) {
    const blob = await tx('readonly', (s) => s.get(path.slice(6)))
    if (blob) url = URL.createObjectURL(blob)
  } else {
    const { data, error } = await supabase.storage.from('progress').createSignedUrl(path, 3600)
    if (error) throw error
    url = data.signedUrl
  }
  cache.set(path, url)
  return url
}

export async function deletePhoto(path) {
  cache.delete(path)
  if (path.startsWith('local:')) return tx('readwrite', (s) => s.delete(path.slice(6)))
  const { error } = await supabase.storage.from('progress').remove([path])
  if (error) throw error
}
