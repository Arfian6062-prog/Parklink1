/** Aturan parkir dan pengelolaan data: fungsi murni, tanpa UI. */
import type { CardStatus, Db, Log, Mode, NfcCard, Reason, Session, Student } from './model';

export const normalizeCardId = (v: string): string => v.trim().toUpperCase();
/** Hanya spasi/tanda baca dan huruf besar-kecil yang diabaikan. Karakter harus sama persis. */
export const normalizePlate = (v: string): string => v.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const samePlate = (a: string, b: string): boolean => normalizePlate(a) !== '' && normalizePlate(a) === normalizePlate(b);

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const activeSession = (db: Db, cardId: string): Session | undefined =>
  db.sessions.find((s) => s.cardId === cardId && s.status === 'INSIDE');

export type Check =
  | { ok: true; card: NfcCard; student: Student; session: Session | null }
  | { ok: false; reason: Reason };

export function checkCard(db: Db, mode: Mode, rawId: string): Check {
  const id = normalizeCardId(rawId);
  if (mode === 'EXIT') {
    const session = activeSession(db, id);
    if (!session) return { ok: false, reason: 'NO_SESSION' };
    const card = db.cards.find((c) => c.cardId === id) ?? { cardId: id, npm: session.npm, status: 'Aktif' as CardStatus };
    const student = db.students.find((s) => s.npm === session.npm) ?? { npm: session.npm, name: session.name, program: '-' };
    return { ok: true, card, student, session };
  }
  const card = db.cards.find((c) => c.cardId === id);
  const student = card && db.students.find((s) => s.npm === card.npm);
  if (!card || !student) return { ok: false, reason: 'UNKNOWN' };
  if (card.status !== 'Aktif') return { ok: false, reason: 'INACTIVE' };
  if (activeSession(db, id)) return { ok: false, reason: 'ALREADY_INSIDE' };
  return { ok: true, card, student, session: null };
}

export function addLog(db: Db, entry: Omit<Log, 'id' | 'time' | 'granted'>, now = new Date()): Db {
  const log: Log = { ...entry, id: uid(), time: now.toISOString(), granted: entry.reason === null };
  return { ...db, logs: [log, ...db.logs].slice(0, 300) };
}

export function createSession(db: Db, cardId: string, plate: string, photo: string, now = new Date()):
  { db: Db; session: Session } | { error: Reason } {
  const check = checkCard(db, 'ENTRY', cardId);
  if (check.ok === false) return { error: check.reason };
  if (!normalizePlate(plate)) return { error: 'UNREADABLE' };
  const day = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const seq = db.sessions.reduce((m, s) => Math.max(m, Number(s.id.split('-')[2]) || 0), 0) + 1;
  const session: Session = {
    id: `PS-${day}-${String(seq).padStart(3, '0')}`, cardId: check.card.cardId, npm: check.student.npm, name: check.student.name,
    entryPlate: plate.trim().toUpperCase(), entryPhoto: photo, entryTime: now.toISOString(),
    exitPlate: null, exitPhoto: null, exitTime: null, status: 'INSIDE',
  };
  const next = addLog({ ...db, sessions: [session, ...db.sessions] },
    { type: 'ENTRY', cardId: session.cardId, npm: session.npm, name: session.name, plate: session.entryPlate, reason: null }, now);
  return { db: next, session };
}

/** Keluar: selesaikan sesi hanya bila plat sama persis; selain itu sesi tidak diubah. */
export function attemptExit(db: Db, cardId: string, plate: string | null, photo: string, now = new Date()):
  { db: Db; session: Session | null; reason: Reason | null } {
  const session = activeSession(db, normalizeCardId(cardId)) ?? null;
  const reason: Reason | null = !session ? 'NO_SESSION' : !plate || !normalizePlate(plate) ? 'UNREADABLE'
    : samePlate(plate, session.entryPlate) ? null : 'MISMATCH';
  const done: Session | null = session && reason === null
    ? { ...session, exitPlate: plate!.trim().toUpperCase(), exitPhoto: photo, exitTime: now.toISOString(), status: 'COMPLETED' } : session;
  const sessions = done && reason === null ? db.sessions.map((s) => (s.id === done.id ? done : s)) : db.sessions;
  const next = addLog({ ...db, sessions }, { type: 'EXIT', cardId: normalizeCardId(cardId), npm: session?.npm ?? null,
    name: session?.name ?? null, plate: plate ? plate.trim().toUpperCase() : null, reason }, now);
  return { db: next, session: done, reason };
}

export type CardForm = { cardId: string; npm: string; name: string; program: string; status: CardStatus };

/** Tambah (editing = null) atau ubah kartu beserta data pemiliknya. */
export function saveCard(db: Db, form: CardForm, editing: string | null): { db: Db } | { error: string } {
  const cardId = normalizeCardId(form.cardId);
  const npm = form.npm.trim(), name = form.name.trim(), program = form.program.trim();
  if (!cardId || !npm || !name || !program) return { error: 'Semua kolom wajib diisi.' };
  const old = editing ? db.cards.find((c) => c.cardId === editing) : undefined;
  if (editing && !old) return { error: 'Kartu yang diedit sudah tidak ada.' };
  if (cardId !== editing && db.cards.some((c) => c.cardId === cardId)) return { error: `Nomor kartu ${cardId} sudah dipakai.` };
  if (cardId !== editing && activeSession(db, cardId)) return { error: `Nomor kartu ${cardId} masih punya sesi INSIDE.` };
  if (old && activeSession(db, old.cardId) && (cardId !== old.cardId || npm !== old.npm))
    return { error: 'Kendaraan kartu ini masih di dalam. Nomor kartu dan NPM/NIP baru bisa diubah setelah keluar.' };
  const owner = db.students.find((s) => s.npm === npm);
  // NPM milik orang lain tidak boleh tertimpa diam-diam.
  if (owner && old?.npm !== npm && owner.name.toLowerCase() !== name.toLowerCase())
    return { error: `NPM/NIP ${npm} sudah terdaftar atas nama ${owner.name}.` };

  const card: NfcCard = { cardId, npm, status: form.status };
  const cards = old ? db.cards.map((c) => (c.cardId === old.cardId ? card : c)) : [...db.cards, card];
  const student: Student = { npm, name, program };
  let students = owner ? db.students.map((s) => (s.npm === npm ? student : s)) : [...db.students, student];
  if (old && old.npm !== npm && !cards.some((c) => c.npm === old.npm)) students = students.filter((s) => s.npm !== old.npm);
  return { db: { ...db, cards, students } };
}

export function deleteCard(db: Db, cardId: string): { db: Db } | { error: string } {
  if (activeSession(db, cardId)) return { error: 'Kartu ini masih punya sesi INSIDE. Selesaikan proses keluar dulu.' };
  const card = db.cards.find((c) => c.cardId === cardId);
  const cards = db.cards.filter((c) => c.cardId !== cardId);
  const students = card && !cards.some((c) => c.npm === card.npm) ? db.students.filter((s) => s.npm !== card.npm) : db.students;
  return { db: { ...db, cards, students } };
}

export const studentStatus = (db: Db, npm: string): CardStatus =>
  db.cards.some((c) => c.npm === npm && c.status === 'Aktif') ? 'Aktif' : 'Nonaktif';

export const formatTime = (d: string): string => new Date(d).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
export const formatStamp = (d: string): string => `${new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${formatTime(d)}`;
