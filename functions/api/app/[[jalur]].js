// Semua alamat /api/app/* (sistem asli). Daftar rute dan izinnya ada di server/app/rute.js.
import { tangani } from '../../../server/app/rute.js'

export const onRequest = (konteks) => tangani(konteks)
