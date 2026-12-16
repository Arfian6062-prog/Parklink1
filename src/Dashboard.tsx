import React from 'react';
import { Db, Reason, REASON } from './model';
import { formatStamp, formatTime } from './parking';
import { CamStatus, CAM_LABEL } from './useCamera';
import type { GateState } from './useParking';

const GATE = { closed: 'Tertutup', opening: 'Sedang membuka', open: 'Terbuka', closing: 'Sedang menutup' };

export function Dashboard({ db, gate, camStatus, onDb, onTry }: { db: Db; gate: GateState; camStatus: CamStatus; onDb: (t: 'logs' | 'sessions') => void; onTry: () => void }) {
  const inside = db.sessions.filter((s) => s.status === 'INSIDE');
  const exits = db.sessions.length - inside.length;
  const denied = db.logs.filter((l) => !l.granted);
  const stats: [string, number, string][] = [
    ['Kartu terdaftar', db.cards.length, ''], ['Mahasiswa', db.students.length, ''], ['Kendaraan di area parkir', inside.length, 'live'],
    ['Total kendaraan masuk', db.sessions.length, 'ok'], ['Total kendaraan keluar', exits, 'ok'], ['Akses ditolak', denied.length, 'bad'],
  ];
  const bars: [string, number, boolean][] = [
    ['Masuk diterima', db.logs.filter((l) => l.granted && l.type === 'ENTRY').length, true],
    ['Keluar diterima', db.logs.filter((l) => l.granted && l.type === 'EXIT').length, true],
    ...(Object.keys(REASON) as Reason[]).map((r): [string, number, boolean] => [r === 'MISMATCH' ? 'Plat berbeda' : REASON[r].label, denied.filter((l) => l.reason === r).length, false]).filter((b) => b[1] > 0),
  ];
  const max = Math.max(1, ...bars.map((b) => b[1]));

  return (
    <div className="stack">
      <header className="pagehead row-head">
        <div><h1>Dashboard parkir</h1><p>Ringkasan langsung dari database demo di perangkat ini.</p></div>
        <button className="btn primary" onClick={onTry}>Buka Parking Access</button>
      </header>
      <ul className="stats">{stats.map(([label, n, t]) => <li key={label} className={t}><span>{label}</span><b>{n}</b></li>)}</ul>

      <section className="panel">
        <div className="camhead"><h3>Masih di dalam area parkir</h3><button className="btn ghost small" onClick={() => onDb('sessions')}>Semua sesi</button></div>
        {inside.length === 0 ? <p className="muted">Belum ada kendaraan di dalam.</p> : (
          <ul className="inside">{inside.map((s) => (
            <li key={s.id}>{s.entryPhoto && <img src={s.entryPhoto} alt={'Kendaraan ' + s.entryPlate} />}<strong>{s.entryPlate}</strong><b>{s.name}</b><small>Kartu {s.cardId} · masuk {formatTime(s.entryTime)}</small></li>))}</ul>)}
      </section>

      <div className="dashgrid">
        <section className="panel">
          <h3>Ringkasan aktivitas akses</h3>
          <ul className="chart">{bars.map(([label, n, ok]) => (
            <li key={label} title={`${label}: ${n}`}><span>{label}</span>
              <div className="track"><i className={ok ? 'ok' : 'bad'} style={{ width: `calc((100% - 30px) * ${n / max})` }} /><em>{n}</em></div></li>))}</ul>
        </section>
        <section className="panel">
          <h3>Status perangkat</h3>
          <ul className="devices">
            <li><i className={'dot ' + (camStatus === 'live' ? 'ok' : 'warn')} /><div><b>Kamera</b><small>{CAM_LABEL[camStatus]}. OCR disimulasikan.</small></div></li>
            <li><i className={'dot ' + (gate === 'closed' ? 'idle' : 'ok')} /><div><b>Gerbang (virtual)</b><small>{GATE[gate]}</small></div></li>
            <li><i className="dot warn" /><div><b>Pembaca NFC</b><small>Disimulasikan dengan pilihan kartu.</small></div></li>
          </ul>
        </section>
      </div>

      <section className="panel">
        <div className="camhead"><h3>Aktivitas terbaru</h3><button className="btn ghost small" onClick={() => onDb('logs')}>Semua log</button></div>
        {db.logs.length === 0 ? <p className="muted">Belum ada aktivitas. Mulai dari Parking Access.</p> : (
          <ul className="feed">{db.logs.slice(0, 7).map((l) => (
            <li key={l.id} className={l.granted ? 'ok' : 'bad'}>
              <time>{formatTime(l.time)}<small>{formatStamp(l.time).split(',')[0]}</small></time>
              <div><b>{l.name ?? 'Belum terverifikasi'}</b><small>Kartu {l.cardId}{l.plate ? ' · ' + l.plate : ''}</small></div>
              <span>{l.type === 'ENTRY' ? 'Masuk' : 'Keluar'} {l.granted ? 'diterima' : 'ditolak'}<small>{l.reason ? REASON[l.reason].label : ''}</small></span>
            </li>))}</ul>)}
      </section>
    </div>
  );
}
