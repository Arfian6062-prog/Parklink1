import React from 'react';
import { AccessLog, CARDS, RESULT_LABEL, ResultCode, STUDENTS, VEHICLES } from './data';
import { formatDate, formatTime } from './validation';
import { CamStatus, CAM_LABEL } from './useCamera';
import type { GateState } from './useAccessSimulation';

const CHART: ResultCode[] = ['OK', 'UNKNOWN', 'INACTIVE', 'MISMATCH', 'UNREADABLE'];
const GATE = { closed: 'Tertutup', opening: 'Sedang membuka', open: 'Terbuka', closing: 'Sedang menutup' };

export function Dashboard({ logs, gate, camStatus, busyNfc, onDb, onTry }: {
  logs: AccessLog[]; gate: GateState; camStatus: CamStatus; busyNfc: boolean; onDb: () => void; onTry: () => void;
}) {
  const ok = logs.filter((l) => l.ok).length;
  const codes = [...CHART, ...(['STUDENT', 'EMPTY'] as ResultCode[]).filter((c) => logs.some((l) => l.code === c))];
  const counts = codes.map((c) => ({ c, n: logs.filter((l) => l.code === c).length }));
  const max = Math.max(1, ...counts.map((x) => x.n));
  const samples = logs.filter((l) => l.sample).length;
  const stats: [string, number, string][] = [
    ['Mahasiswa terdaftar', STUDENTS.length, ''],
    ['Kendaraan terdaftar', VEHICLES.length, ''],
    ['Kartu NFC aktif', CARDS.filter((c) => c.status === 'Aktif').length, ''],
    ['Akses berhasil', ok, 'ok'],
    ['Akses ditolak', logs.length - ok, 'bad'],
  ];

  return (
    <div className="stack">
      <header className="pagehead row-head">
        <div><h1>Dashboard admin</h1><p>Pantauan simulasi di perangkat ini. Mode demo, tanpa login.{samples > 0 && ` Termasuk ${samples} aktivitas contoh.`}</p></div>
        <button className="btn primary" onClick={onTry}>Jalankan simulasi</button>
      </header>
      <ul className="stats">{stats.map(([label, n, tone]) => <li key={label} className={tone}><span>{label}</span><b>{n}</b></li>)}</ul>
      <div className="dashgrid">
        <section className="panel">
          <h3>Ringkasan hasil akses</h3>
          <p className="muted">Jumlah percobaan per hasil, total {logs.length}</p>
          <ul className="chart">{counts.map(({ c, n }) => (
            <li key={c} title={`${RESULT_LABEL[c]}: ${n} percobaan`}>
              <span>{RESULT_LABEL[c]}</span>
              <div className="track"><i className={c === 'OK' ? 'ok' : 'bad'} style={{ width: `calc((100% - 30px) * ${n / max})` }} /><em>{n}</em></div>
            </li>))}</ul>
        </section>
        <section className="panel">
          <h3>Status perangkat</h3>
          <ul className="devices">
            <li><i className="dot warn" /><div><b>Pembaca NFC</b><small>Simulasi, {busyNfc ? 'sedang memproses' : 'siap menerima tap'}. Perangkat fisik tidak terhubung.</small></div></li>
            <li><i className={'dot ' + (camStatus === 'live' ? 'ok' : 'warn')} /><div><b>Kamera</b><small>{CAM_LABEL[camStatus]}. OCR disimulasikan.</small></div></li>
            <li><i className={'dot ' + (gate === 'closed' ? 'idle' : 'ok')} /><div><b>Palang (virtual)</b><small>{GATE[gate]}</small></div></li>
            <li><i className="dot ok" /><div><b>Database demo</b><small>Lokal di browser, bukan server.</small></div></li>
          </ul>
        </section>
      </div>
      <section className="panel">
        <div className="camhead"><h3>Aktivitas parkir terbaru</h3><button className="btn ghost small" onClick={onDb}>Semua riwayat</button></div>
        {logs.length === 0 ? <p className="muted">Belum ada aktivitas.</p> : (
          <ul className="feed">{logs.slice(0, 6).map((l) => (
            <li key={l.id} className={l.ok ? 'ok' : 'bad'}>
              <time>{formatTime(l.time)}<small>{formatDate(l.time)}</small></time>
              <div><b>{l.name ?? 'Tidak dikenal'}</b><small>{l.cardId ?? l.input}{l.plate ? ' · ' + l.plate : ''}{l.sample ? ' · contoh' : ''}</small></div>
              <span>{RESULT_LABEL[l.code]}<small>Palang {l.gate.toLowerCase()}</small></span>
            </li>))}</ul>)}
      </section>
    </div>
  );
}
