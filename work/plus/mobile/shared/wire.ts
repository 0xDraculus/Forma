import { xchacha20poly1305 } from '@noble/ciphers/chacha'
import { sha256 } from '@noble/hashes/sha256'
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils'
import { ledgerSchema, type Ledger } from './ledger'
export type Random = (length: number) => Uint8Array
export type Home = { host: string; port: string; code: string }
export function local(host: string) {
  const parts = host.split('.')
  if (
    parts.length !== 4 ||
    !parts.every((part) => /^(0|[1-9]\d{0,2})$/.test(part) && Number(part) < 256)
  )
    return false
  const [a, b] = parts.map(Number)
  return (
    a === 10 ||
    (a === 192 && b === 168) ||
    (a === 172 && b >= 16 && b <= 31) ||
    host === '127.0.0.1'
  )
}
export function address(h: Home) {
  if (!local(h.host) || !/^\d{1,5}$/.test(h.port) || +h.port < 1 || +h.port > 65535)
    throw Error('Enter a private IPv4 address and a valid port.')
  return 'http://' + h.host + ':' + Number(h.port) + '/v1/merge'
}
export function normalize(code: string) {
  const key = code.replace(/[ -]/g, '').toLowerCase()
  if (!/^[a-f0-9]{32}$/.test(key)) throw Error('Enter the 8 groups shown by the home bridge.')
  return key
}
function cipher(code: string, nonce: string, purpose: string) {
  const key = sha256(utf8ToBytes('forma/home/v1/' + normalize(code)))
  return xchacha20poly1305(key, hexToBytes(nonce), utf8ToBytes(purpose))
}
export type Packet = { nonce: string; body: string }
export function seal(rows: Ledger, code: string, random: Random, purpose = 'push'): Packet {
  const nonce = bytesToHex(random(24))
  const bytes = cipher(code, nonce, purpose).encrypt(utf8ToBytes(JSON.stringify(rows)))
  return { nonce, body: bytesToHex(bytes) }
}
export function unseal(packet: Packet, code: string, purpose = 'push') {
  if (
    typeof packet?.nonce !== 'string' ||
    !/^[a-f0-9]{48}$/.test(packet.nonce) ||
    typeof packet.body !== 'string'
  )
    throw Error('Unexpected home response.')
  const bytes = cipher(code, packet.nonce, purpose).decrypt(hexToBytes(packet.body))
  return ledgerSchema.parse(JSON.parse(new TextDecoder().decode(bytes)))
}
export async function exchange(home: Home, rows: Ledger, random: Random) {
  const url = address(home)
  const packet = seal(rows, home.code, random)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10000)
  try {
    let response
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(packet),
        credentials: 'omit',
        redirect: 'error',
        signal: controller.signal,
      })
    } catch {
      throw Error('Bridge unavailable. Check the Wi-Fi, host and port. Edits stay on this device.')
    }
    if (response.status === 401) throw Error('Pairing failed. Check the code on the host.')
    if (!response.ok)
      throw Error(
        'Sync paused (HTTP ' + response.status + '). Check host storage and device clocks.',
      )
    return unseal(await response.json(), home.code, 'reply/' + packet.nonce)
  } finally {
    clearTimeout(timer)
  }
}
