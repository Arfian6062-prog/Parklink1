import React, { useEffect, useRef } from 'react';
import { Camera, CAM_LABEL } from './useCamera';
import type { Parking } from './useParking';
import { demoPhoto } from './photo';

const QUICK = ['F 6797 OB', 'B 1234 XYZ'];

export function CameraPanel({ cam, park }: { cam: Camera; park: Parking }) {
  const video = useRef<HTMLVideoElement>(null);
  const { status, stream, photo, result, error } = cam;
  const { sim, blur, mode, stage } = park.flow;
  useEffect(() => { if (video.current) video.current.srcObject = stream; }, [stream]);
  const locked = status === 'scanning';
  const demo = blur || !sim.trim() ? null : sim;

  return (
    <div className="camera" aria-label={'Kamera ' + (mode === 'ENTRY' ? 'masuk' : 'keluar')}>
      <div className="camhead">
        <h3>Kamera {mode === 'ENTRY' ? 'masuk' : 'keluar'}</h3>
        <span className={'pill ' + status} aria-live="polite">{CAM_LABEL[status]}</span>
      </div>
      <div className="viewfinder">
        <video ref={video} autoPlay playsInline muted hidden={!stream} />
        {!stream && <img src={photo ? photo.url : demoPhoto(demo)} alt={photo ? 'Foto kendaraan yang diambil' : 'Pratinjau simulasi kendaraan'} />}
        <div className={'reticle' + (locked ? ' scan' : '')} aria-hidden="true"><i /></div>
        <span className="source">{stream ? 'Kamera langsung' : photo ? { kamera: 'Foto kamera', upload: 'Foto upload', demo: 'Foto simulasi' }[photo.source] : 'Mode simulasi'}</span>
      </div>
      {error && <p className="camerror" role="alert">{error}</p>}

      <div className="simbox">
        <label htmlFor="simplate">Plat yang akan “dibaca” mock OCR</label>
        <input id="simplate" value={blur ? '' : sim} disabled={locked} maxLength={12} placeholder={blur ? 'Plat buram' : 'Ketik atau pilih plat'} autoComplete="off" onChange={(e) => park.setSim(e.target.value)} />
        <div className="chips">
          {QUICK.map((q) => <button type="button" key={q} disabled={locked} aria-pressed={!blur && sim === q} onClick={() => park.setSim(q)}>{q}</button>)}
          <button type="button" disabled={locked} aria-pressed={blur} onClick={() => park.setSim('', true)}>Plat buram</button>
        </div>
      </div>

      <div className="cambuttons">
        {stream || status === 'starting'
          ? <button className="btn ghost" onClick={cam.stop}>Matikan Kamera</button>
          : <button className="btn ghost" onClick={cam.start} disabled={locked || !!photo}>Aktifkan Kamera</button>}
        <button className="btn ghost" onClick={() => cam.capture(video.current, demo)} disabled={!!photo || status === 'starting' || (!stream && !demo && !blur)}>Ambil Foto</button>
        <button className="btn primary" onClick={park.scan} disabled={!photo || status !== 'captured' || (!blur && !sim.trim())}>Pindai Plat</button>
        <button className="btn ghost" onClick={park.retake} disabled={!photo || locked}>Ulangi Foto</button>
      </div>
      <label className="btn ghost upload">Upload Foto Kendaraan
        <input type="file" accept="image/*" disabled={locked} onChange={(e) => { const f = e.target.files?.[0]; if (f) { if (stage === 'confirm') park.retake(); cam.upload(f); } e.target.value = ''; }} />
      </label>

      <div className="plateread">
        <span>Hasil pembacaan</span>
        <strong className={status}>{status === 'read' ? result : status === 'unreadable' ? '? ???? ??' : '— ———— ——'}</strong>
      </div>
      <p className="muted note">OCR disimulasikan: hasil mengikuti isian di atas, bukan isi foto.</p>
    </div>
  );
}
