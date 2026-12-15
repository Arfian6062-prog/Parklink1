/** Data DUMMY lokal. Tidak ada data mahasiswa atau kendaraan asli. */
export type Student = { npm: string; name: string; program: string; status: 'Aktif' | 'Cuti' };
export type Vehicle = { plate: string; type: 'Motor' | 'Mobil'; brand: string; color: string; npm: string };
export type NfcCard = { cardId: string; token: string; npm: string; status: 'Aktif' | 'Nonaktif' };
export type AccessLog = {
  id: string; time: string; name: string | null; npm: string | null; cardId: string | null;
  input: string; plate: string | null; ok: boolean; code: ResultCode; gate: 'Dibuka' | 'Tetap tertutup';
  sample?: boolean;
};
export type ResultCode = 'OK' | 'EMPTY' | 'UNKNOWN' | 'INACTIVE' | 'STUDENT' | 'UNREADABLE' | 'MISMATCH';

export const RESULT_LABEL: Record<ResultCode, string> = {
  OK: 'Diterima', EMPTY: 'Token kosong', UNKNOWN: 'Kartu tidak terdaftar', INACTIVE: 'Kartu tidak aktif',
  STUDENT: 'Mahasiswa tidak aktif', UNREADABLE: 'Plat tidak terbaca', MISMATCH: 'Plat tidak cocok',
};

export const STUDENTS: readonly Student[] = [
  { npm: '2310812345', name: 'Mahasiswa Demo', program: 'Teknik Informatika', status: 'Aktif' },
  { npm: '2310812346', name: 'Mahasiswa Demo Dua', program: 'Sistem Informasi', status: 'Aktif' },
  { npm: '2310812347', name: 'Mahasiswa Demo Tiga', program: 'Teknik Elektro', status: 'Cuti' },
  { npm: '2310812348', name: 'Mahasiswa Demo Empat', program: 'Manajemen', status: 'Aktif' },
];
export const VEHICLES: readonly Vehicle[] = [
  { plate: 'L 1234 AB', type: 'Motor', brand: 'Honda Vario', color: 'Hitam', npm: '2310812345' },
  { plate: 'W 5678 CD', type: 'Motor', brand: 'Yamaha NMax', color: 'Biru', npm: '2310812346' },
  { plate: 'L 4321 EF', type: 'Mobil', brand: 'Toyota Agya', color: 'Putih', npm: '2310812347' },
  { plate: 'N 9012 GH', type: 'Motor', brand: 'Honda Beat', color: 'Merah', npm: '2310812348' },
];
export const CARDS: readonly NfcCard[] = [
  { cardId: 'PKL-DEMO-001', token: 'TKN-7A31C9', npm: '2310812345', status: 'Aktif' },
  { cardId: 'PKL-DEMO-002', token: 'TKN-4C08E2', npm: '2310812347', status: 'Nonaktif' },
  { cardId: 'PKL-DEMO-003', token: 'TKN-B56D10', npm: '2310812346', status: 'Aktif' },
  { cardId: 'PKL-DEMO-004', token: 'TKN-19FA77', npm: '2310812348', status: 'Aktif' },
];

/** Pilihan plat yang "dibaca" oleh OCR tiruan. null = tidak terbaca. */
export const SIM_PLATES: readonly { id: string; plate: string | null; label: string }[] = [
  ...VEHICLES.map((v) => ({ id: v.plate, plate: v.plate, label: `${v.plate} · ${v.type}` })),
  { id: 'asing', plate: 'B 7777 XY', label: 'B 7777 XY · tidak terdaftar' },
  { id: 'buram', plate: null, label: 'Plat buram (tidak terbaca)' },
];

export const SCENARIOS = [
  { id: 'ok', label: 'Kartu aktif, plat cocok', card: 'PKL-DEMO-001', sim: 'L 1234 AB', tone: 'ok' },
  { id: 'unknown', label: 'Kartu tidak terdaftar', card: 'PKL-DEMO-999', sim: 'L 1234 AB', tone: 'bad' },
  { id: 'inactive', label: 'Kartu tidak aktif', card: 'PKL-DEMO-002', sim: 'L 4321 EF', tone: 'bad' },
  { id: 'mismatch', label: 'Kartu aktif, plat tidak cocok', card: 'PKL-DEMO-001', sim: 'W 5678 CD', tone: 'warn' },
  { id: 'blur', label: 'Plat nomor tidak terbaca', card: 'PKL-DEMO-001', sim: 'buram', tone: 'warn' },
] as const;

export const DEMO_CARD_OPTIONS = ['PKL-DEMO-001', 'PKL-DEMO-002', 'PKL-DEMO-003', 'PKL-DEMO-004', 'PKL-DEMO-999'];

const seed = (id: string, time: string, npm: string | null, cardId: string | null, input: string, plate: string | null, code: ResultCode): AccessLog => ({
  id, time, npm, cardId, input, plate, code, ok: code === 'OK', gate: code === 'OK' ? 'Dibuka' : 'Tetap tertutup', sample: true,
  name: STUDENTS.find((s) => s.npm === npm)?.name ?? null,
});
export const SAMPLE_LOGS: readonly AccessLog[] = [
  seed('s3', '2026-12-14T08:12:40+07:00', '2310812348', 'PKL-DEMO-004', 'PKL-DEMO-004', 'N 9012 GH', 'OK'),
  seed('s2', '2026-12-14T07:48:05+07:00', null, null, 'PKL-DEMO-999', null, 'UNKNOWN'),
  seed('s1', '2026-12-14T07:31:22+07:00', '2310812346', 'PKL-DEMO-003', 'PKL-DEMO-003', 'W 5678 CD', 'OK'),
];
