/** Alur layar masuk/keluar dan palang. Aturan bisnis ada di parking.ts. */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Mode, Reason } from './model';
import { addLog, attemptExit, checkCard, createSession, normalizeCardId } from './parking';
import type { DbApi } from './store';
import type { Camera } from './useCamera';
import { AUTO_CLOSE_SECONDS } from './config';

export type Stage = 'select' | 'checking' | 'camera' | 'confirm' | 'done' | 'denied';
export type GateState = 'closed' | 'opening' | 'open' | 'closing';
export type Flow = {
  mode: Mode; stage: Stage; cardId: string; reason: Reason | null;
  plate: string | null; sessionId: string | null; sim: string; blur: boolean; run: number;
};
export const OPEN_MS = 2400;
export const CLOSE_MS = 2000;

const fresh = (mode: Mode, run: number): Flow =>
  ({ mode, stage: 'select', cardId: '', reason: null, plate: null, sessionId: null, sim: mode === 'ENTRY' ? 'F 6797 OB' : '', blur: false, run });

export function useParking({ current, commit }: DbApi, cam: Camera) {
  const [flow, setFlow] = useState<Flow>(() => fresh('ENTRY', 0));
  const [gate, setGate] = useState<GateState>('closed');
  const [countdown, setCountdown] = useState(0);
  const ref = useRef(flow);
  const gateRef = useRef<GateState>('closed');
  const gateTimer = useRef(0);
  const checkTimer = useRef(0);

  const patch = (p: Partial<Flow>) => { ref.current = { ...ref.current, ...p }; setFlow(ref.current); };
  const moveGate = (g: GateState) => { gateRef.current = g; setGate(g); };
  useEffect(() => () => { clearTimeout(gateTimer.current); clearTimeout(checkTimer.current); }, []);

  const closeGate = useCallback(() => {
    if (gateRef.current === 'closed' || gateRef.current === 'closing') return;
    clearTimeout(gateTimer.current); setCountdown(0); moveGate('closing');
    gateTimer.current = window.setTimeout(() => moveGate('closed'), CLOSE_MS);
  }, []);

  const openGate = () => {
    clearTimeout(gateTimer.current); setCountdown(0); moveGate('opening');
    gateTimer.current = window.setTimeout(() => { moveGate('open'); setCountdown(AUTO_CLOSE_SECONDS); }, OPEN_MS);
  };

  useEffect(() => {
    if (countdown <= 0 || gate !== 'open') return;
    const t = window.setTimeout(() => (countdown === 1 ? closeGate() : setCountdown(countdown - 1)), 1000);
    return () => clearTimeout(t);
  }, [countdown, gate, closeGate]);

  /** Mulai proses baru (juga untuk MASUK LAGI dan KELUAR). Riwayat tidak dihapus. */
  const begin = (mode: Mode, preset?: Partial<Flow>) => {
    clearTimeout(checkTimer.current); cam.stop(); cam.clear(); closeGate();
    ref.current = { ...fresh(mode, ref.current.run + 1), ...preset };
    setFlow(ref.current);
  };

  const pick = (rawId: string) => {
    const cardId = normalizeCardId(rawId);
    if (!cardId) return;
    clearTimeout(checkTimer.current); cam.clear(); closeGate();
    patch({ cardId, stage: 'checking', reason: null, plate: null, sessionId: null, run: ref.current.run + 1 });
    checkTimer.current = window.setTimeout(() => {
      const db = current();
      const res = checkCard(db, ref.current.mode, cardId);
      if (res.ok === true) patch({ stage: 'camera', sessionId: res.session?.id ?? null });
      else {
        patch({ stage: 'denied', reason: res.reason });
        commit(addLog(db, { type: ref.current.mode, cardId, npm: null, name: null, plate: null, reason: res.reason }));
      }
    }, 900);
  };

  const scan = () => {
    const { run, sim, blur } = ref.current;
    const photo = cam.photo?.url;
    if (!photo) return;
    patch({ reason: null, plate: null });
    cam.scan(blur || !sim.trim() ? null : sim.trim().toUpperCase(), (plate) => {
      const f = ref.current;
      if (f.run !== run || f.stage !== 'camera') return;
      const db = current();
      if (f.mode === 'ENTRY') {
        if (plate) return patch({ stage: 'confirm', plate });
        patch({ reason: 'UNREADABLE' });
        commit(addLog(db, { type: 'ENTRY', cardId: f.cardId, ...ownerOf(f.cardId), plate: null, reason: 'UNREADABLE' }));
        return;
      }
      const out = attemptExit(db, f.cardId, plate, photo);
      commit(out.db);
      if (out.reason === null) { patch({ stage: 'done', plate, sessionId: out.session!.id }); openGate(); }
      else patch({ plate, reason: out.reason });
    });
  };

  const ownerOf = (cardId: string) => {
    const db = current();
    const card = db.cards.find((c) => c.cardId === cardId);
    const s = db.students.find((x) => x.npm === card?.npm);
    return { npm: s?.npm ?? null, name: s?.name ?? null };
  };

  const confirmEntry = () => {
    const f = ref.current;
    if (f.stage !== 'confirm' || !f.plate || !cam.photo) return;
    const res = createSession(current(), f.cardId, f.plate, cam.photo.url);
    if ('error' in res) {
      patch({ stage: 'denied', reason: res.error });
      commit(addLog(current(), { type: 'ENTRY', cardId: f.cardId, npm: null, name: null, plate: f.plate, reason: res.error }));
      return;
    }
    commit(res.db);
    patch({ stage: 'done', sessionId: res.session.id });
    openGate();
  };

  const retake = () => {
    const wasCamera = cam.photo?.source === 'kamera';
    cam.clear(); patch({ stage: 'camera', plate: null, reason: null, run: ref.current.run + 1 });
    if (wasCamera) cam.start();
  };

  const setSim = (sim: string, blur = false) => {
    patch({ sim, blur, reason: null, ...(ref.current.stage === 'confirm' ? { stage: 'camera' as Stage, plate: null } : {}) });
    // Foto demo dan hasil lama tidak lagi sesuai dengan plat yang dipilih.
    if (cam.photo?.source === 'demo') cam.clear();
  };

  return { flow, gate, countdown, begin, pick, scan, confirmEntry, retake, setSim, closeGate };
}
export type Parking = ReturnType<typeof useParking>;
