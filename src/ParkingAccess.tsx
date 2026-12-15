import React, { useRef } from 'react';
import { Gate3D } from './Gate3D';
import { CameraPanel } from './CameraPanel';
import { AccessLog, DEMO_CARD_OPTIONS, RESULT_LABEL, SCENARIOS } from './data';
import { DENY_HINT, formatDate, formatTime } from './validation';
import { Profile, Simulation, VERIFY_STEPS } from './useAccessSimulation';
import type { Camera } from './useCamera';

type Props = {
  sim: Simulation; cam: Camera; logs: AccessLog[];
  token: string; setToken: (t: string) => void;
  simId: string; setSimId: (s: string) => void;
  auto: boolean;
  onTap: () => void; onScenario: (card: string, sim: string) => void; onReset: () => void; onHistory: () => void;
};

const STAGES = ['Tap NFC', 'Database', 'Plat nomor', 'Palang'];

/** Status tiap tahap: done | now | fail | '' */
function stageState(sim: Simulation, i: number): string {
  const { phase, code } = sim;
  const failAt = code === 'UNREADABLE' || code === 'MISMATCH' ? 2 : code === 'EMPTY' ? 0 : 1;
  if (phase === 'denied') return i < failAt ? 'done' : i === failAt ? 'fail' : '';
  const at = { idle: -1, scanning: 0, verifying: 1, await_plate: 2, matching: 2, granted: 4 }[phase as 'idle'];
  return i < at ? 'done' : i === at ? 'now' : '';
}

export function ParkingAccess({ sim, cam, logs, token, setToken, simId, setSimId, auto, onTap, onScenario, onReset, onHistory }: Props) {
  const stageRef = useRef<HTMLElement>(null);
  const { phase, step, code, gate, countdown, busy, readPlate } = sim;
  const toStage = () => { const el = stageRef.current; if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth' }); };
  const toCamera = () => document.getElementById('kamera')?.scrollIntoView({ behavior: 'smooth' });
  const mine = logs.filter((l) => !l.sample).slice(0, 5);

  return (
    <div className="access">
      <section className="panel gatepanel" ref={stageRef} aria-label="Simulasi palang parkir">
        <Gate3D gate={gate} phase={phase} />
        <ol className="pipeline">{STAGES.map((s, i) => <li key={s} className={stageState(sim, i)}>{s}</li>)}</ol>
        <div className={'verdict ' + phase} aria-live="polite">
          {phase === 'idle' && <div><h2>Menunggu kartu</h2><p>Jalankan skenario demo, atau tempelkan kartu lalu pindai plat.</p></div>}
          {phase === 'scanning' && <div><h2>Membaca kartu…</h2><p>{gate === 'closing' ? 'Menutup palang sesi sebelumnya.' : 'Tahan kartu dekat pembaca.'}</p><div className="bar"><i /></div></div>}
          {phase === 'verifying' && (
            <div><h2>Memeriksa database</h2>
              <ul className="steps">{VERIFY_STEPS.map((s, i) => <li key={s} className={i < step ? 'done' : i === step ? 'now' : ''}>{s}</li>)}</ul>
            </div>)}
          {phase === 'await_plate' && (<>
            <div><h2>Kartu valid. Pindai plat</h2><p>{auto ? 'Kamera demo sedang memindai otomatis.' : 'Ambil gambar kendaraan, lalu tekan Pindai Plat Nomor.'}</p></div>
            <button className="btn ghost" onClick={toCamera}>Buka kamera</button></>)}
          {phase === 'matching' && <div><h2>Mencocokkan plat</h2><p>{readPlate ? `Terbaca ${readPlate}.` : 'Plat tidak terbaca.'}</p><div className="bar"><i /></div></div>}
          {phase === 'granted' && (<>
            <div><h2>ACCESS GRANTED</h2>
              <p>{gate === 'open' ? `Palang menutup otomatis dalam ${countdown} detik.` : gate === 'opening' ? 'Kartu dan plat cocok. Palang sedang naik.' : gate === 'closing' ? 'Palang sedang menutup.' : 'Palang sudah tertutup kembali.'}</p></div>
            {gate === 'open' && <button className="btn ghost" onClick={sim.closeGate}>Tutup palang</button>}</>)}
          {phase === 'denied' && code && code !== 'OK' && (
            <div><h2>ACCESS DENIED</h2><p><b>{RESULT_LABEL[code]}.</b> {DENY_HINT[code]}</p></div>)}
        </div>
      </section>

      <section className="panel reader" aria-label="Simulasi tap NFC">
        <h3>Skenario demo</h3>
        <div className="choices">
          {SCENARIOS.map((s) => (
            <button key={s.id} className={'choice ' + s.tone} disabled={busy} onClick={() => { toStage(); onScenario(s.card, s.sim); }}>
              <span>{s.label}</span><code>Jalankan</code>
            </button>))}
        </div>
        <h3 className="manual">Tap manual</h3>
        <div className={'tapzone ' + phase} aria-hidden="true">
          <div className="rings"><i /><i /><i /></div>
          <div className="card3d"><span className="chip" /><b>ParkLink</b><code>{token.trim().toUpperCase() || '—'}</code></div>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (!busy) { toStage(); onTap(); } }}>
          <label htmlFor="card">Kartu demo</label>
          <select id="card" value={DEMO_CARD_OPTIONS.includes(token) ? token : ''} disabled={busy} onChange={(e) => setToken(e.target.value)}>
            <option value="" disabled>Token ketikan sendiri</option>
            {DEMO_CARD_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <label htmlFor="token">Token atau Card ID</label>
          <input id="token" value={token} maxLength={24} disabled={busy} autoComplete="off" spellCheck={false} onChange={(e) => setToken(e.target.value)} />
          <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Memproses…' : 'Simulasikan Tap NFC'}</button>
          <button type="button" className="btn text" onClick={onReset} disabled={phase === 'idle' && gate === 'closed'}>Reset simulasi</button>
        </form>
      </section>

      <CameraPanel cam={cam} sim={sim} simId={simId} onSimId={setSimId} />

      <UserInfo profile={sim.profile} denied={phase === 'denied'} waiting={phase === 'await_plate' || phase === 'matching'} />

      <section className="panel history" aria-label="Riwayat sesi">
        <div className="camhead"><h3>Aktivitas terakhir Anda</h3><button className="btn ghost small" onClick={onHistory}>Lihat di Database</button></div>
        {mine.length === 0 ? <p className="muted">Belum ada percobaan akses.</p> : (
          <ul>{mine.map((e) => (
            <li key={e.id} className={e.ok ? 'ok' : 'bad'}><time>{formatTime(e.time)}</time><code>{e.input}{e.plate ? ' · ' + e.plate : ''}</code><span>{RESULT_LABEL[e.code]}</span></li>))}</ul>)}
      </section>
    </div>
  );
}

function UserInfo({ profile, denied, waiting }: { profile: Profile | null; denied: boolean; waiting: boolean }) {
  return (
    <section className="panel user" aria-label="Informasi pengguna">
      <h3>Informasi pengguna</h3>
      {!profile ? (
        <div className={'locked' + (denied ? ' denied' : '')}>
          <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
          <p>{denied ? 'Akses ditolak. Data pengguna tidak ditampilkan.' : waiting ? 'Menunggu plat nomor cocok. Data masih terkunci.' : 'Data terkunci sampai kartu dan plat nomor tervalidasi.'}</p>
        </div>
      ) : (
        <div className="profile">
          <div className="who">
            <div className="avatar" aria-hidden="true">MD</div>
            <div><span className="k">Nama mahasiswa</span><strong>{profile.name}</strong></div>
            <span className="badge">Aktif</span>
          </div>
          <dl>
            <div><dt>NPM</dt><dd><code>{profile.npm}</code></dd></div>
            <div><dt>Program studi</dt><dd>{profile.program}</dd></div>
            <div><dt>Plat nomor</dt><dd><code>{profile.vehicle.plate}</code></dd></div>
            <div><dt>Kendaraan</dt><dd>{profile.vehicle.brand}<small>{profile.vehicle.type}, {profile.vehicle.color}</small></dd></div>
            <div><dt>ID kartu</dt><dd><code>{profile.cardId}</code></dd></div>
            <div><dt>Waktu akses</dt><dd><code>{formatTime(profile.accessTime)}</code><small>{formatDate(profile.accessTime)}</small></dd></div>
            <div><dt>Status akses</dt><dd className="okt">Diizinkan</dd></div>
          </dl>
        </div>
      )}
    </section>
  );
}
