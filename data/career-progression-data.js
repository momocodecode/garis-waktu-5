// =====================================================================
// DATA JENJANG KARIER BERTAHAP, 5 ARKETIPE, AKSI PROFESI & EVALUASI
// Mode Modern Abadi · 100% Istilah Asli · Bebas Karakter Garis Miring
// =====================================================================

export const WORK_INTENSITY_MODES = [
  {
    id: 'seimbang',
    label: 'Seimbang',
    shortDesc: 'Jaga kesehatan dan stres tetap rendah, kenaikan capaian stabil.',
    capaianDelta: 2,
    pengaruhDelta: 1,
    stressDelta: -4,
    healthDelta: 2,
    promoBonus: -0.05
  },
  {
    id: 'standar',
    label: 'Standar',
    shortDesc: 'Ritme kerja wajar dengan target dan pemulihan seimbang.',
    capaianDelta: 5,
    pengaruhDelta: 3,
    stressDelta: 3,
    healthDelta: 0,
    promoBonus: 0
  },
  {
    id: 'ambisius',
    label: 'Ambisius',
    shortDesc: 'Dorong capaian dan peluang naik pangkat, tapi menguras energi.',
    capaianDelta: 10,
    pengaruhDelta: 6,
    stressDelta: 11,
    healthDelta: -4,
    promoBonus: 0.12
  }
];

export const CAREER_ARCHETYPES = {
  corporate: {
    id: 'corporate',
    label: 'Korporasi dan Profesional',
    allowCompReview: true,
    allowPoach: true,
    tiers: [
      { level: 1, title: 'Junior', minYears: 0, minCapaian: 0, minPengaruh: 0, minIntegritas: 0, salaryMult: 1.0, reqCert: null },
      { level: 2, title: 'Staf', minYears: 1, minCapaian: 60, minPengaruh: 20, minIntegritas: 40, salaryMult: 1.25, reqCert: null },
      { level: 3, title: 'Senior', minYears: 2, minCapaian: 68, minPengaruh: 35, minIntegritas: 45, salaryMult: 1.6, reqCert: null },
      { level: 4, title: 'Ketua Tim', minYears: 2, minCapaian: 74, minPengaruh: 50, minIntegritas: 50, salaryMult: 2.05, reqCert: null },
      { level: 5, title: 'Manajer', minYears: 2, minCapaian: 78, minPengaruh: 62, minIntegritas: 55, salaryMult: 2.7, reqCert: 'cert_mgt', altDegree: 'S2' },
      { level: 6, title: 'Kepala Divisi', minYears: 3, minCapaian: 83, minPengaruh: 74, minIntegritas: 60, salaryMult: 3.6, reqCert: 'cert_mgt', altDegree: 'S2' },
      { level: 7, title: 'Direktur', minYears: 3, minCapaian: 88, minPengaruh: 84, minIntegritas: 65, salaryMult: 4.9, reqCert: 'cert_mgt', altDegree: 'S2' }
    ]
  },
  asn: {
    id: 'asn',
    label: 'Aparatur Negara dan Publik',
    allowCompReview: false,
    allowPoach: false,
    tiers: [
      { level: 1, title: 'Calon Aparatur', minYears: 0, minCapaian: 0, minPengaruh: 0, minIntegritas: 0, salaryMult: 1.0, reqCert: null },
      { level: 2, title: 'Penata Muda', minYears: 1, minCapaian: 62, minPengaruh: 20, minIntegritas: 55, salaryMult: 1.22, reqCert: null },
      { level: 3, title: 'Penata', minYears: 2, minCapaian: 68, minPengaruh: 34, minIntegritas: 60, salaryMult: 1.48, reqCert: null },
      { level: 4, title: 'Kepala Seksi', minYears: 2, minCapaian: 75, minPengaruh: 48, minIntegritas: 65, salaryMult: 1.85, reqCert: 'diklatpim' },
      { level: 5, title: 'Kepala Bidang', minYears: 3, minCapaian: 80, minPengaruh: 64, minIntegritas: 70, salaryMult: 2.35, reqCert: 'diklatpim' },
      { level: 6, title: 'Pejabat Utama', minYears: 3, minCapaian: 86, minPengaruh: 78, minIntegritas: 75, salaryMult: 3.1, reqCert: 'diklatpim' }
    ]
  },
  military: {
    id: 'military',
    label: 'TNI dan Kepolisian',
    allowCompReview: false,
    allowPoach: false,
    tiers: [
      { level: 1, title: 'Prajurit atau Bripda', minYears: 0, minCapaian: 0, minPengaruh: 0, minIntegritas: 0, salaryMult: 1.0, reqCert: null },
      { level: 2, title: 'Bintara atau Briptu', minYears: 2, minCapaian: 64, minPengaruh: 22, minIntegritas: 58, salaryMult: 1.25, reqCert: null },
      { level: 3, title: 'Perwira Pertama', minYears: 2, minCapaian: 72, minPengaruh: 38, minIntegritas: 64, salaryMult: 1.62, reqCert: 'seskoad' },
      { level: 4, title: 'Perwira Menengah', minYears: 3, minCapaian: 78, minPengaruh: 55, minIntegritas: 68, salaryMult: 2.15, reqCert: 'seskoad' },
      { level: 5, title: 'Komandan Satuan', minYears: 3, minCapaian: 84, minPengaruh: 70, minIntegritas: 72, salaryMult: 2.8, reqCert: 'seskoad' },
      { level: 6, title: 'Perwira Tinggi', minYears: 3, minCapaian: 89, minPengaruh: 82, minIntegritas: 76, salaryMult: 3.65, reqCert: 'seskoad' }
    ]
  },
  regulated_academic: {
    id: 'regulated_academic',
    label: 'Profesi Terregulasi dan Akademik',
    allowCompReview: true,
    allowPoach: true,
    tiers: [
      { level: 1, title: 'Magang Profesi', minYears: 0, minCapaian: 0, minPengaruh: 0, minIntegritas: 0, salaryMult: 1.0, reqCert: null },
      { level: 2, title: 'Praktisi Muda', minYears: 1, minCapaian: 64, minPengaruh: 24, minIntegritas: 55, salaryMult: 1.28, reqCert: null },
      { level: 3, title: 'Praktisi Madya', minYears: 2, minCapaian: 72, minPengaruh: 40, minIntegritas: 62, salaryMult: 1.68, reqCert: null },
      { level: 4, title: 'Spesialis atau Ahli', minYears: 2, minCapaian: 78, minPengaruh: 54, minIntegritas: 68, salaryMult: 2.25, reqCert: null },
      { level: 5, title: 'Konsultan Senior', minYears: 3, minCapaian: 83, minPengaruh: 68, minIntegritas: 72, salaryMult: 3.0, reqCert: null },
      { level: 6, title: 'Pimpinan atau Guru Besar', minYears: 3, minCapaian: 88, minPengaruh: 80, minIntegritas: 76, salaryMult: 4.1, reqCert: null }
    ]
  },
  operational: {
    id: 'operational',
    label: 'Operasional dan Layanan Lapangan',
    allowCompReview: true,
    allowPoach: true,
    tiers: [
      { level: 1, title: 'Pemula', minYears: 0, minCapaian: 0, minPengaruh: 0, minIntegritas: 0, salaryMult: 1.0, reqCert: null },
      { level: 2, title: 'Operator atau Kru', minYears: 1, minCapaian: 60, minPengaruh: 18, minIntegritas: 45, salaryMult: 1.24, reqCert: null },
      { level: 3, title: 'Operator Senior', minYears: 2, minCapaian: 68, minPengaruh: 34, minIntegritas: 50, salaryMult: 1.58, reqCert: null },
      { level: 4, title: 'Penyelia Lapangan', minYears: 2, minCapaian: 75, minPengaruh: 48, minIntegritas: 56, salaryMult: 2.02, reqCert: null },
      { level: 5, title: 'Kepala Operasional', minYears: 3, minCapaian: 82, minPengaruh: 64, minIntegritas: 62, salaryMult: 2.65, reqCert: null }
    ]
  }
};

// Pemetaan eksplisit seluruh 53 pekerjaan penuh waktu (ADULT_JOBS, STATE_TRACKS, ABROAD_JOBS)
export const JOB_ARCHETYPE_MAP = {
  // Corporate (Swasta, BUMN, Bank, Teknologi, Media, Profesional LN, Remote)
  admin_swasta: 'corporate',
  swe: 'corporate',
  bumn: 'corporate',
  bumn_teknis: 'corporate',
  marketing_hr: 'corporate',
  agronomis: 'corporate',
  auditor: 'corporate',
  banker: 'corporate',
  insinyur_arsitek: 'corporate',
  jurnalis: 'corporate',
  model_musik: 'corporate',
  abroad_swe: 'corporate',
  abroad_data_analyst: 'corporate',
  abroad_consultant: 'corporate',
  abroad_io_staff: 'corporate',
  abroad_remote_dev: 'corporate',
  abroad_remote_design: 'corporate',

  // ASN & Politik
  cpns: 'asn',
  pppk: 'asn',
  cpns_kesehatan: 'asn',
  cpns_guru: 'asn',
  cpns_keuangan: 'asn',
  cpns_hukum: 'asn',
  cpns_teknis: 'asn',
  politik: 'asn',

  // Military & Police
  tni_bintara: 'military',
  polri_perwira: 'military',

  // Regulated & Academic (Medis, Hukum, Pendidikan, Riset LN)
  perawat: 'regulated_academic',
  apoteker: 'regulated_academic',
  psikolog: 'regulated_academic',
  dokter: 'regulated_academic',
  guru: 'regulated_academic',
  dosen: 'regulated_academic',
  advokat: 'regulated_academic',
  notaris: 'regulated_academic',
  abroad_researcher: 'regulated_academic',
  abroad_nurse_intl: 'regulated_academic',
  abroad_lawyer_intl: 'regulated_academic',

  // Operational (Manufaktur, Kuliner, Ritel, Transportasi, Damkar, Pelayaran, Penerbangan, Lapangan LN)
  operator: 'operational',
  damkar: 'operational',
  kasir: 'operational',
  chef: 'operational',
  ojol: 'operational',
  taksi_online: 'operational',
  sopir_angkot: 'operational',
  sopir_bus: 'operational',
  sopir_truk: 'operational',
  pelaut: 'operational',
  pilot: 'operational',
  abroad_hospitality: 'operational',
  abroad_caregiver: 'operational',
  abroad_tokutei: 'operational',
  abroad_warehouse: 'operational'
};

// Syarat kredensial khusus per jobId pada tingkat tertentu
export const JOB_TIER_SPECIAL_REQUIREMENTS = {
  dokter: { 4: { cert: 'ppds', label: 'Pendidikan Dokter Spesialis (PPDS)' } },
  guru: { 3: { cert: 'ppg', label: 'Pendidikan Profesi Guru (PPG)' } },
  advokat: { 3: { cert: 'pkpa', label: 'Pendidikan Khusus Profesi Advokat (PKPA)' } },
  dosen: { 4: { degree: 'S3', label: 'Gelar Doktor (S3) untuk Lektor Kepala dan Guru Besar' } },
  pelaut: { 3: { cert: 'skk_laut', label: 'Sertifikat Kepelautan (SKK)' } },
  pilot: { 2: { cert: 'pilot_cpl', label: 'Lisensi Pilot Komersial (CPL dan ATPL)' } },
  swe: { 4: { cert: 'cert_it_data', altDegree: 'S2', label: 'Sertifikasi Teknologi dan Data atau S2' } },
  abroad_swe: { 4: { cert: 'cert_it_data', altDegree: 'S2', label: 'Sertifikasi Teknologi dan Data atau S2' } }
};

export function resolveJobArchetype(careerOrJob) {
  if (!careerOrJob) return 'corporate';
  const id = careerOrJob.jobId || careerOrJob.id;
  if (id && JOB_ARCHETYPE_MAP[id]) return JOB_ARCHETYPE_MAP[id];
  if (careerOrJob.isMil) return 'military';
  if (careerOrJob.isAsn || careerOrJob.isPolitik) return 'asn';
  const sec = careerOrJob.sector || careerOrJob.cat;
  if (['medis', 'hukum', 'pendidikan'].includes(sec)) return 'regulated_academic';
  if (['kuliner', 'publik', 'layanan'].includes(sec)) return 'operational';
  return 'corporate';
}

export function resolveWorkSectorKey(careerOrJob) {
  if (!careerOrJob) return 'korporat';
  const id = careerOrJob.jobId || careerOrJob.id || '';
  if (careerOrJob.isAbroadJob || careerOrJob.isRemote || String(id).startsWith('abroad_')) return 'luar_negeri';
  if (careerOrJob.isMil) return 'militer';
  if (careerOrJob.isAsn || careerOrJob.isPolitik) return 'asn_publik';
  if (['swe', 'jurnalis', 'model_musik'].includes(id)) return 'teknologi_kreatif';
  const sec = careerOrJob.sector || careerOrJob.cat || '';
  if (sec === 'medis') return 'medis';
  if (sec === 'hukum' || sec === 'pendidikan') return 'hukum_akademik';
  if (sec === 'kuliner' || sec === 'publik' || ['operator', 'ojol', 'taksi_online', 'sopir_angkot', 'sopir_bus', 'sopir_truk', 'pelaut', 'pilot', 'damkar'].includes(id)) {
    return 'operasional';
  }
  return 'korporat';
}

export const SECTOR_LABELS = {
  korporat: 'Korporasi dan Keuangan',
  teknologi_kreatif: 'Teknologi dan Kreatif',
  asn_publik: 'Birokrasi dan Layanan Publik',
  militer: 'Pertahanan dan Keamanan',
  medis: 'Kesehatan dan Medis',
  hukum_akademik: 'Hukum dan Akademik',
  operasional: 'Operasional dan Lapangan',
  luar_negeri: 'Global dan Lintas Negara'
};

// 4 Aksi Profesi spesifik per sektor (kuota maks 2x per tahun)
export const PROFESSION_ACTIONS = {
  korporat: [
    {
      id: 'corp_presentasi',
      label: 'Susun Presentasi Strategis',
      desc: 'Siapkan paparan tajam untuk rapat pimpinan.',
      effects: { capaian: 8, pengaruh: 5, stres: 5, industryReputation: 2 }
    },
    {
      id: 'corp_audit',
      label: 'Rapikan Audit Pembukuan',
      desc: 'Periksa dokumen keuangan dan kepatuhan laporan.',
      effects: { capaian: 6, integritas: 6, stres: 4, industryReputation: 1 }
    },
    {
      id: 'corp_lintas_tim',
      label: 'Pimpin Rapat Lintas Tim',
      desc: 'Selaraskan target antar divisi dan bangun dukungan.',
      effects: { capaian: 5, pengaruh: 8, stres: 6, industryReputation: 2 }
    },
    {
      id: 'corp_jejaring',
      label: 'Bangun Jejaring Klien',
      desc: 'Rawat relasi mitra dan perluas reputasi industri.',
      effects: { pengaruh: 7, industryReputation: 4, stres: 3, kebahagiaan: 2 }
    }
  ],
  teknologi_kreatif: [
    {
      id: 'tech_arsitektur',
      label: 'Perbaiki Arsitektur Sistem',
      desc: 'Tingkatkan keandalan dan pangkas utang teknis.',
      effects: { capaian: 9, integritas: 4, stres: 6, industryReputation: 2 }
    },
    {
      id: 'tech_fitur',
      label: 'Kirim Fitur Prioritas',
      desc: 'Tuntaskan rilis utama lebih cepat dari jadwal.',
      effects: { capaian: 10, pengaruh: 4, stres: 8, industryReputation: 2 }
    },
    {
      id: 'tech_tinjau',
      label: 'Tinjau Karya Rekan',
      desc: 'Bantu tim menjaga mutu kode dan desain bersama.',
      effects: { capaian: 5, pengaruh: 7, integritas: 3, stres: 3 }
    },
    {
      id: 'tech_portofolio',
      label: 'Pamerkan Karya Portofolio',
      desc: 'Bagikan studi kasus teknis ke komunitas profesi.',
      effects: { pengaruh: 6, industryReputation: 5, stres: 2, kebahagiaan: 3 }
    }
  ],
  asn_publik: [
    {
      id: 'asn_layanan',
      label: 'Percepat Layanan Publik',
      desc: 'Pangkas antrean dan bantu warga dengan sigap.',
      effects: { capaian: 8, integritas: 6, kebahagiaan: 3, stres: 4 }
    },
    {
      id: 'asn_kebijakan',
      label: 'Susun Naskah Kebijakan',
      desc: 'Rancang telaah berbasis data untuk pimpinan instansi.',
      effects: { capaian: 7, pengaruh: 6, stres: 5, industryReputation: 2 }
    },
    {
      id: 'asn_lapangan',
      label: 'Turun Pantau Lapangan',
      desc: 'Cek langsung pelaksanaan program di masyarakat.',
      effects: { capaian: 6, pengaruh: 5, integritas: 5, stres: 5 }
    },
    {
      id: 'asn_koordinasi',
      label: 'Koordinasi Lintas Instansi',
      desc: 'Bangun sinergi dengan dinas dan lembaga mitra.',
      effects: { pengaruh: 8, capaian: 4, stres: 4, industryReputation: 2 }
    }
  ],
  militer: [
    {
      id: 'mil_siaga',
      label: 'Latihan Kesiapsiagaan',
      desc: 'Asah ketangguhan fisik dan ketepatan prosedur.',
      effects: { capaian: 8, kesehatan: 3, stres: 5, industryReputation: 2 }
    },
    {
      id: 'mil_patroli',
      label: 'Patroli Keamanan Wilayah',
      desc: 'Jaga ketertiban dan respons cepat di sektor tugas.',
      effects: { capaian: 7, integritas: 5, pengaruh: 4, stres: 5 }
    },
    {
      id: 'mil_bina',
      label: 'Bina Kedisiplinan Regu',
      desc: 'Perkuat kekompakan dan teladan bagi anggota.',
      effects: { pengaruh: 8, integritas: 4, capaian: 5, stres: 4 }
    },
    {
      id: 'mil_evaluasi',
      label: 'Evaluasi Operasi Lapangan',
      desc: 'Tulis laporan taktis untuk peningkatan kesiapan.',
      effects: { capaian: 6, pengaruh: 5, integritas: 4, stres: 3 }
    }
  ],
  medis: [
    {
      id: 'med_shift',
      label: 'Jaga Shift Intensif',
      desc: 'Tangani pasien prioritas dengan ketelitian penuh.',
      effects: { capaian: 10, integritas: 4, stres: 9, kesehatan: -2 }
    },
    {
      id: 'med_klinis',
      label: 'Diskusi Kasus Klinis',
      desc: 'Bahas penanganan kasus sulit bersama tim medis.',
      effects: { capaian: 7, pengaruh: 6, industryReputation: 3, stres: 4 }
    },
    {
      id: 'med_edukasi',
      label: 'Edukasi Pasien dan Keluarga',
      desc: 'Berikan penjelasan tenang agar perawatan lebih efektif.',
      effects: { integritas: 6, pengaruh: 5, kebahagiaan: 4, stres: 2 }
    },
    {
      id: 'med_protokol',
      label: 'Perbarui Protokol Medis',
      desc: 'Pelajari pedoman terbaru demi keselamatan pasien.',
      effects: { capaian: 6, integritas: 5, industryReputation: 3, stres: 3 }
    }
  ],
  hukum_akademik: [
    {
      id: 'law_berkas',
      label: 'Bedah Berkas Perkara',
      desc: 'Susun argumen dan bukti kuat secara terstruktur.',
      effects: { capaian: 9, integritas: 4, stres: 6, industryReputation: 2 }
    },
    {
      id: 'law_publikasi',
      label: 'Terbitkan Tulisan Ilmiah',
      desc: 'Kirim riset atau opini ahli ke forum bereputasi.',
      effects: { capaian: 7, industryReputation: 5, pengaruh: 5, stres: 5 }
    },
    {
      id: 'law_bimbing',
      label: 'Bimbing Mahasiswa atau Junior',
      desc: 'Bagikan ilmu dan perkuat reputasi pembimbing.',
      effects: { pengaruh: 7, integritas: 5, kebahagiaan: 3, stres: 3 }
    },
    {
      id: 'law_mediasi',
      label: 'Dampingi Mediasi',
      desc: 'Cari jalan tengah adil tanpa memperkeruh sengketa.',
      effects: { integritas: 7, pengaruh: 6, capaian: 4, stres: 4 }
    }
  ],
  operasional: [
    {
      id: 'ops_alur',
      label: 'Optimalkan Alur Kerja',
      desc: 'Rapikan proses harian agar target tercapai lebih cepat.',
      effects: { capaian: 9, pengaruh: 4, stres: 5, industryReputation: 2 }
    },
    {
      id: 'ops_keselamatan',
      label: 'Inspeksi Keselamatan',
      desc: 'Cek alat dan standar keamanan sebelum operasi berjalan.',
      effects: { integritas: 7, capaian: 6, stres: 3, industryReputation: 2 }
    },
    {
      id: 'ops_pelanggan',
      label: 'Tangani Keluhan Pelanggan',
      desc: 'Redam masalah langsung di tempat secara profesional.',
      effects: { pengaruh: 7, capaian: 5, kebahagiaan: 2, stres: 5 }
    },
    {
      id: 'ops_darurat',
      label: 'Simulasi Prosedur Darurat',
      desc: 'Latih kesiapan regu menghadapi gangguan mendadak.',
      effects: { capaian: 7, integritas: 5, pengaruh: 4, stres: 4 }
    }
  ],
  luar_negeri: [
    {
      id: 'ab_standar',
      label: 'Adaptasi Standar Global',
      desc: 'Sesuaikan mutu kerja dengan tolok ukur internasional.',
      effects: { capaian: 9, industryReputation: 4, stres: 5 }
    },
    {
      id: 'ab_zona',
      label: 'Sinkronisasi Lintas Zona Waktu',
      desc: 'Pimpin koordinasi mulus dengan tim antar negara.',
      effects: { pengaruh: 8, capaian: 6, stres: 7, industryReputation: 2 }
    },
    {
      id: 'ab_diaspora',
      label: 'Bangun Reputasi Diaspora',
      desc: 'Aktif di forum profesional dan komunitas kerja setempat.',
      effects: { pengaruh: 7, industryReputation: 5, kebahagiaan: 3, stres: 2 }
    },
    {
      id: 'ab_sertif',
      label: 'Ambil Pelatihan Internasional',
      desc: 'Perdalam kompetensi teknis agar sponsor makin yakin.',
      effects: { capaian: 7, integritas: 4, industryReputation: 4, stres: 4 }
    }
  ]
};

export const ANNUAL_EVAL_GRADES = [
  { min: 85, id: 'istimewa', label: 'Sangat Memuaskan', tone: 'good', bonusMonths: 1.5, repGain: 6, merit: true },
  { min: 70, id: 'baik', label: 'Melampaui Target', tone: 'good', bonusMonths: 0.75, repGain: 3, merit: false },
  { min: 52, id: 'cukup', label: 'Memenuhi Standar', tone: 'neutral', bonusMonths: 0.25, repGain: 1, merit: false },
  { min: 36, id: 'kurang', label: 'Perlu Pembinaan', tone: 'warn', bonusMonths: 0, repGain: -2, merit: false },
  { min: 0, id: 'kritis', label: 'Di Bawah Standar', tone: 'bad', bonusMonths: 0, repGain: -5, merit: false }
];

export const COLLEAGUE_ROLES = [
  { id: 'pembimbing', label: 'Pembimbing', desc: 'Atasan langsung atau senior yang menilai kesiapan naik pangkat.' },
  { id: 'pesaing', label: 'Pesaing', desc: 'Rekan selevel yang ikut mengincar posisi strategis yang sama.' },
  { id: 'bawahan', label: 'Bawahan', desc: 'Anggota tim yang mengandalkan arahan dan dukunganmu.' },
  { id: 'rekan', label: 'Rekan', desc: 'Teman satu divisi yang sering membantu tugas harian.' }
];

export const COMP_REVIEW_TIERS = [
  { id: 'konservatif', label: 'Penyesuaian Wajar', pct: 0.05, pctText: '+5%', baseChance: 0.78, riskSp: 0.02, desc: 'Peluang disetujui sangat tinggi, risiko penolakan minimal.' },
  { id: 'kompetitif', label: 'Naik Kompetitif', pct: 0.14, pctText: '+14%', baseChance: 0.52, riskSp: 0.08, desc: 'Seimbang antara lonjakan gaji dan tuntutan bukti capaian.' },
  { id: 'agresif', label: 'Negosiasi Agresif', pct: 0.24, pctText: '+24%', baseChance: 0.26, riskSp: 0.20, desc: 'Imbal hasil terbesar, namun berisiko menurunkan penilaian atasan.' }
];

export function getIndustryReputationTier(rep = 0) {
  const n = Math.max(0, Math.min(100, Number(rep) || 0));
  if (n >= 80) return { label: 'Tokoh Rujukan Industri', tone: 'good' };
  if (n >= 60) return { label: 'Profesional Disegani', tone: 'good' };
  if (n >= 40) return { label: 'Mulai Diperhitungkan', tone: 'neutral' };
  if (n >= 20) return { label: 'Dikenal di Lingkup Kerja', tone: 'neutral' };
  return { label: 'Merintis Nama', tone: 'muted' };
}
