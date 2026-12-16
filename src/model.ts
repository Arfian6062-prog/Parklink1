/** Tipe data dan data awal CONTOH (bisa diedit atau dihapus dari halaman Database). */
export type CardStatus = 'Aktif' | 'Nonaktif';
export type Student = { npm: string; name: string; program: string };
export type NfcCard = { cardId: string; npm: string; status: CardStatus };
export type Session = {
  id: string; cardId: string; npm: string; name: string;
  entryPlate: string; entryPhoto: string; entryTime: string;
  exitPlate: string | null; exitPhoto: string | null; exitTime: string | null;
  status: 'INSIDE' | 'COMPLETED';
};
export type Mode = 'ENTRY' | 'EXIT';
export type Reason = 'UNKNOWN' | 'INACTIVE' | 'ALREADY_INSIDE' | 'NO_SESSION' | 'UNREADABLE' | 'MISMATCH';
export type Log = {
  id: string; time: string; cardId: string; npm: string | null; name: string | null;
  plate: string | null; type: Mode; granted: boolean; reason: Reason | null;
};
export type Db = { students: Student[]; cards: NfcCard[]; sessions: Session[]; logs: Log[] };

export const REASON: Record<Reason, { label: string; hint: string }> = {
  UNKNOWN: { label: 'Kartu tidak terdaftar', hint: 'Daftarkan kartu di halaman Database.' },
  INACTIVE: { label: 'Kartu nonaktif', hint: 'Ubah status kartu menjadi Aktif di halaman Database.' },
  ALREADY_INSIDE: { label: 'Kartu masih berstatus INSIDE', hint: 'Selesaikan proses keluar kartu ini dulu.' },
  NO_SESSION: { label: 'Tidak ada sesi parkir aktif', hint: 'Kartu ini belum tercatat masuk.' },
  UNREADABLE: { label: 'Plat tidak terbaca', hint: 'Ulangi foto, lalu pindai lagi.' },
  MISMATCH: { label: 'MISMATCH, plat berbeda', hint: 'Plat keluar tidak sama dengan plat saat masuk. Sesi tetap INSIDE.' },
};

export const sampleDb = (): Db => ({
  students: [
    { npm: '26014010039', name: 'Tarfian Yoga Pratama', program: 'Kewirausahaan' },
    { npm: '00000000002', name: 'Mahasiswa Contoh Nonaktif', program: 'Manajemen' },
  ],
  cards: [
    { cardId: '01', npm: '26014010039', status: 'Aktif' },
    { cardId: '02', npm: '00000000002', status: 'Nonaktif' },
  ],
  sessions: [],
  logs: [],
});
