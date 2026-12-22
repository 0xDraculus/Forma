import { schema, type Data } from './model.ts'
import { seed } from './seed.ts'
export interface Repository {
  load(): { data: Data; persist: boolean; warning: string }
  save(data: Data, persist: boolean): void
}
export const key = 'forma:v1'
export function localRepository(storage: () => Storage): Repository {
  return {
    load() {
      try {
        const raw = storage().getItem(key)
        if (raw === 'session') return { data: seed(false), persist: false, warning: '' }
        return { data: raw ? schema.parse(JSON.parse(raw)) : seed(), persist: true, warning: '' }
      } catch {
        return {
          data: seed(false),
          persist: false,
          warning:
            'Cannot read your saved data. Changes are temporary. Export a backup before closing.',
        }
      }
    },
    save(data, persist) {
      storage().setItem(key, persist ? JSON.stringify(data) : 'session')
    },
  }
}
const utf = new TextEncoder()
const encode = (value: ArrayBuffer | Uint8Array) => {
  const a = new Uint8Array(value)
  let s = ''
  for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192))
  return btoa(s)
}
const decode = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
async function derive(pass: string, salt: Uint8Array<ArrayBuffer>) {
  if (!crypto.subtle)
    throw Error('Encryption needs a secure context. Use the offline file or localhost.')
  const material = await crypto.subtle.importKey('raw', utf.encode(pass), 'PBKDF2', false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}
export async function backup(data: Data, pass?: string) {
  const json = JSON.stringify(data)
  if (pass === undefined) return json
  if (pass.length < 10) throw Error('Use a passphrase with at least 10 characters.')
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12))
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await derive(pass, salt),
    utf.encode(json),
  )
  return JSON.stringify({
    format: 'forma-aes-v1',
    salt: encode(salt),
    iv: encode(iv),
    content: encode(encrypted),
  })
}
export async function restore(raw: string, pass: string, requireEncryption = false): Promise<Data> {
  if (raw.length > 16000000) throw Error('Choose a backup smaller than 16 MB.')
  let payload
  try {
    payload = JSON.parse(raw)
  } catch {
    throw Error('Choose a valid Forma JSON backup.')
  }
  if (payload?.format === 'forma-aes-v1') {
    if (!pass) throw Error('Enter the passphrase for this backup.')
    try {
      const bytes = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: decode(payload.iv) },
        await derive(pass, decode(payload.salt)),
        decode(payload.content),
      )
      payload = JSON.parse(new TextDecoder().decode(bytes))
    } catch {
      throw Error('Cannot decrypt this backup. Check the passphrase and file.')
    }
  } else if (requireEncryption) throw Error('The endpoint must return an encrypted Forma backup.')
  const parsed = schema.safeParse(payload)
  if (!parsed.success)
    throw Error('This backup has invalid or missing data. Choose a different Forma backup.')
  return parsed.data
}
export function endpoint(input: string) {
  let u: URL
  try {
    u = new URL(input)
  } catch {
    throw Error('Enter a full HTTPS or localhost URL.')
  }
  if (
    u.username ||
    u.password ||
    u.hash ||
    u.search ||
    !(
      u.protocol === 'https:' ||
      (u.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname))
    )
  )
    throw Error('Use HTTPS or local HTTP without credentials, query parameters or fragments.')
  return u.href
}
export async function transfer(url: string, body?: string) {
  const response = await fetch(endpoint(url), {
    method: body ? 'PUT' : 'GET',
    body,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(15000),
  })
  if (!response.ok)
    throw Error('Transfer failed (HTTP ' + response.status + '). Check your server settings.')
  return body ? '' : response.text()
}
