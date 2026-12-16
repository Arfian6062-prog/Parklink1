import React, { useState } from 'react';

type Node = { id: string; title: string; does: string; info: string; check?: { q: string; invalid: string } };
const reader: Node = { id: 'nfc', title: 'NFC Reader', does: 'Baca nomor kartu', info: 'Di prototype ini tap kartu diganti dengan memilih kartu di layar.' };
const gate: Node = { id: 'gate', title: 'Gate Controller', does: 'Buka, lalu tutup otomatis', info: 'Hanya jalur VALID yang membuka palang.' };
const log: Node = { id: 'log', title: 'Access Log', does: 'Catat VALID dan INVALID', info: 'Waktu, kartu, identitas, plat, jenis aktivitas, hasil, dan alasan penolakan.' };
const FLOWS: Record<'ENTRY' | 'EXIT', Node[]> = {
  ENTRY: [reader,
    { id: 'db', title: 'Database Lookup', does: 'Cari kartu dan mahasiswa', info: 'Data diambil dari yang diisi admin.', check: { q: 'Terdaftar, aktif, belum INSIDE?', invalid: 'Kartu tidak valid atau masih di dalam' } },
    { id: 'cam', title: 'Camera / ANPR', does: 'Foto dan baca plat', info: 'Pembacaan plat disimulasikan. Hasilnya menjadi Entry Plate.', check: { q: 'Plat terbaca?', invalid: 'Plat tidak terbaca' } },
    { id: 'session', title: 'Parking Session', does: 'Konfirmasi, simpan sebagai INSIDE', info: 'Foto, plat, kartu, identitas, dan waktu masuk disimpan sebagai sesi.' },
    gate, log],
  EXIT: [reader,
    { id: 'db', title: 'Database Lookup', does: 'Cari sesi aktif kartu', info: 'Yang dicari adalah sesi berstatus INSIDE milik kartu ini.', check: { q: 'Ada sesi INSIDE?', invalid: 'Tidak ada sesi aktif' } },
    { id: 'cam', title: 'Camera / ANPR', does: 'Foto dan baca plat keluar', info: 'Pembacaan plat disimulasikan.', check: { q: 'Plat terbaca?', invalid: 'Plat tidak terbaca' } },
    { id: 'match', title: 'Plate Matching', does: 'Bandingkan dengan Entry Plate', info: 'Spasi dan huruf besar-kecil diabaikan. Semua huruf dan angka harus sama.', check: { q: 'Sama persis?', invalid: 'MISMATCH, sesi tetap INSIDE' } },
    { id: 'decide', title: 'Access Decision', does: 'Sesi menjadi COMPLETED', info: 'Exit Plate, foto, dan waktu keluar dicatat.' },
    gate, log],
};

export function Flowchart() {
  const [sel, setSel] = useState('nfc');
  const [mode, setMode] = useState<'ENTRY' | 'EXIT'>('ENTRY');
  const NODES = FLOWS[mode];
  const first = NODES.findIndex((n) => n.check);
  return (
    <section className="panel">
      <h3>Diagram alur sistem</h3>
      <p className="muted">Ketuk sebuah tahap untuk penjelasan. Jalur biru berarti VALID, jalur merah berarti INVALID.</p>
      <div className="tabbar fctabs">
        {(['ENTRY', 'EXIT'] as const).map((m) => <button key={m} aria-pressed={mode === m} onClick={() => { setMode(m); setSel('nfc'); }}>{m === 'ENTRY' ? 'Alur masuk' : 'Alur keluar'}</button>)}
      </div>
      <div className="fc">
        {NODES.map((n, i) => (
          <React.Fragment key={n.id}>
            <div className="fc-main">
              <button className="fc-node" aria-pressed={sel === n.id} onClick={() => setSel(n.id)}><b>{n.title}</b><small>{n.does}</small></button>
              {n.check && <div className="fc-down" />}
              {n.check && <div className="fc-check">{n.check.q}</div>}
              {i < NODES.length - 1 && <div className="fc-down labelled">{n.check ? 'VALID' : ''}</div>}
            </div>
            <div className={'fc-side' + (i >= first && i < NODES.length - 1 ? ' rail' : '') + (i === first ? ' start' : '') + (i === NODES.length - 1 ? ' end' : '')}>
              {n.check && <div className="fc-invalid"><b>INVALID</b><span>{n.check.invalid}. Palang tetap tertutup.</span></div>}
            </div>
          </React.Fragment>))}
      </div>
      <p className="flowinfo" aria-live="polite">{NODES.find((n) => n.id === sel)!.info}</p>
    </section>
  );
}
