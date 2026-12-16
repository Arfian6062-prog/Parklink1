import React, { useEffect, useRef, useState } from 'react';
import { Gate3D } from './Gate3D';
import { CameraPanel } from './CameraPanel';
import { Db, Mode, REASON, Session } from './model';
import { activeSession, formatStamp, studentStatus } from './parking';
import type { Camera } from './useCamera';
import type { Parking } from './useParking';

const reveal = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

type Props = { db: Db; cam: Camera; park: Parking; onDatabase: () => void };

export function ParkingAccess({ db, cam, park, onDatabase }: Props) {
  const { flow, gate, countdown } = park;
  const { mode, stage, cardId, reason } = flow;
  const stageRef = useRef<HTMLElement>(null);
  const workRef = useRef<HTMLElement>(null);
  const session = db.sessions.find((s) => s.id === flow.sessionId) ?? null;
  const entry = mode === 'ENTRY';

  // Arahkan layar ke bagian yang baru berubah: palang saat selesai, kotak aksi saat perlu tindakan.
  const last = useRef(stage);
  useEffect(() => {
    if (last.current === stage) return;
    last.current = stage;
    const small = window.innerWidth <= 920;
    const gateEl = stageRef.current;
    if (stage === 'done' && gateEl && (small || gateEl.getBoundingClientRect().top < 0)) gateEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else if (small && (stage === 'camera' || stage === 'denied')) workRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [stage]);

  const tone = stage === 'denied' || reason ? 'denied' : stage === 'done' ? 'granted' : '';
  const screen = stage === 'done' && gate !== 'closed' && gate !== 'closing' ? (entry ? 'SILAKAN MASUK' : 'SILAKAN KELUAR')
    : tone === 'denied' ? 'DITOLAK' : stage === 'checking' ? 'MEMERIKSA' : stage === 'camera' || stage === 'confirm' ? 'PINDAI PLAT' : 'TEMPEL KARTU';

  return (
    <div className="stack">
      <div className="modes" role="group" aria-label="Pilih proses">
        <button aria-pressed={entry} onClick={() => park.begin('ENTRY')}><b>KENDARAAN MASUK</b><small>Kartu, foto plat, buat sesi parkir</small></button>
        <button aria-pressed={!entry} onClick={() => park.begin('EXIT')}><b>KENDARAAN KELUAR</b><small>Kartu, foto plat, cocokkan dengan saat masuk</small></button>
      </div>

      <div className="access">
        <div className="leftcol">
          <section className="panel gatepanel" ref={stageRef} aria-label="Gerbang parkir">
            <Gate3D gate={gate} phase={stage === 'checking' ? 'checking' : tone === 'denied' ? 'denied' : 'idle'} screen={screen} />
            <div className={'verdict ' + tone} aria-live="polite">
              <div>
                {tone === 'granted' ? <><h2>ACCESS GRANTED</h2><p>{gate === 'open' ? `Palang menutup otomatis dalam ${countdown} detik.` : gate === 'opening' ? 'Palang sedang naik.' : gate === 'closing' ? 'Palang sedang menutup.' : 'Palang sudah tertutup kembali.'}</p></>
                  : tone === 'denied' && reason ? <><h2>ACCESS DENIED</h2><p><b>{REASON[reason].label}.</b> {REASON[reason].hint}</p></>
                  : <><h2>Gerbang tertutup</h2><p>{stage === 'select' ? 'Pilih kartu NFC untuk memulai.' : stage === 'checking' ? 'Membaca kartu dan memeriksa database.' : stage === 'confirm' ? 'Menunggu konfirmasi data masuk.' : 'Kartu valid. Lanjutkan di panel kamera.'}</p></>}
              </div>
              {gate === 'open' && <button className="btn ghost" onClick={park.closeGate}>Tutup palang</button>}
            </div>
          </section>
          <Scenarios db={db} park={park} />
        </div>

        <section className="panel work" ref={workRef} aria-label={entry ? 'Proses kendaraan masuk' : 'Proses kendaraan keluar'}>
          <ol className="pipeline">
            {['Kartu', 'Kamera', entry ? 'Konfirmasi' : 'Cocokkan', 'Selesai'].map((s, i) => {
              const at = { select: 0, checking: 0, denied: 0, camera: 1, confirm: 2, done: 4 }[stage];
              return <li key={s} className={stage === 'denied' && i === 0 ? 'fail' : i < at ? 'done' : i === at ? 'now' : ''}>{s}</li>;
            })}
          </ol>

          {(stage === 'select' || stage === 'checking' || stage === 'denied') && <CardPicker key={mode} db={db} park={park} onDatabase={onDatabase} />}

          {(stage === 'camera' || stage === 'confirm') && (<>
            <Identity db={db} cardId={cardId} />
            {!entry && session && <EntryInfo session={session} />}
            <CameraPanel cam={cam} park={park} />
            {stage === 'confirm' && cam.photo && (
              <div className="confirmbox" ref={reveal}>
                <h3>Simpan data masuk ini?</h3>
                <div className="shots"><figure><img src={cam.photo.url} alt="Foto kendaraan masuk" /><figcaption>Plat terbaca <b>{flow.plate}</b></figcaption></figure></div>
                <button className="btn primary big" onClick={park.confirmEntry}>Konfirmasi dan Buka Palang</button>
                <button className="btn ghost" onClick={park.retake}>Ulangi Foto</button>
              </div>)}
            {!entry && reason === 'MISMATCH' && session && (
              <div className="compare bad" ref={reveal}>
                <b>MISMATCH</b>
                <span>Masuk <code>{session.entryPlate}</code></span><span>Keluar <code>{flow.plate}</code></span>
                <span>Status sesi tetap <code>INSIDE</code></span>
              </div>)}
            <button className="btn text" onClick={() => park.begin(mode)}>Batalkan dan pilih kartu lain</button>
          </>)}

          {stage === 'done' && session && <Result session={session} mode={mode} park={park} onDatabase={onDatabase} />}
        </section>
      </div>
    </div>
  );
}

function CardPicker({ db, park, onDatabase }: { db: Db; park: Parking; onDatabase: () => void }) {
  const [other, setOther] = useState('');
  const { stage, cardId, mode } = park.flow;
  const busy = stage === 'checking';
  // Kartu dengan sesi aktif tetap muncul di proses keluar meskipun datanya berubah.
  const ids = [...new Set([...db.cards.map((c) => c.cardId), ...db.sessions.filter((s) => s.status === 'INSIDE').map((s) => s.cardId)])];
  return (
    <div className="picker">
      <h3>Tempelkan kartu NFC ({mode === 'ENTRY' ? 'masuk' : 'keluar'})</h3>
      <p className="muted">Ketuk kartu untuk mensimulasikan tap.</p>
      {ids.length === 0 && <div className="locked"><p>Belum ada kartu di database.</p><button className="btn primary" onClick={onDatabase}>Tambah data kartu</button></div>}
      <div className="cards">
        {ids.map((id) => {
          const card = db.cards.find((c) => c.cardId === id);
          const inside = !!activeSession(db, id);
          return (
            <button key={id} className={'nfccard' + (cardId === id ? ' on' : '') + (card?.status === 'Nonaktif' ? ' off' : '')} disabled={busy} onClick={() => park.pick(id)}>
              <span className="chip" /><strong>{id}</strong>
              <small>{card?.status ?? 'Aktif'}{inside ? ' · INSIDE' : ''}</small>
            </button>);
        })}
      </div>
      <form className="other" onSubmit={(e) => { e.preventDefault(); if (!busy) park.pick(other); }}>
        <input value={other} onChange={(e) => setOther(e.target.value)} placeholder="Nomor kartu lain, mis. 99" aria-label="Nomor kartu lain" maxLength={20} />
        <button className="btn ghost" disabled={busy || !other.trim()}>Tap</button>
      </form>
      {busy && <div className="bar"><i /></div>}
      {stage === 'denied' && <button className="btn text" onClick={() => park.begin(mode)}>Coba lagi</button>}
      {stage === 'denied' && park.flow.reason === 'ALREADY_INSIDE' && <button className="btn primary" onClick={() => park.begin('EXIT')}>Ke proses keluar</button>}
    </div>
  );
}

function Identity({ db, cardId }: { db: Db; cardId: string }) {
  const card = db.cards.find((c) => c.cardId === cardId);
  const s = db.students.find((x) => x.npm === (card?.npm ?? activeSession(db, cardId)?.npm));
  if (!s) return null;
  return (
    <div className="identity">
      <div className="avatar" aria-hidden="true">{s.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}</div>
      <div><strong>{s.name}</strong><small>{s.npm} · {s.program} · Kartu {cardId}</small></div>
      <span className={'badge' + (studentStatus(db, s.npm) === 'Aktif' ? '' : ' off')}>Terverifikasi</span>
    </div>
  );
}

function EntryInfo({ session }: { session: Session }) {
  return (
    <div className="entryinfo">
      {session.entryPhoto && <img src={session.entryPhoto} alt="Foto kendaraan saat masuk" />}
      <div><span>Sesi masuk · {session.id}</span><strong>{session.entryPlate}</strong><small>{formatStamp(session.entryTime)} · INSIDE</small></div>
    </div>
  );
}

function Result({ session: s, mode, park, onDatabase }: { session: Session; mode: Mode; park: Parking; onDatabase: () => void }) {
  const exit = mode === 'EXIT';
  return (
    <div className="result">
      <div className="camhead"><h3>{exit ? 'Kendaraan keluar' : 'Kendaraan berhasil masuk'}</h3><span className={'pill ' + (exit ? 'captured' : 'live')}>{exit ? 'COMPLETED' : 'INSIDE'}</span></div>
      {exit && <div className="compare ok"><b>MATCH</b><span>Masuk <code>{s.entryPlate}</code></span><span>Keluar <code>{s.exitPlate}</code></span></div>}
      <div className={'shots' + (exit ? ' two' : '')}>
        <figure>{s.entryPhoto && <img src={s.entryPhoto} alt="Foto saat masuk" />}<figcaption>Masuk <b>{s.entryPlate}</b></figcaption></figure>
        {exit && <figure>{s.exitPhoto && <img src={s.exitPhoto} alt="Foto saat keluar" />}<figcaption>Keluar <b>{s.exitPlate}</b></figcaption></figure>}
      </div>
      <dl>
        <div><dt>Nama mahasiswa</dt><dd>{s.name}</dd></div>
        <div><dt>NPM/NIP</dt><dd><code>{s.npm}</code></dd></div>
        <div><dt>Nomor kartu</dt><dd><code>{s.cardId}</code></dd></div>
        <div><dt>Session ID</dt><dd><code>{s.id}</code></dd></div>
        <div><dt>Waktu masuk</dt><dd>{formatStamp(s.entryTime)}</dd></div>
        {exit && s.exitTime && <div><dt>Waktu keluar</dt><dd>{formatStamp(s.exitTime)}</dd></div>}
      </dl>
      <div className="bigrow">
        {exit
          ? <><button className="btn primary big" onClick={() => park.begin('ENTRY')}>KENDARAAN MASUK</button><button className="btn ghost big" onClick={onDatabase}>Lihat Database</button></>
          : <><button className="btn primary big" onClick={() => park.begin('EXIT')}>KENDARAAN KELUAR</button><button className="btn ghost big" onClick={() => park.begin('ENTRY')}>MASUK LAGI</button></>}
      </div>
    </div>
  );
}

function Scenarios({ db, park }: { db: Db; park: Parking }) {
  const [note, setNote] = useState('');
  const active = db.cards.filter((c) => c.status === 'Aktif');
  const main = active.find((c) => c.cardId === '01') ?? active[0];
  const inside = db.sessions.find((s) => s.status === 'INSIDE' && s.cardId === main?.cardId) ?? db.sessions.find((s) => s.status === 'INSIDE');

  const run = (mode: Mode, card: string | undefined, sim: string, missing: string, hint: string) => {
    if (!card) return setNote(missing);
    park.begin(mode, { sim });
    park.pick(card);
    setNote(hint);
  };
  const list: [string, () => void][] = [
    ['1 · Masuk dengan F 6797 OB', () => run('ENTRY', main && !activeSession(db, main.cardId) ? main.cardId : active.find((c) => !activeSession(db, c.cardId))?.cardId, 'F 6797 OB',
      'Tidak ada kartu aktif yang bisa masuk. Tambah kartu, atau selesaikan proses keluar.', 'Tekan Ambil Foto, Pindai Plat, lalu Konfirmasi.')],
    ['2 · Keluar, plat cocok', () => run('EXIT', inside?.cardId, inside?.entryPlate ?? '', 'Belum ada kendaraan di dalam. Jalankan skenario 1 dulu.', 'Tekan Ambil Foto, lalu Pindai Plat. Hasilnya MATCH.')],
    ['3 · Keluar, plat B 1234 XYZ', () => run('EXIT', inside?.cardId, inside && inside.entryPlate.replace(/\W/g, '') === 'B1234XYZ' ? 'F 6797 OB' : 'B 1234 XYZ', 'Belum ada kendaraan di dalam. Jalankan skenario 1 dulu.', 'Tekan Ambil Foto, lalu Pindai Plat. Hasilnya MISMATCH.')],
    ['4 · Masuk dengan kartu nonaktif', () => run('ENTRY', db.cards.find((c) => c.status === 'Nonaktif')?.cardId, 'F 6797 OB', 'Belum ada kartu nonaktif. Ubah status sebuah kartu di Database.', 'Akses ditolak di pemeriksaan kartu.')],
    ['5 · Keluar tanpa sesi aktif', () => run('EXIT', db.cards.find((c) => !activeSession(db, c.cardId))?.cardId, '', 'Semua kartu sedang punya sesi aktif, atau belum ada kartu.', 'Akses ditolak karena tidak ada sesi INSIDE.')],
  ];
  return (
    <details className="panel scenarios">
      <summary>Skenario demonstrasi</summary>
      <div className="choices">{list.map(([label, fn]) => <button key={label} className="choice" onClick={fn}><span>{label}</span></button>)}</div>
      <p className="muted" aria-live="polite">{note || 'Skenario memilih kartu dan plat. Foto dan pindai tetap Anda tekan sendiri.'}</p>
    </details>
  );
}
