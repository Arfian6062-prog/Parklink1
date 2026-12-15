import React, { useState } from 'react';
import { YOUTUBE_URL } from './config';
import { Flowchart } from './Flowchart';

const GUIDE = [
  ['Tempelkan kartu', 'Dekatkan kartu parkir ke pembaca NFC. Di sini, pilih kartu lalu tekan “Simulasikan Tap NFC”.'],
  ['Tunggu pengecekan', 'Sistem mencari kartu, identitas, dan kendaraan Anda di database.'],
  ['Pindai plat nomor', 'Arahkan kamera ke plat, ambil gambar, lalu pindai. Bisa juga upload foto atau pakai gambar demo.'],
  ['Masuk saat lampu hijau', 'Palang naik jika kartu dan plat cocok. Jika tidak, baca alasan penolakan di layar.'],
];

function youtubeId(url: string): string | null {
  const m = url.match(/^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})(?:[&?#].*)?$/);
  return m && m[1] !== 'GANTI_ID_VI' ? m[1] : null;
}

export function HowItWorks({ onTry }: { onTry: () => void }) {
  const [copied, setCopied] = useState('');
  const ready = youtubeId(YOUTUBE_URL);

  const copy = () => {
    const fail = () => setCopied('Pilih teks URL lalu salin manual.');
    if (!navigator.clipboard) return fail();
    navigator.clipboard.writeText(YOUTUBE_URL).then(() => setCopied('URL disalin'), fail);
  };

  return (
    <div className="how">
      <header className="pagehead">
        <h1>Dari tap ke palang terbuka</h1>
        <p>Empat langkah untuk pengguna, dan alur lengkap dari pembaca NFC sampai catatan akses.</p>
      </header>

      <ol className="guide">
        {GUIDE.map(([t, d], i) => (<li key={t}><span>{i + 1}</span><h3>{t}</h3><p>{d}</p></li>))}
      </ol>

      <Flowchart />

      <section className="panel video">
        <h3>Video tutorial</h3>
        <div className="screenbox">
          <div className="play" aria-hidden="true" />
          <p>{ready ? 'Video dibuka di YouTube pada tab baru.' : 'Video belum dipasang. Ganti URL placeholder di bawah.'}</p>
          {ready && <a className="btn primary" href={YOUTUBE_URL} target="_blank" rel="noreferrer">Tonton di YouTube</a>}
        </div>
        <div className="urlrow"><code>{YOUTUBE_URL}</code><button className="btn ghost" onClick={copy}>Salin URL</button></div>
        <p className="muted" aria-live="polite">{copied || 'Ubah nilai YOUTUBE_URL di src/config.ts.'}</p>
      </section>

      <button className="btn primary cta" onClick={onTry}>Coba simulasi akses</button>
    </div>
  );
}
