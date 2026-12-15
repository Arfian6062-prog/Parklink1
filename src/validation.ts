/** Logika validasi murni (tanpa UI): NFC -> database -> plat nomor -> keputusan. */
import { CARDS, STUDENTS, VEHICLES, NfcCard, Student, Vehicle, ResultCode } from './data';

export const normalizeToken = (raw: string): string => raw.trim().toUpperCase();
export const normalizePlate = (p: string): string => p.toUpperCase().replace(/[^A-Z0-9]/g, '');

export type Identity = { card: NfcCard; student: Student; vehicles: Vehicle[] };
export type CardCheck =
  | { ok: true; identity: Identity }
  | { ok: false; code: ResultCode; card?: NfcCard; student?: Student };

/** Pembaca menerima token kartu atau Card ID. */
export function checkCard(raw: string): CardCheck {
  const key = normalizeToken(raw);
  if (!key) return { ok: false, code: 'EMPTY' };
  const card = CARDS.find((c) => c.token === key || c.cardId === key);
  if (!card) return { ok: false, code: 'UNKNOWN' };
  const student = STUDENTS.find((s) => s.npm === card.npm);
  if (!student) return { ok: false, code: 'UNKNOWN', card };
  if (card.status !== 'Aktif') return { ok: false, code: 'INACTIVE', card, student };
  if (student.status !== 'Aktif') return { ok: false, code: 'STUDENT', card, student };
  return { ok: true, identity: { card, student, vehicles: VEHICLES.filter((v) => v.npm === student.npm) } };
}

export type PlateCheck = { ok: true; vehicle: Vehicle } | { ok: false; code: 'UNREADABLE' | 'MISMATCH' };

export function matchPlate(identity: Identity, read: string | null): PlateCheck {
  if (!read || !normalizePlate(read)) return { ok: false, code: 'UNREADABLE' };
  const vehicle = identity.vehicles.find((v) => normalizePlate(v.plate) === normalizePlate(read));
  return vehicle ? { ok: true, vehicle } : { ok: false, code: 'MISMATCH' };
}

export const DENY_HINT: Record<Exclude<ResultCode, 'OK'>, string> = {
  EMPTY: 'Pilih kartu demo atau ketik token.',
  UNKNOWN: 'Kartu ini tidak ada di database demo.',
  INACTIVE: 'Hubungi petugas parkir untuk mengaktifkan kembali.',
  STUDENT: 'Status mahasiswa harus aktif untuk memakai parkir.',
  UNREADABLE: 'Arahkan kamera ke plat, lalu tap ulang kartu.',
  MISMATCH: 'Kendaraan ini tidak terdaftar atas pemegang kartu.',
};

export const formatTime = (d: Date | string): string =>
  new Date(d).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
export const formatDate = (d: Date | string): string =>
  new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
