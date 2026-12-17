// Rahasia yang dibutuhkan sistem asli:
// LADA      : dicampurkan ke kata sandi dan PIN sebelum disimpan. Kalau diganti, semua orang harus membuat sandi baru.
// VAPID_JWK : pasangan kunci untuk menandatangani pemberitahuan Web Push.
import { randomBytes, webcrypto } from 'node:crypto'

export async function rahasiaBaru() {
  const pasangan = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const { kty, crv, d, x, y } = await webcrypto.subtle.exportKey('jwk', pasangan.privateKey)
  return { LADA: randomBytes(32).toString('hex'), VAPID_JWK: JSON.stringify({ kty, crv, d, x, y }) }
}
