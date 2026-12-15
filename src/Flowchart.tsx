import React, { useState } from 'react';

type Node = { id: string; title: string; does: string; info: string; check?: { q: string; invalid: string } };
const NODES: Node[] = [
  { id: 'nfc', title: 'NFC Reader', does: 'Baca token kartu', info: 'Kartu ditempelkan dan pembaca mengambil tokennya. Di prototype ini diganti tombol simulasi.' },
  { id: 'db', title: 'Database Lookup', does: 'Cari kartu, mahasiswa, kendaraan', info: 'Token dicocokkan dengan Data Kartu NFC, lalu NPM dipakai untuk mengambil data mahasiswa dan kendaraan.',
    check: { q: 'Kartu terdaftar dan aktif?', invalid: 'Kartu tidak terdaftar atau nonaktif' } },
  { id: 'cam', title: 'Camera / ANPR', does: 'Tangkap gambar, baca plat', info: 'Kamera mengambil gambar kendaraan dan membaca platnya. Pembacaan di prototype ini tiruan.',
    check: { q: 'Plat terbaca?', invalid: 'Plat nomor tidak terbaca' } },
  { id: 'match', title: 'Plate Matching', does: 'Bandingkan dengan kendaraan terdaftar', info: 'Plat hasil baca dibandingkan dengan kendaraan milik NPM pemegang kartu. Spasi dan huruf kecil diabaikan.',
    check: { q: 'Plat cocok dengan pemilik?', invalid: 'Plat bukan milik pemegang kartu' } },
  { id: 'decide', title: 'Access Decision', does: 'ACCESS GRANTED', info: 'Akses diterima hanya jika semua pemeriksaan sebelumnya VALID. Baru pada tahap ini data pengguna ditampilkan.' },
  { id: 'gate', title: 'Gate Controller', does: 'Buka, lalu tutup otomatis', info: 'Perintah buka dikirim ke palang. Pada jalur INVALID tidak ada perintah, palang tetap tertutup.' },
  { id: 'log', title: 'Access Log', does: 'Catat hasil VALID dan INVALID', info: 'Semua percobaan dicatat: waktu, pengguna, kartu, plat, hasil, dan status palang. Dashboard membaca catatan ini.' },
];

export function Flowchart() {
  const [sel, setSel] = useState('nfc');
  const first = NODES.findIndex((n) => n.check);
  return (
    <section className="panel">
      <h3>Diagram alur sistem</h3>
      <p className="muted">Ketuk sebuah tahap untuk penjelasan. Jalur biru berarti VALID, jalur merah berarti INVALID.</p>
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
