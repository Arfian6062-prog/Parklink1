/** Kamera browser (getUserMedia) + OCR/ANPR TIRUAN. Tidak ada pengenalan gambar. */
import { useCallback, useEffect, useRef, useState } from 'react';

export type CamStatus = 'off' | 'starting' | 'live' | 'captured' | 'scanning' | 'read' | 'unreadable';
export type Shot = { kind: 'demo'; plate: string | null } | { kind: 'photo'; url: string; source: 'kamera' | 'upload' };

export const CAM_LABEL: Record<CamStatus, string> = {
  off: 'Kamera belum aktif', starting: 'Meminta izin kamera…', live: 'Kamera aktif', captured: 'Gambar tertangkap',
  scanning: 'Memindai plat…', read: 'Plat berhasil dibaca', unreadable: 'Plat tidak terbaca',
};

export function useCamera() {
  const [status, setStatus] = useState<CamStatus>('off');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [shot, setShot] = useState<Shot | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState('');
  const streamRef = useRef<MediaStream | null>(null);
  const request = useRef(0);
  const timer = useRef(0);

  const release = () => { streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; setStream(null); };

  const stop = useCallback(() => {
    request.current++; release();
    setStatus((s) => (s === 'live' || s === 'starting' ? 'off' : s));
  }, []);

  const clear = useCallback(() => {
    clearTimeout(timer.current);
    setShot(null); setResult(null);
    setStatus(streamRef.current ? 'live' : 'off');
  }, []);

  const start = useCallback(async () => {
    setError(''); setShot(null); setResult(null); clearTimeout(timer.current);
    const fail = (msg: string) => { setError(msg + ' Gunakan Upload gambar atau plat demo.'); setStatus('off'); };
    if (!navigator.mediaDevices?.getUserMedia) return fail('Kamera tidak tersedia di tampilan ini.');
    const id = ++request.current;
    setStatus('starting');
    const giveUp = window.setTimeout(() => { if (request.current === id) { request.current++; fail('Kamera tidak merespons.'); } }, 12000);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      if (request.current !== id) { s.getTracks().forEach((t) => t.stop()); return; }
      release(); streamRef.current = s; setStream(s); setStatus('live');
    } catch (e) {
      if (request.current !== id) return;
      const name = (e as DOMException)?.name;
      fail(name === 'NotAllowedError' || name === 'SecurityError' ? 'Izin kamera ditolak atau diblokir di tampilan ini.' : 'Kamera tidak bisa dibuka.');
    } finally { clearTimeout(giveUp); }
  }, []);

  const take = (next: Shot) => { clearTimeout(timer.current); setShot(next); setResult(null); setStatus('captured'); };

  /** Ambil Gambar: dari video bila kamera aktif, jika tidak dari tampilan demo. */
  const capture = useCallback((video: HTMLVideoElement | null, demoPlate: string | null) => {
    if (streamRef.current && video && video.videoWidth) {
      const c = document.createElement('canvas');
      c.width = 640; c.height = Math.round(640 * video.videoHeight / video.videoWidth);
      c.getContext('2d')!.drawImage(video, 0, 0, c.width, c.height);
      take({ kind: 'photo', url: c.toDataURL('image/jpeg', 0.85), source: 'kamera' });
      request.current++; release();
    } else take({ kind: 'demo', plate: demoPlate });
  }, []);

  const upload = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return setError('File harus berupa gambar.');
    const reader = new FileReader();
    reader.onload = () => { request.current++; release(); setError(''); take({ kind: 'photo', url: String(reader.result), source: 'upload' }); };
    reader.onerror = () => setError('Gambar tidak bisa dibaca.');
    reader.readAsDataURL(file);
  }, []);

  const captureDemo = useCallback((plate: string | null) => take({ kind: 'demo', plate }), []);

  /** OCR tiruan: "membaca" plat simulasi yang dipilih, apa pun isi gambarnya. */
  const scan = useCallback((simulatedPlate: string | null, done: (p: string | null) => void) => {
    clearTimeout(timer.current);
    setStatus('scanning');
    timer.current = window.setTimeout(() => {
      setResult(simulatedPlate); setStatus(simulatedPlate ? 'read' : 'unreadable'); done(simulatedPlate);
    }, 1400);
  }, []);

  useEffect(() => () => { clearTimeout(timer.current); streamRef.current?.getTracks().forEach((t) => t.stop()); }, []);

  return { status, stream, shot, result, error, start, stop, clear, capture, captureDemo, upload, scan };
}
export type Camera = ReturnType<typeof useCamera>;
