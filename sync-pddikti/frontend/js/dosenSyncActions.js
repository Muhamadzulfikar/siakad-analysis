import { syncDosenTeachingHistory } from "./api.js";

export const DOSEN_SYNC_ACTIONS = [
  {
    id: "teaching-history",
    label: "Riwayat mengajar",
    description: "Kelas dan mata kuliah dari PDDIKTI",
    icon: "book-open",
    run: (dosen) => syncDosenTeachingHistory(dosen.dikti_id),
    summarize: (result) => (Array.isArray(result) ? result.length : 0),
    successTitle: "Riwayat mengajar tersinkron",
    successMessage: (count, dosen) =>
      `${count} riwayat mengajar ${dosen.name} berhasil disimpan.`,
    emptyTitle: "Riwayat mengajar kosong",
    emptyMessage: (dosen) =>
      `Tidak ada riwayat mengajar ${dosen.name} yang cocok. Periksa PT_NAME pada environment server.`
  }
];
