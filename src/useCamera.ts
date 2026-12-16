/** Kamera browser (getUserMedia) + mock OCR. Tidak ada pengenalan gambar sungguhan. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { demoPhoto, shrink } from './photo';

export type CamStatus = 'off' | 'starting' | 'live' | 'captured' | 'scanning' | 'read' | 'unreadable';
export type Source = 'kamera' | 'upload' | 'demo';
export const CAM_LABEL: Record<CamStatus, string> = {
  off: 'Kamera belum aktif', starting: 'Meminta izin kamera…', live: 'Kamera aktif', captured: 'Foto diambil',
  scanning: 'Memindai plat…', read: 'Plat berhasil dibaca', unreadable: 'Plat tidak terbaca',
};

export function useCamera() {
  const [status, setStatus] = useState<CamStatus>('off');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [photo, setPhoto] = useState<{ url: string; source: Source } | null>(null);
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
    setPhoto(null); setResult(null);
    setStatus(streamRef.current ? 'live' : 'off');
  }, []);

  const start = useCallback(async () => {
    setError(''); setPhoto(null); setResult(null); clearTimeout(timer.current);
    const fail = (msg: string) => { setError(msg + ' Pakai Upload Foto atau mode simulasi.'); setStatus('off'); };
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

  const take = (url: string, source: Source) => { clearTimeout(timer.current); setPhoto({ url, source }); setResult(null); setStatus('captured'); };

  const capture = useCallback((video: HTMLVideoElement | null, demoPlate: string | null) => {
    if (streamRef.current) {
      if (!video?.videoWidth) return setError('Gambar kamera belum siap. Coba lagi sebentar.');
      take(shrink(video, video.videoWidth, video.videoHeight), 'kamera');
      request.current++; release();
    } else take(demoPhoto(demoPlate), 'demo');
  }, []);

  const upload = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { request.current++; release(); setError(''); take(shrink(img, img.width, img.height), 'upload'); URL.revokeObjectURL(url); };
    img.onerror = () => { setError('File ini tidak bisa dibuka sebagai gambar. Gunakan JPG atau PNG.'); URL.revokeObjectURL(url); };
    img.src = url;
  }, []);

  /** Mock OCR: hasil = plat simulasi yang diisi operator, apa pun isi fotonya. */
  const scan = useCallback((simulated: string | null, done: (plate: string | null) => void) => {
    clearTimeout(timer.current);
    setStatus('scanning');
    timer.current = window.setTimeout(() => {
      setResult(simulated); setStatus(simulated ? 'read' : 'unreadable'); done(simulated);
    }, 1300);
  }, []);

  useEffect(() => () => { clearTimeout(timer.current); streamRef.current?.getTracks().forEach((t) => t.stop()); }, []);

  return { status, stream, photo, result, error, start, stop, clear, capture, upload, scan };
}
export type Camera = ReturnType<typeof useCamera>;
