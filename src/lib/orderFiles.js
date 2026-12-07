import { createClient } from '@/lib/supabase/client'
import { transliterate } from '@/lib/transliterate'

/**
 * Files a customer attaches to an order (logo, design, photo, PDF …).
 * Rules match the "order-files" storage bucket (migration 20261208100000).
 */
export const ORDER_FILE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'svg', 'pdf', 'ai', 'eps', 'psd', 'cdr', 'tif', 'tiff']
export const ORDER_FILE_ACCEPT = ORDER_FILE_EXTENSIONS.map((e) => `.${e}`).join(',')
export const MAX_ORDER_FILES = 5
export const MAX_ORDER_FILE_BYTES = 10 * 1024 * 1024

export function fileExtension(name = '') {
  const m = String(name).toLowerCase().match(/\.([a-z0-9]{1,5})$/)
  return m ? m[1] : ''
}

/** Problem with a chosen file, in Macedonian, or null when it's fine. */
export function orderFileProblem(file) {
  if (!ORDER_FILE_EXTENSIONS.includes(fileExtension(file.name))) {
    return `„${file.name}“: овој вид датотека не е дозволен (дозволени: слики, PDF, AI, EPS, PSD, CDR).`
  }
  if (file.size > MAX_ORDER_FILE_BYTES) return `„${file.name}“ е поголема од 10 MB.`
  return null
}

/** "Лого Фирма.PNG" → "logo-firma.png" (storage-safe, keeps the extension). */
function safeName(name) {
  const ext = fileExtension(name)
  const base = transliterate(String(name).replace(/\.[^.]+$/, ''))
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  return `${base || 'datoteka'}.${ext}`
}

/** "2,4 MB" / "350 KB" */
export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes)) return ''
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/**
 * Upload the files to the private bucket; returns [{ path, name, size, type }]
 * for the order. `onProgress(done, total)` after each file. Throws on failure.
 */
export async function uploadOrderFiles(files, onProgress) {
  const storage = createClient().storage.from('order-files')
  const uploaded = []
  for (const [i, file] of files.entries()) {
    const path = `uploads/${crypto.randomUUID()}/${safeName(file.name)}`
    const { error } = await storage.upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false })
    if (error) throw new Error(`„${file.name}“ не може да се прикачи. Обидете се повторно.`)
    uploaded.push({ path, name: file.name, size: file.size, type: file.type })
    onProgress?.(i + 1, files.length)
  }
  return uploaded
}
