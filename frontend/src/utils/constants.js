export const ROLE_LABELS = {
  admin: 'Admin',
  petugas: 'Petugas',
  peminjam: 'Peminjam',
};

export const STATUS_LABELS = {
  menunggu: 'Menunggu',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
  dikembalikan: 'Dikembalikan',
};

export const KONDISI_LABELS = {
  baik: 'Baik',
  'rusak ringan': 'Rusak Ringan',
  'rusak berat': 'Rusak Berat',
};

export const STATUS_OPTIONS = [
  { value: 'menunggu', label: 'Menunggu' },
  { value: 'disetujui', label: 'Disetujui' },
  { value: 'ditolak', label: 'Ditolak' },
  { value: 'dikembalikan', label: 'Dikembalikan' },
];

export const KONDISI_OPTIONS = [
  { value: 'baik', label: 'Baik' },
  { value: 'rusak ringan', label: 'Rusak Ringan' },
  { value: 'rusak berat', label: 'Rusak Berat' },
];

export const ROLE_OPTIONS = [
  { value: 'admin', label: 'Admin' },
  { value: 'petugas', label: 'Petugas' },
  { value: 'peminjam', label: 'Peminjam' },
];

export const MAX_PINJAM_AKTIF = 3;
export const DENDA_PER_HARI_PER_UNIT = 2000;
