import React, { useState } from 'react';
import { AccessLog, CARDS, RESULT_LABEL, STUDENTS, VEHICLES } from './data';
import { formatDate, formatTime } from './validation';

export type TableId = 'mahasiswa' | 'kendaraan' | 'kartu' | 'riwayat';
type Row = { key: string; cells: string[]; npm: string | null; filter: string; log?: AccessLog };

const TABLES: Record<TableId, { title: string; cols: string[]; filterLabel: string; options: string[] }> = {
  mahasiswa: { title: 'Data Mahasiswa', cols: ['NPM', 'Nama mahasiswa', 'Program studi', 'Status'], filterLabel: 'Status mahasiswa', options: ['Aktif', 'Cuti'] },
  kendaraan: { title: 'Data Kendaraan', cols: ['Nomor plat', 'Jenis', 'Merek', 'Warna', 'NPM pemilik'], filterLabel: 'Jenis kendaraan', options: ['Motor', 'Mobil'] },
  kartu: { title: 'Data Kartu NFC', cols: ['Card ID', 'Token', 'NPM pemilik', 'Status kartu'], filterLabel: 'Status kartu', options: ['Aktif', 'Nonaktif'] },
  riwayat: { title: 'Riwayat Akses', cols: ['Tanggal dan waktu', 'Nama pengguna', 'NPM', 'Card ID', 'Plat terdeteksi', 'Hasil validasi', 'Status palang'], filterLabel: 'Hasil validasi', options: ['Diterima', 'Ditolak'] },
};

function rowsFor(t: TableId, logs: AccessLog[]): Row[] {
  if (t === 'mahasiswa') return STUDENTS.map((s) => ({ key: s.npm, npm: s.npm, filter: s.status, cells: [s.npm, s.name, s.program, s.status] }));
  if (t === 'kendaraan') return VEHICLES.map((v) => ({ key: v.plate, npm: v.npm, filter: v.type, cells: [v.plate, v.type, v.brand, v.color, v.npm] }));
  if (t === 'kartu') return CARDS.map((c) => ({ key: c.cardId, npm: c.npm, filter: c.status, cells: [c.cardId, c.token, c.npm, c.status] }));
  return logs.map((l) => ({ key: l.id, npm: l.npm, log: l, filter: l.ok ? 'Diterima' : 'Ditolak',
    cells: [`${formatDate(l.time)}, ${formatTime(l.time)}`, l.name ?? '—', l.npm ?? '—', l.cardId ?? '—', l.plate ?? '—',
      l.ok ? 'Diterima' : RESULT_LABEL[l.code], l.gate] }));
}

const tone = (v: string) => ['Aktif', 'Diterima', 'Dibuka'].includes(v) ? 'tag ok'
  : ['Cuti', 'Nonaktif', 'Tetap tertutup'].includes(v) || Object.values(RESULT_LABEL).includes(v) ? 'tag bad' : '';

export function Database({ table, setTable, logs, persisted, onReset }: {
  table: TableId; setTable: (t: TableId) => void; logs: AccessLog[]; persisted: boolean; onReset: () => void;
}) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const def = TABLES[table];
  const all = rowsFor(table, logs);
  const needle = q.trim().toLowerCase();
  const rows = all.filter((r) => (!filter || r.filter === filter) && (!needle || r.cells.join(' ').toLowerCase().includes(needle)));
  const selected = rows.find((r) => r.key === sel) ?? null;
  const pick = (t: TableId) => { setTable(t); setQ(''); setFilter(''); setSel(null); setConfirm(false); };

  return (
    <div className="stack">
      <header className="pagehead">
        <h1>Database demo</h1>
        <p>Empat tabel saling terhubung lewat NPM. Semua isinya data dummy di browser ini.</p>
      </header>
      <div className="tabbar" role="group" aria-label="Pilih tabel">
        {(Object.keys(TABLES) as TableId[]).map((t) => (
          <button key={t} aria-pressed={table === t} onClick={() => pick(t)}>{TABLES[t].title}<em>{rowsFor(t, logs).length}</em></button>))}
      </div>
      <section className="panel">
        <div className="toolbar">
          <div><label htmlFor="q">Cari</label><input id="q" type="search" value={q} placeholder="Ketik NPM, nama, plat, atau kartu" onChange={(e) => setQ(e.target.value)} /></div>
          <div><label htmlFor="f">{def.filterLabel}</label>
            <select id="f" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">Semua</option>{def.options.map((o) => <option key={o}>{o}</option>)}
            </select></div>
          {table === 'riwayat' && (confirm
            ? <div className="confirm"><span>Hapus riwayat simulasi Anda?</span><button className="btn ghost small danger" onClick={() => { onReset(); setConfirm(false); setSel(null); }}>Ya, hapus</button><button className="btn ghost small" onClick={() => setConfirm(false)}>Batal</button></div>
            : <button className="btn ghost small" onClick={() => setConfirm(true)}>Reset riwayat</button>)}
        </div>
        <div className="tablewrap">
          <table>
            <caption>{def.title}: {rows.length} dari {all.length} baris</caption>
            <thead><tr>{def.cols.map((c) => <th key={c} scope="col">{c}</th>)}<th scope="col"><span className="sr">Detail</span></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className={sel === r.key ? 'sel' : ''} onClick={() => setSel(r.key)}>
                  {r.cells.map((v, i) => <td key={i}><span className={tone(v)}>{v}</span>{i === 0 && r.log?.sample && <small className="sample">contoh</small>}</td>)}
                  <td><button className="btn ghost small" aria-label={'Detail ' + r.cells[0]} onClick={(e) => { e.stopPropagation(); setSel(sel === r.key ? null : r.key); }}>Detail</button></td>
                </tr>))}
              {rows.length === 0 && <tr><td colSpan={def.cols.length + 1} className="empty">Tidak ada data yang cocok. Ubah kata kunci atau filter.</td></tr>}
            </tbody>
          </table>
        </div>
        {table === 'riwayat' && !persisted && <p className="muted">Penyimpanan browser tidak tersedia, riwayat hilang saat dimuat ulang.</p>}
      </section>
      {selected && <Detail row={selected} cols={def.cols} logs={logs} onClose={() => setSel(null)} />}
    </div>
  );
}

function Detail({ row, cols, logs, onClose }: { row: Row; cols: string[]; logs: AccessLog[]; onClose: () => void }) {
  const s = STUDENTS.find((x) => x.npm === row.npm);
  const history = s ? logs.filter((l) => l.npm === s.npm) : [];
  return (
    <section className="panel detail" aria-label="Detail data" ref={(el) => el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })}>
      <div className="camhead"><h3>Detail data</h3><button className="btn ghost small" onClick={onClose}>Tutup</button></div>
      <dl>{cols.map((c, i) => <div key={c}><dt>{c}</dt><dd>{row.cells[i]}</dd></div>)}</dl>
      {row.log && <dl><div><dt>Token atau Card ID yang dibaca</dt><dd><code>{row.log.input}</code></dd></div></dl>}
      {s ? (
        <div className="related">
          <div><h4>Pemilik</h4><p>{s.name}</p><p className="muted">{s.npm} · {s.program} · {s.status}</p></div>
          <div><h4>Kendaraan</h4>{VEHICLES.filter((v) => v.npm === s.npm).map((v) => <p key={v.plate}>{v.plate}<span className="muted"> · {v.brand}, {v.color}</span></p>)}</div>
          <div><h4>Kartu NFC</h4>{CARDS.filter((c) => c.npm === s.npm).map((c) => <p key={c.cardId}>{c.cardId}<span className="muted"> · {c.status}</span></p>)}</div>
          <div><h4>Riwayat akses</h4><p>{history.length} percobaan</p><p className="muted">{history.filter((h) => h.ok).length} diterima, {history.filter((h) => !h.ok).length} ditolak</p></div>
        </div>
      ) : <p className="muted">Kartu ini tidak terhubung ke data mahasiswa mana pun.</p>}
    </section>
  );
}
