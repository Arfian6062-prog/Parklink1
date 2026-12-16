import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ParkingAccess } from './ParkingAccess';
import { Dashboard } from './Dashboard';
import { Database, TableId } from './Database';
import { HowItWorks } from './HowItWorks';
import { MobileAccess } from './MobileAccess';
import { useParking } from './useParking';
import { useCamera, CAM_LABEL } from './useCamera';
import { useDb } from './store';

const NAV = [['akses', 'Parking Access'], ['dashboard', 'Dashboard'], ['database', 'Database'], ['cara-kerja', 'How It Works']] as const;
type Page = (typeof NAV)[number][0] | 'mobile';
const fromHash = (): Page => {
  const h = window.location.hash.slice(1);
  return h === 'mobile' || NAV.some(([id]) => id === h) ? (h as Page) : 'akses';
};

function App() {
  const [page, setPage] = useState<Page>(fromHash);
  const api = useDb();
  const cam = useCamera();
  const park = useParking(api, cam);
  const [table, setTable] = useState<TableId>('kelola');
  const { db } = api;

  useEffect(() => {
    const on = () => setPage(fromHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  useEffect(() => { if (page !== 'akses') cam.stop(); }, [page]);

  const go = (p: Page) => {
    setPage(p);
    try { window.location.hash = p; } catch { /* pratinjau tanpa hash */ }
    window.scrollTo(0, 0);
  };
  const openTable = (t: TableId) => { setTable(t); go('database'); };
  const done = park.flow.stage === 'done' ? db.sessions.find((s) => s.id === park.flow.sessionId) : undefined;

  return (
    <div className="shell">
      <header className="top">
        <button className="brand" onClick={() => go('akses')}>
          <span className="mark" aria-hidden="true">P</span>
          <span><b>ParkLink</b><small>Campus Smart Parking · Prototype</small></span>
        </button>
        <nav aria-label="Navigasi utama">
          {NAV.map(([id, label]) => <button key={id} aria-current={page === id ? 'page' : undefined} onClick={() => go(id)}>{label}</button>)}
        </nav>
        <button className="btn ghost mob" aria-current={page === 'mobile' ? 'page' : undefined} onClick={() => go('mobile')}>Mobile Access</button>
      </header>

      <div className="status">
        <span><i className="dot ok" />{api.persisted ? 'Database lokal tersimpan' : 'Data hanya selama halaman terbuka'}</span>
        <span><i className={'dot ' + (cam.status === 'live' ? 'ok' : 'warn')} />{CAM_LABEL[cam.status]}</span>
        <span><i className={'dot ' + (park.gate === 'closed' ? 'idle' : 'ok')} />Gerbang {park.gate === 'closed' ? 'tertutup' : park.gate === 'closing' ? 'menutup' : 'terbuka'}</span>
        <span><i className="dot warn" />Simulasi, tanpa perangkat fisik</span>
      </div>

      <main>
        {page === 'akses' && <ParkingAccess db={db} cam={cam} park={park} onDatabase={() => openTable(done ? 'sessions' : 'kelola')} />}
        {page === 'dashboard' && <Dashboard db={db} gate={park.gate} camStatus={cam.status} onDb={openTable} onTry={() => go('akses')} />}
        {page === 'database' && <Database api={api} table={table} setTable={setTable} />}
        {page === 'cara-kerja' && <HowItWorks onTry={() => go('akses')} />}
        {page === 'mobile' && <MobileAccess profile={done ? { name: done.name, npm: done.npm, cardId: done.cardId } : null} log={db.logs.slice(0, 5)} onTry={() => go('akses')} />}
      </main>

      <footer>ParkLink Prototype · Database lokal, mock OCR, dan palang virtual · Bukan sistem produksi</footer>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
