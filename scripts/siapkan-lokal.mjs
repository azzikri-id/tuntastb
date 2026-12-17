// Membuat .dev.vars (rahasia untuk server lokal) kalau belum ada. File ini tidak pernah masuk git.
import { existsSync, writeFileSync } from 'node:fs'
import { rahasiaBaru } from './rahasia.mjs'

if (existsSync('.dev.vars')) console.log('.dev.vars sudah ada, tidak diubah.')
else {
  const r = await rahasiaBaru()
  writeFileSync('.dev.vars', `LADA=${r.LADA}\nVAPID_JWK='${r.VAPID_JWK}'\n`)
  console.log('.dev.vars dibuat.')
}
