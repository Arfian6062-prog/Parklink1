/** Satu sumber data: state React + localStorage (bila tersedia). */
import { useCallback, useRef, useState } from 'react';
import { Db, sampleDb } from './model';

const KEY = 'parklink.db.v3';

function load(): Db {
  try {
    const d = JSON.parse(window.localStorage.getItem(KEY) ?? 'null');
    if (d && Array.isArray(d.students) && Array.isArray(d.cards) && Array.isArray(d.sessions) && Array.isArray(d.logs)) return d;
  } catch { /* penyimpanan tidak tersedia atau rusak */ }
  return sampleDb();
}

/** false bila data tidak bisa disimpan. Saat penuh, foto sesi lama yang selesai dikorbankan dulu. */
function save(db: Db): boolean {
  let data = db;
  for (let i = 0; i < 2; i++) {
    try { window.localStorage.setItem(KEY, JSON.stringify(data)); return true; }
    catch {
      data = { ...db, sessions: db.sessions.map((s, n) => (n > 10 && s.status === 'COMPLETED' ? { ...s, entryPhoto: '', exitPhoto: '' } : s)) };
    }
  }
  return false;
}

export function useDb() {
  const [db, setDb] = useState<Db>(load);
  const [persisted, setPersisted] = useState(true);
  const ref = useRef(db);
  const commit = useCallback((next: Db) => { ref.current = next; setDb(next); setPersisted(save(next)); }, []);
  const current = useCallback(() => ref.current, []);
  return { db, persisted, commit, current };
}
export type DbApi = ReturnType<typeof useDb>;
