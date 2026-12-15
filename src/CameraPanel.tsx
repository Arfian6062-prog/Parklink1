import React, { useEffect, useRef } from 'react';
import { Camera, CAM_LABEL } from './useCamera';
import type { Simulation } from './useAccessSimulation';
import { SIM_PLATES } from './data';

export const plateOf = (simId: string): string | null => SIM_PLATES.find((s) => s.id === simId)?.plate ?? null;

/** Gambar kendaraan demo (tampak belakang) dibuat dengan SVG. */
function DemoVehicle({ plate }: { plate: string | null }) {
  return (
    <svg viewBox="0 0 320 200" className="demoshot" role="img" aria-label={'Gambar demo kendaraan, plat ' + (plate ?? 'buram')}>
      <rect width="320" height="200" fill="#0A1224" />
      <path d="M0 160H320V200H0Z" fill="#16233F" />
      <rect x="74" y="42" width="172" height="112" rx="28" fill="#2A3A5E" />
      <rect x="98" y="54" width="124" height="34" rx="12" fill="#0E1830" />
      <rect x="86" y="98" width="30" height="13" rx="6" fill="#FF4D5E" />
      <rect x="204" y="98" width="30" height="13" rx="6" fill="#FF4D5E" />
      <rect x="92" y="148" width="30" height="26" rx="8" fill="#05080F" />
      <rect x="198" y="148" width="30" height="26" rx="8" fill="#05080F" />
      <g style={plate ? undefined : { filter: 'blur(4px)' }}>
        <rect x="104" y="112" width="112" height="34" rx="5" fill="#111" stroke="#EAF1FF" strokeWidth="2" />
        <text x="160" y="135" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="700" fontFamily="ui-monospace,monospace">{plate ?? '8 8B8B BB'}</text>
      </g>
    </svg>
  );
}

export function CameraPanel({ cam, sim, simId, onSimId }: { cam: Camera; sim: Simulation; simId: string; onSimId: (id: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const { status, stream, shot, result, error } = cam;
  useEffect(() => { if (video.current) video.current.srcObject = stream; }, [stream]);

  const waiting = sim.phase === 'await_plate';
  const canCapture = status !== 'starting' && status !== 'scanning' && !shot;
  const canScan = !!shot && status === 'captured' && !sim.busy;
  const locked = status === 'scanning' || sim.phase === 'matching';

  return (
    <section className={'panel camera' + (waiting ? ' waiting' : '')} id="kamera" aria-label="Kamera ANPR">
      <div className="camhead">
        <div><h3>Kamera ANPR</h3><p className="muted">Pemindai plat nomor, OCR disimulasikan</p></div>
        <span className={'pill ' + status} aria-live="polite">{CAM_LABEL[status]}</span>
      </div>

      <div className="viewfinder">
        <video ref={video} autoPlay playsInline muted hidden={!stream} />
        {!stream && shot?.kind === 'photo' && <img src={shot.url} alt="Gambar kendaraan yang ditangkap" />}
        {!stream && shot?.kind !== 'photo' && <DemoVehicle plate={shot ? shot.plate : plateOf(simId)} />}
        <div className={'reticle' + (status === 'scanning' ? ' scan' : '')} aria-hidden="true"><i /></div>
        <span className="source">{stream ? 'Kamera langsung' : shot?.kind === 'photo' ? (shot.source === 'upload' ? 'Foto upload' : 'Tangkapan kamera') : shot ? 'Gambar demo tertangkap' : 'Tampilan demo'}</span>
      </div>

      {error && <p className="camerror" role="alert">{error}</p>}

      <div className="plateread">
        <span>Hasil pembacaan (simulasi)</span>
        <strong className={status}>{status === 'read' ? result : status === 'unreadable' ? '? ???? ??' : '— ———— ——'}</strong>
      </div>

      <div className="cambuttons">
        {stream || status === 'starting'
          ? <button className="btn ghost" onClick={cam.stop}>Matikan Kamera</button>
          : <button className="btn ghost" onClick={cam.start} disabled={locked}>Aktifkan Kamera</button>}
        {shot
          ? <button className="btn ghost" onClick={cam.clear} disabled={locked}>Ambil Ulang</button>
          : <button className="btn ghost" onClick={() => cam.capture(video.current, plateOf(simId))} disabled={!canCapture}>Ambil Gambar</button>}
        <button className="btn primary" onClick={() => cam.scan(plateOf(simId), sim.submitPlate)} disabled={!canScan}>Pindai Plat Nomor</button>
      </div>

      <div className="camopts">
        <div>
          <label htmlFor="simplate">Plat yang disimulasikan</label>
          <select id="simplate" value={simId} disabled={locked} onChange={(e) => { onSimId(e.target.value); if (cam.shot?.kind === 'demo' || cam.result || cam.status === 'unreadable') cam.clear(); }}>
            {SIM_PLATES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>
        <label className="btn ghost upload">Upload Gambar Kendaraan
          <input type="file" accept="image/*" disabled={locked} onChange={(e) => { const f = e.target.files?.[0]; if (f) cam.upload(f); e.target.value = ''; }} />
        </label>
      </div>
      <p className="muted note">Prototype ini tidak mengenali isi gambar. Hasil baca mengikuti pilihan “Plat yang disimulasikan”. Gambar tidak dikirim atau disimpan.</p>
    </section>
  );
}
