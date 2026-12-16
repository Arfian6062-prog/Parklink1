import React, { useState } from 'react';
import { formatTime } from './parking';
import { Log, REASON } from './model';
export type Profile = { name: string; npm: string; cardId: string };

type Tab = 'kartu' | 'riwayat' | 'bantuan';

export function MobileAccess({ profile, log, onTry }: { profile: Profile | null; log: Log[]; onTry: () => void }) {
  const [tab, setTab] = useState<Tab>('kartu');
  const [nfc, setNfc] = useState(false);

  return (
    <div className="mobile">
      <div className="pitch">
        <span className="concept">Konsep · aplikasi belum tersedia</span>
        <h1>Kartu parkir digital di ponsel</h1>
        <p>Pratinjau ide tahap berikutnya: ponsel menjadi pengganti kartu fisik. Belum ada aplikasi yang bisa diunduh, dan mockup ini tidak mengirim sinyal NFC.</p>
        <h3>Fungsi NFC yang direncanakan</h3>
        <ul>
          <li><b>Emulasi kartu.</b> Ponsel didekatkan ke pembaca gerbang seperti kartu biasa.</li>
          <li><b>Token berganti.</b> Token sementara mengurangi risiko disalin dibanding token tetap.</li>
          <li><b>Kunci layar.</b> Kartu hanya aktif setelah pemilik membuka kunci ponsel.</li>
          <li><b>Aplikasi native.</b> Android mendukung emulasi kartu (HCE). Di iPhone aksesnya lebih terbatas dan memerlukan izin Apple.</li>
        </ul>
        <button className="btn primary" onClick={onTry}>Kembali ke simulasi</button>
      </div>

      <div className="phonewrap">
        <div className="phone">
          <div className="island-notch" />
          <div className="app">
            <div className="apphead"><b>ParkLink</b><small>Pratinjau</small></div>
            {tab === 'kartu' && (
              <div className="appbody">
                <div className={'pass' + (nfc ? ' live' : '')}>
                  <div className="passtop"><span>Digital Parking Card</span><span className="chip" /></div>
                  <strong>{profile ? profile.name : '•••••••• ••••'}</strong>
                  <code>NPM {profile ? profile.npm : '••••••••••'}</code>
                  <code>Kartu {profile ? profile.cardId : '••'}</code>
                </div>
                {!profile && <p className="hint">Data muncul setelah kendaraan tercatat masuk atau keluar di Parking Access.</p>}
                <button className={'nfcbtn' + (nfc ? ' on' : '')} aria-pressed={nfc} onClick={() => setNfc(!nfc)}>
                  <span className="nfcicon" aria-hidden="true">)))</span>
                  {nfc ? 'Mode tap menyala (contoh)' : 'Coba tampilan mode tap'}
                </button>
              </div>)}
            {tab === 'riwayat' && (
              <div className="appbody">
                {log.length === 0 ? <p className="hint">Belum ada riwayat.</p> :
                  log.map((e) => (<div className={'row ' + (e.granted ? 'ok' : 'bad')} key={e.id}><div><b>{e.reason ? REASON[e.reason].label : e.type === 'ENTRY' ? 'Masuk diterima' : 'Keluar diterima'}</b><small>{e.plate ?? 'Kartu ' + e.cardId}</small></div><time>{formatTime(e.time)}</time></div>))}
              </div>)}
            {tab === 'bantuan' && (
              <div className="appbody">
                <div className="row"><div><b>Kartu ditolak?</b><small>Periksa status kartu ke petugas.</small></div></div>
                <div className="row"><div><b>Ponsel hilang?</b><small>Rencana: nonaktifkan kartu dari akun.</small></div></div>
                <div className="row"><div><b>Palang tidak naik?</b><small>Rencana: panggil petugas dari aplikasi.</small></div></div>
              </div>)}
            <nav className="tabs" aria-label="Menu pratinjau aplikasi">
              {(['kartu', 'riwayat', 'bantuan'] as Tab[]).map((t) => (
                <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>))}
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
}
