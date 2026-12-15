import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ParkingAccess } from './ParkingAccess';
import { Dashboard } from './Dashboard';
import { Database, TableId } from './Database';
import { HowItWorks } from './HowItWorks';
import { MobileAccess } from './MobileAccess';
import { plateOf } from './CameraPanel';
import { useAccessSimulation } from './useAccessSimulation';
import { useCamera, CAM_LABEL } from './useCamera';
import { useAccessLog } from './store';

const NAV = [['akses', 'Parking Access'], ['dashboard', 'Dashboard'], ['database', 'Database'], ['cara-kerja', 'How It Works']] as const;
type Page = (typeof NAV)[number][0] | 'mobile';
const fromHash = (): Page => {
  const h = window.location.hash.slice(1);
  return h === 'mobile' || NAV.some(([id]) => id === h) ? (h as Page) : 'akses';
};

function App() {
  const [page, setPage] = useState<Page>(fromHash);
  const { logs, addLog, resetLogs, persisted } = useAccessLog();
  const sim = useAccessSimulation(addLog);
  const cam = useCamera();
  const [token, setToken] = useState('PKL-DEMO-001');
  const [simId, setSimId] = useState('L 1234 AB');
  const [autoId, setAutoId] = useState<string | null>(null);
  const [table, setTable] = useState<TableId>('mahasiswa');

  useEffect(() => {
    const on = () => setPage(fromHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  useEffect(() => { if (page !== 'akses') cam.stop(); }, [page]);

  // Skenario otomatis: setelah kartu lolos, ambil gambar demo lalu pindai.
  useEffect(() => {
    if (autoId === null || sim.phase !== 'await_plate') return;
    const t = window.setTimeout(() => {
      cam.stop();
      cam.captureDemo(plateOf(autoId));
      cam.scan(plateOf(autoId), sim.submitPlate);
    }, 900);
    return () => clearTimeout(t);
  }, [autoId, sim.phase, sim.session]);

  const go = (p: Page) => {
    setPage(p);
    try { window.location.hash = p; } catch { /* pratinjau tanpa hash */ }
    window.scrollTo(0, 0);
  };
  const tap = () => { setAutoId(null); cam.clear(); sim.tap(token); };
  const scenario = (card: string, plate: string) => { setToken(card); setSimId(plate); setAutoId(plate); cam.clear(); sim.tap(card); };
  const reset = () => { setAutoId(null); cam.clear(); sim.reset(); };

  return (
    <div className="shell">
      <header className="top">
        <button className="brand" onClick={() => go('akses')}>
          <span className="mark" aria-hidden="true">P</span>
          <span><b>ParkLink</b><small>Prototype 1.0 · Smart Parking</small></span>
        </button>
        <nav aria-label="Navigasi utama">
          {NAV.map(([id, label]) => <button key={id} aria-current={page === id ? 'page' : undefined} onClick={() => go(id)}>{label}</button>)}
        </nav>
        <button className="btn ghost mob" aria-current={page === 'mobile' ? 'page' : undefined} onClick={() => go('mobile')}>Mobile Access</button>
      </header>

      <div className="status">
        <span><i className="dot ok" />Sistem simulasi aktif</span>
        <span><i className="dot ok" />{persisted ? 'Data tersimpan di browser ini' : 'Data hanya selama halaman terbuka'}</span>
        <span><i className={'dot ' + (cam.status === 'live' ? 'ok' : 'warn')} />{CAM_LABEL[cam.status]}</span>
        <span><i className="dot warn" />NFC dan palang fisik belum terhubung</span>
      </div>

      <main>
        {page === 'akses' && <ParkingAccess sim={sim} cam={cam} logs={logs} token={token} setToken={setToken} simId={simId}
          setSimId={(s) => { setSimId(s); setAutoId(null); }} auto={autoId !== null} onTap={tap} onScenario={scenario} onReset={reset}
          onHistory={() => { setTable('riwayat'); go('database'); }} />}
        {page === 'dashboard' && <Dashboard logs={logs} gate={sim.gate} camStatus={cam.status} busyNfc={sim.busy}
          onDb={() => { setTable('riwayat'); go('database'); }} onTry={() => go('akses')} />}
        {page === 'database' && <Database table={table} setTable={setTable} logs={logs} persisted={persisted} onReset={resetLogs} />}
        {page === 'cara-kerja' && <HowItWorks onTry={() => go('akses')} />}
        {page === 'mobile' && <MobileAccess profile={sim.profile} log={logs.filter((l) => !l.sample).slice(0, 5)} onTry={() => go('akses')} />}
      </main>

      <footer>ParkLink Prototype 1.0 · Seluruh data adalah contoh · Bukan sistem keamanan produksi</footer>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
