import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessLog, ResultCode, Vehicle } from './data';
import { checkCard, Identity, matchPlate, normalizeToken } from './validation';
import { AUTO_CLOSE_SECONDS } from './config';

export type Phase = 'idle' | 'scanning' | 'verifying' | 'await_plate' | 'matching' | 'granted' | 'denied';
export type GateState = 'closed' | 'opening' | 'open' | 'closing';
export type Profile = { name: string; npm: string; program: string; cardId: string; vehicle: Vehicle; accessTime: string };

export const VERIFY_STEPS = ['Membaca token NFC', 'Mencari identitas di database', 'Memuat data kendaraan'];
export const OPEN_MS = 2400;
export const CLOSE_MS = 2000;
const SCAN_MS = 1300;
const STEP_MS = 500;

export function useAccessSimulation(addLog: (e: AccessLog) => void) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [step, setStep] = useState(0);
  const [code, setCode] = useState<ResultCode | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [readPlate, setReadPlate] = useState<string | null>(null);
  const [gate, setGate] = useState<GateState>('closed');
  const [countdown, setCountdown] = useState(0);
  const [session, setSession] = useState(0);
  const timers = useRef<number[]>([]);
  const gateRef = useRef<GateState>('closed');
  const phaseRef = useRef<Phase>('idle');
  const pending = useRef<{ identity: Identity; input: string } | null>(null);

  const go = (p: Phase) => { phaseRef.current = p; setPhase(p); };
  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  const moveGate = (g: GateState) => { gateRef.current = g; setGate(g); };
  useEffect(() => clearTimers, []);

  const record = (entry: Omit<AccessLog, 'id' | 'time' | 'ok' | 'gate'>) => {
    const ok = entry.code === 'OK';
    addLog({ ...entry, ok, gate: ok ? 'Dibuka' : 'Tetap tertutup', time: new Date().toISOString(),
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
  };

  const wipe = () => {
    clearTimers(); pending.current = null;
    setProfile(null); setCode(null); setReadPlate(null); setStep(0); setCountdown(0);
  };

  const closeGate = useCallback(() => {
    if (gateRef.current === 'closed' || gateRef.current === 'closing') return;
    clearTimers(); setCountdown(0); moveGate('closing');
    later(() => moveGate('closed'), CLOSE_MS);
  }, []);

  /** Tahap 1: kartu ditempel. */
  const tap = useCallback((raw: string) => {
    wipe();
    setSession((s) => s + 1);
    const input = normalizeToken(raw) || '(kosong)';
    const begin = () => {
      go('scanning');
      later(() => go('verifying'), SCAN_MS);
      VERIFY_STEPS.forEach((_, i) => later(() => setStep(i + 1), SCAN_MS + STEP_MS * (i + 1)));
      later(() => {
        const res = checkCard(raw);
        if (res.ok === true) {
          pending.current = { identity: res.identity, input };
          go('await_plate');
        } else {
          setCode(res.code);
          go('denied');
          record({ input, code: res.code, plate: null, cardId: res.card?.cardId ?? null,
            npm: res.student?.npm ?? null, name: res.student?.name ?? null });
        }
      }, SCAN_MS + STEP_MS * VERIFY_STEPS.length + 200);
    };
    if (gateRef.current !== 'closed') {
      go('scanning'); moveGate('closing');
      later(() => { moveGate('closed'); begin(); }, CLOSE_MS);
    } else begin();
  }, [addLog]);

  /** Tahap 2: hasil OCR tiruan masuk; cocokkan lalu putuskan. */
  const submitPlate = useCallback((plate: string | null) => {
    const p = pending.current;
    if (phaseRef.current !== 'await_plate' || !p) return;
    setReadPlate(plate);
    go('matching');
    later(() => {
      const res = matchPlate(p.identity, plate);
      const { student, card } = p.identity;
      const result: ResultCode = res.ok === true ? 'OK' : res.code;
      pending.current = null;
      setCode(result);
      record({ input: p.input, code: result, plate, cardId: card.cardId, npm: student.npm, name: student.name });
      if (res.ok === true) {
        setProfile({ name: student.name, npm: student.npm, program: student.program, cardId: card.cardId,
          vehicle: res.vehicle, accessTime: new Date().toISOString() });
        go('granted');
        moveGate('opening');
        later(() => { moveGate('open'); setCountdown(AUTO_CLOSE_SECONDS); }, OPEN_MS);
      } else go('denied');
    }, 1100);
  }, [addLog]);

  useEffect(() => {
    if (countdown <= 0 || gate !== 'open') return;
    const t = window.setTimeout(() => (countdown === 1 ? closeGate() : setCountdown(countdown - 1)), 1000);
    return () => clearTimeout(t);
  }, [countdown, gate, closeGate]);

  const reset = useCallback(() => {
    wipe(); go('idle');
    if (gateRef.current !== 'closed') { moveGate('closing'); later(() => moveGate('closed'), CLOSE_MS); }
  }, []);

  const busy = phase === 'scanning' || phase === 'verifying' || phase === 'matching';
  return { phase, step, code, profile, readPlate, gate, countdown, session, busy, tap, submitPlate, reset, closeGate };
}

export type Simulation = ReturnType<typeof useAccessSimulation>;
