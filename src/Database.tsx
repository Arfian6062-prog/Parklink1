import React, { useState } from 'react';
import { CardStatus, Db, REASON, sampleDb } from './model';
import { activeSession, CardForm, deleteCard, formatStamp, saveCard, studentStatus } from './parking';
import type { DbApi } from './store';

export type TableId = 'kelola' | 'students' | 'cards' | 'sessions' | 'logs';
const TABS: [TableId, string][] = [['kelola', 'Kelola Data'], ['students', 'Students'], ['cards', 'NFC Cards'], ['sessions', 'Parking Sessions'], ['logs', 'Access Logs']];
const EMPTY: CardForm = { cardId: '', npm: '', name: '', program: '', status: 'Aktif' };

export function Database({ api, table, setTable }: { api: DbApi; table: TableId; setTable: (t: TableId) => void }) {
  const [danger, setDanger] = useState<'history' | 'sample' | null>(null);
  const { db, commit, persisted } = api;
  const count: Record<TableId, number | null> = { kelola: null, students: db.students.length, cards: db.cards.length, sessions: db.sessions.length, logs: db.logs.length };
  return (
    <div className="stack">
      <header className="pagehead">
        <h1>Database Management</h1>
        <p>Isi dan ubah data sendiri. Semua tersimpan di browser ini, bukan di server.</p>
      </header>
      <div className="tabbar" role="group" aria-label="Pilih tabel">
        {TABS.map(([id, label]) => <button key={id} aria-pressed={table === id} onClick={() => setTable(id)}>{label}{count[id] !== null && <em>{count[id]}</em>}</button>)}
      </div>
      {!persisted && <p className="camerror">Penyimpanan browser tidak tersedia atau penuh. Perubahan bisa hilang saat halaman dimuat ulang.</p>}
      {table === 'kelola' ? <Manage api={api} /> : <Table key={table} db={db} table={table} />}
      <div className="dangerzone">
        {danger ? (
          <><span>{danger === 'history' ? 'Hapus semua sesi parkir dan access log? Data mahasiswa dan kartu tetap ada.' : 'Ganti SELURUH data dengan data contoh? Data yang Anda isi akan hilang.'}</span>
            <button className="btn ghost small danger" onClick={() => { commit(danger === 'history' ? { ...api.current(), sessions: [], logs: [] } : sampleDb()); setDanger(null); }}>Ya, lanjutkan</button>
            <button className="btn ghost small" onClick={() => setDanger(null)}>Batal</button></>
        ) : (
          <><button className="btn ghost small" onClick={() => setDanger('history')}>Hapus riwayat parkir</button>
            <button className="btn ghost small" onClick={() => setDanger('sample')}>Kembalikan data contoh</button></>
        )}
      </div>
    </div>
  );
}

function Manage({ api }: { api: DbApi }) {
  const { db, commit, current } = api;
  const [form, setForm] = useState<CardForm>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const set = (k: keyof CardForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });
  const cancel = () => { setEditing(null); setForm(EMPTY); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveCard(current(), form, editing);
    if ('error' in res) return setMsg({ ok: false, text: res.error });
    commit(res.db); setMsg({ ok: true, text: editing ? 'Data diperbarui.' : `Kartu ${form.cardId.trim().toUpperCase()} ditambahkan.` }); cancel();
  };
  const remove = (id: string) => {
    const res = deleteCard(current(), id);
    setRemoving(null);
    if ('error' in res) return setMsg({ ok: false, text: res.error });
    commit(res.db); setMsg({ ok: true, text: `Kartu ${id} dihapus. Riwayat parkirnya tetap tersimpan.` });
    if (editing === id) cancel();
  };

  const needle = q.trim().toLowerCase();
  const rows = db.cards.map((c) => ({ ...c, s: db.students.find((x) => x.npm === c.npm) }))
    .filter((r) => (!status || r.status === status) && (!needle || [r.cardId, r.npm, r.s?.name, r.s?.program].join(' ').toLowerCase().includes(needle)));

  return (
    <div className="manage">
      <form className="panel cardform" onSubmit={submit} id="cardform">
        <h3>{editing ? `Edit kartu ${editing}` : 'Tambah data'}</h3>
        <label htmlFor="f-card">Nomor kartu</label><input id="f-card" value={form.cardId} onChange={set('cardId')} placeholder="mis. 03" maxLength={20} required />
        <label htmlFor="f-npm">NPM/NIP</label><input id="f-npm" value={form.npm} onChange={set('npm')} inputMode="numeric" maxLength={24} required />
        <label htmlFor="f-name">Nama lengkap</label><input id="f-name" className="plain" value={form.name} onChange={set('name')} maxLength={60} required />
        <label htmlFor="f-prog">Program Studi</label><input id="f-prog" className="plain" value={form.program} onChange={set('program')} maxLength={50} required />
        <label htmlFor="f-status">Status</label>
        <select id="f-status" value={form.status} onChange={set('status')}><option>Aktif</option><option>Nonaktif</option></select>
        <button className="btn primary" type="submit">{editing ? 'Simpan perubahan' : 'Tambah data'}</button>
        {editing && <button className="btn text" type="button" onClick={() => { cancel(); setMsg(null); }}>Batal edit</button>}
        {msg && <p role="alert" className={msg.ok ? 'okmsg' : 'camerror'}>{msg.text}</p>}
      </form>

      <section className="panel">
        <h3>Daftar kartu dan pemilik</h3>
        <div className="toolbar">
          <div><label htmlFor="q">Cari mahasiswa</label><input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nama, NPM, atau kartu" /></div>
          <div><label htmlFor="fs">Status kartu</label><select id="fs" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Semua</option><option>Aktif</option><option>Nonaktif</option></select></div>
        </div>
        <ul className="records">
          {rows.map((r) => (
            <li key={r.cardId}>
              <strong className="no">{r.cardId}</strong>
              <div><b>{r.s?.name ?? '—'}</b><small>{r.npm} · {r.s?.program}</small></div>
              <span className={'tag ' + (r.status === 'Aktif' ? 'ok' : 'bad')}>{r.status}{activeSession(db, r.cardId) ? ' · INSIDE' : ''}</span>
              <div className="actions">
                {removing === r.cardId ? (<>
                  <span>Hapus kartu {r.cardId}?</span>
                  <button className="btn ghost small danger" onClick={() => remove(r.cardId)}>Ya, hapus</button>
                  <button className="btn ghost small" onClick={() => setRemoving(null)}>Batal</button></>
                ) : (<>
                  <button className="btn ghost small" onClick={() => { setEditing(r.cardId); setMsg(null); setForm({ cardId: r.cardId, npm: r.npm, name: r.s?.name ?? '', program: r.s?.program ?? '', status: r.status as CardStatus }); document.getElementById('cardform')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }}>Edit</button>
                  <button className="btn ghost small" onClick={() => setRemoving(r.cardId)}>Hapus</button></>)}
              </div>
            </li>))}
          {rows.length === 0 && <li className="none">{db.cards.length ? 'Tidak ada data yang cocok.' : 'Belum ada data. Isi formulir untuk menambahkan.'}</li>}
        </ul>
      </section>
    </div>
  );
}

type Row = { key: string; cells: React.ReactNode[]; text: string; filter: string };

function Table({ db, table }: { db: Db; table: Exclude<TableId, 'kelola'> }) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const tag = (v: string, ok: boolean) => <span className={'tag ' + (ok ? 'ok' : 'bad')}>{v}</span>;
  const thumb = (src: string | null, alt: string) => src ? <img className="thumb" src={src} alt={alt} /> : '—';
  const row = (key: string, filterBy: string, text: (string | null)[], cells: React.ReactNode[]): Row => ({ key, filter: filterBy, text: text.join(' ').toLowerCase(), cells });

  let cols: string[], rows: Row[], options: string[];
  if (table === 'students') {
    cols = ['NPM/NIP', 'Nama', 'Program studi', 'Status']; options = ['Aktif', 'Nonaktif'];
    rows = db.students.map((s) => { const st = studentStatus(db, s.npm); return row(s.npm, st, [s.npm, s.name, s.program], [s.npm, s.name, s.program, tag(st, st === 'Aktif')]); });
  } else if (table === 'cards') {
    cols = ['Card ID', 'NPM/NIP pemilik', 'Status kartu']; options = ['Aktif', 'Nonaktif'];
    rows = db.cards.map((c) => row(c.cardId, c.status, [c.cardId, c.npm], [c.cardId, c.npm, tag(c.status, c.status === 'Aktif')]));
  } else if (table === 'sessions') {
    cols = ['Session ID', 'Card ID', 'NPM/NIP', 'Nama', 'Entry Plate', 'Entry Photo', 'Entry Time', 'Exit Plate', 'Exit Photo', 'Exit Time', 'Status']; options = ['INSIDE', 'COMPLETED'];
    rows = db.sessions.map((s) => row(s.id, s.status, [s.id, s.cardId, s.npm, s.name, s.entryPlate, s.exitPlate],
      [s.id, s.cardId, s.npm, s.name, s.entryPlate, thumb(s.entryPhoto, 'Foto masuk ' + s.entryPlate), formatStamp(s.entryTime), s.exitPlate ?? '—', thumb(s.exitPhoto, 'Foto keluar'), s.exitTime ? formatStamp(s.exitTime) : '—', tag(s.status, s.status === 'INSIDE')]));
  } else {
    cols = ['Waktu', 'Card ID', 'Identitas', 'Plat terdeteksi', 'Aktivitas', 'Hasil', 'Alasan penolakan']; options = ['GRANTED', 'DENIED'];
    rows = db.logs.map((l) => row(l.id, l.granted ? 'GRANTED' : 'DENIED', [l.cardId, l.name, l.npm, l.plate, l.type],
      [formatStamp(l.time), l.cardId, l.name ? `${l.name} (${l.npm})` : 'Belum terverifikasi', l.plate ?? '—', l.type, tag(l.granted ? 'GRANTED' : 'DENIED', l.granted), l.reason ? REASON[l.reason].label : '—']));
  }
  const needle = q.trim().toLowerCase();
  const shown = rows.filter((r) => (!filter || r.filter === filter) && (!needle || r.text.includes(needle)));
  const sel = table === 'sessions' ? db.sessions.find((s) => s.id === open) : undefined;

  return (
    <section className="panel">
      <div className="toolbar">
        <div><label htmlFor="tq">Cari</label><input id="tq" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ketik untuk mencari" /></div>
        <div><label htmlFor="tf">Filter status</label><select id="tf" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">Semua</option>{options.map((o) => <option key={o}>{o}</option>)}</select></div>
      </div>
      <div className="tablewrap">
        <table>
          <caption>{shown.length} dari {rows.length} baris{table === 'sessions' ? '. Ketuk baris untuk memperbesar foto.' : ''}</caption>
          <thead><tr>{cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>
            {shown.map((r) => <tr key={r.key} className={open === r.key ? 'sel' : ''} onClick={() => setOpen(open === r.key ? null : r.key)}>{r.cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}
            {shown.length === 0 && <tr><td colSpan={cols.length} className="empty">{rows.length ? 'Tidak ada data yang cocok.' : 'Belum ada data.'}</td></tr>}
          </tbody>
        </table>
      </div>
      {sel && (
        <div className="shots two">
          <figure>{sel.entryPhoto && <img src={sel.entryPhoto} alt="Foto masuk" />}<figcaption>Masuk <b>{sel.entryPlate}</b></figcaption></figure>
          <figure>{sel.exitPhoto ? <img src={sel.exitPhoto} alt="Foto keluar" /> : <div className="nophoto">Belum keluar</div>}<figcaption>Keluar <b>{sel.exitPlate ?? '—'}</b></figcaption></figure>
        </div>)}
    </section>
  );
}
