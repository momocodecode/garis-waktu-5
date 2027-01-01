export const CAREER_SECTORS = [
  { id: 'semua', label: 'Semua' },
  { id: 'korporat', label: 'Korporat & BUMN' },
  { id: 'bank', label: 'Bank' },
  { id: 'medis', label: 'Medis & RS' },
  { id: 'pendidikan', label: 'Pendidikan' },
  { id: 'hukum', label: 'Hukum' },
  { id: 'publik', label: 'Publik & ASN' },
  { id: 'media', label: 'Media & Hiburan' },
  { id: 'kuliner', label: 'Kuliner & Ritel' },
  { id: 'teknik', label: 'Lapangan & Maritim' }
];

export const COWORKER_TRAITS = [
  'suportif', 'penjilat', 'tukang gosip', 'perfeksionis',
  'pemalas', 'sombong', 'humoris', 'pelit', 'gila kerja'
];

export const CERTIFICATIONS = [
  { id: 'diklatpim', name: 'Diklatpim & Uji Kompetensi ASN', cost: 4500000, desc: 'Syarat promosi ASN ke Eselon / Madya' },
  { id: 'ppg', name: 'Sertifikasi PPG Guru', cost: 5500000, minYear: 2015, movedToEducation: true, targetGradTab: 'Profesi', desc: 'Dialihkan ke Tab Sekolah → Lanjut Studi (Profesi PPG).' },
  { id: 'pkpa', name: 'PKPA & Ujian Profesi Advokat', cost: 8500000, reqMajors: ['hukum'], reqAdaptIfAbroad: 'adaptasi_hukum_ri', desc: 'Satu-satunya pintu sertifikasi Advokat (wajib S1 Hukum + adaptasi RI bila lulusan LN).' },
  { id: 'ppds', name: 'Spesialis Kedokteran (PPDS)', cost: 48000000, movedToEducation: true, targetGradTab: 'Profesi', desc: 'Dialihkan ke Tab Sekolah → Lanjut Studi (Profesi PPDS).' },
  { id: 'seskoad', name: 'Sekolah Staf (Secapa / Seskoad / Sespim)', cost: 6000000, desc: 'Syarat promosi Perwira Menengah/Tinggi TNI/Polri' },
  { id: 'pilot_cpl', name: 'Lisensi Pilot (CPL / ATPL)', cost: 120000000, desc: 'Syarat wajib jalur Pilot Maskapai' },
  { id: 'skk_laut', name: 'Sertifikat Kepelautan (SKK)', cost: 7500000, desc: 'Syarat naik ke Mualim / Kapten Kapal' },
  { id: 'cert_mgt', name: 'Sertifikasi Kepemimpinan & Manajemen Eksekutif', cost: 22000000, desc: 'Pelatihan kepemimpinan non-gelar (sejajar S2 Bisnis untuk promosi manajerial).' },
  { id: 'cert_it_data', name: 'Sertifikasi IT, Cloud & Data Science', cost: 6500000, desc: 'Membuka jalur lintas jurusan ke Software Engineer / Data (dengan Kecerdasan ≥ 75).' }
];

// Full-Time Jobs with Real-World Ladders & Promotion Requirements!
export const ADULT_JOBS = [
  // 1. Korporat & BUMN
  {
    id: 'operator', title: 'Operator Pabrik', sector: 'korporat', company: 'PT Manufaktur Nusantara',
    salary: 3500000, reqEdu: 'SD', skckClean: false, quizCat: 'korporat',
    ladder: ['Operator Pabrik', 'Operator Senior', 'Leader Shift', 'Supervisor Produksi', 'Kepala Pabrik'],
    promoRules: [
      { minYears: 2 },
      { minYears: 2 },
      { minYears: 3, reqEdu: 'SMA' },
      { minYears: 3, reqEdu: 'S1' }
    ]
  },
  {
    id: 'admin_swasta', title: 'Staf Administrasi', sector: 'korporat', company: 'PT Karya Mandiri',
    salary: 4600000, reqEdu: 'SMA', skckClean: true, quizCat: 'korporat',
    ladder: ['Staf Administrasi', 'Senior Admin', 'Koordinator Operasional', 'Asisten Manajer', 'Manajer Operasional', 'VP Operasional', 'Direktur Utama (CEO)'],
    promoRules: [
      { minYears: 2 },
      { minYears: 2 },
      { minYears: 2, reqEdu: 'S1' },
      { minYears: 3, reqEdu: 'S1' },
      { minYears: 3, reqCert: 'cert_mgt', reqHint: 'Butuh Sertifikasi Manajemen / S2 Bisnis di menu Pelatihan.' },
      { minYears: 3, reqCert: 'cert_mgt', reqHint: 'Butuh pengalaman panjang & Sertifikasi Manajemen Eksekutif.' }
    ]
  },
  {
    id: 'swe', title: 'Junior Software Engineer', sector: 'korporat', company: 'PT Teknologi Digital Indonesia',
    salary: 9800000, reqEdu: 'S1', minYear: 2000, minIntel: 70, bonusMajor: 'informatika', skckClean: true, quizCat: 'korporat',
    ladder: ['Junior Software Engineer', 'Software Engineer', 'Senior Engineer', 'Tech Lead', 'Engineering Manager', 'VP of Engineering', 'CTO'],
    promoRules: [
      { minYears: 2 },
      { minYears: 2 },
      { minYears: 2 },
      { minYears: 3 },
      { minYears: 3, reqCert: 'cert_mgt', reqHint: 'Butuh Sertifikasi Manajemen Eksekutif.' },
      { minYears: 3, reqCert: 'cert_mgt' }
    ]
  },
  {
    id: 'bumn', title: 'Management Trainee BUMN', sector: 'korporat', company: 'BUMN Persero',
    salary: 9200000, reqEdu: 'S1', maxAge: 28, minIntel: 70, skckClean: true, quizCat: 'korporat',
    ladder: ['Management Trainee BUMN', 'Analis Muda BUMN', 'Asisten Manajer BUMN', 'Manajer BUMN', 'General Manager', 'Direksi BUMN'],
    promoRules: [
      { minYears: 2 },
      { minYears: 2 },
      { minYears: 3 },
      { minYears: 3, reqCert: 'cert_mgt', reqHint: 'Naik ke GM BUMN butuh Sertifikasi Manajemen Eksekutif.' },
      { minYears: 3, reqCert: 'cert_mgt' }
    ]
  },
  // 1b. Korporat, Keuangan & Teknis Tambahan (Zero Dead-End)
  {
    id: 'bumn_teknis', title: 'Analis Teknis / Keuangan BUMN', sector: 'korporat', company: 'BUMN Persero',
    salary: 9800000, reqEdu: 'S1', maxAge: 30, minIntel: 70, skckClean: true, quizCat: 'korporat',
    ladder: ['Analis Teknis / Keuangan BUMN', 'Analis Madya BUMN', 'Asisten Manajer BUMN', 'Manajer BUMN', 'General Manager', 'Direksi BUMN'],
    promoRules: [
      { minYears: 2 },
      { minYears: 2 },
      { minYears: 3 },
      { minYears: 3, reqCert: 'cert_mgt', reqHint: 'Naik ke GM BUMN butuh Sertifikasi Manajemen Eksekutif atau S2 Bisnis.' },
      { minYears: 3, reqCert: 'cert_mgt' }
    ]
  },
  {
    id: 'marketing_hr', title: 'Marketing / HRD / PR Korporat', sector: 'korporat', company: 'PT Dinamika Nusantara',
    salary: 6800000, reqEdu: 'S1', minIntel: 58, skckClean: true, quizCat: 'korporat',
    ladder: ['Staff Marketing / HRD', 'Senior Specialist', 'Asisten Manajer', 'Manajer Divisi', 'VP Human Capital / Brand', 'Direktur'],
    promoRules: [
      { minYears: 2 },
      { minYears: 2 },
      { minYears: 3 },
      { minYears: 3, reqCert: 'cert_mgt', reqHint: 'Naik ke VP butuh Sertifikasi Manajemen Eksekutif atau S2 Bisnis.' },
      { minYears: 3, reqCert: 'cert_mgt' }
    ]
  },
  {
    id: 'agronomis', title: 'Spesialis Agribisnis / Agronomis', sector: 'korporat', company: 'PT Agro Nusantara Tbk',
    salary: 7600000, reqEdu: 'S1', bonusMajor: 'agribisnis', minIntel: 60, skckClean: true, quizCat: 'teknik',
    ladder: ['Agronomis Junior', 'Agronomis Senior', 'Manajer Perkebunan / Rantai Pasok', 'VP Agribisnis', 'Direktur Operasional'],
    promoRules: [
      { minYears: 2 },
      { minYears: 3 },
      { minYears: 3, reqCert: 'cert_mgt' },
      { minYears: 3, reqCert: 'cert_mgt' }
    ]
  },
  // 2. Bank & Keuangan
  {
    id: 'auditor', title: 'Auditor / Akuntan & Konsultan Pajak', sector: 'bank', company: 'KAP & Konsultan Pajak Nusantara',
    salary: 8800000, reqEdu: 'S1', bonusMajor: 'akuntansi', minIntel: 68, skckClean: true, quizCat: 'bank',
    ladder: ['Junior Auditor / Tax Associate', 'Senior Auditor', 'Audit Manager', 'Senior Manager', 'Partner KAP'],
    promoRules: [
      { minYears: 2 },
      { minYears: 2 },
      { minYears: 3 },
      { minYears: 3, reqCert: 'cert_mgt', reqHint: 'Naik ke Partner butuh jam terbang & kualifikasi S2/Manajemen.' }
    ]
  },
  {
    id: 'banker', title: 'Teller / CS Bank', sector: 'bank', company: 'Bank Nasional Tbk',
    salary: 5800000, reqEdu: 'S1', minIntel: 58, skckClean: true, quizCat: 'bank',
    ladder: ['Teller / CS Bank', 'Junior Banker', 'Senior Banker', 'Asisten Kepala Cabang', 'Kepala Cabang', 'Direktur Regional'],
    promoRules: [
      { minYears: 2 },
      { minYears: 2 },
      { minYears: 3 },
      { minYears: 3, reqCert: 'cert_mgt', reqHint: 'Naik ke Kepala Cabang butuh Sertifikasi Manajemen Eksekutif atau S2 Bisnis.' },
      { minYears: 3, reqCert: 'cert_mgt' }
    ]
  },
  // 3. Medis & RS
  {
    id: 'perawat', title: 'Perawat Terampil', sector: 'medis', company: 'RS Umum Daerah',
    salary: 5200000, reqEdu: 'SMA', skckClean: true, quizCat: 'medis',
    ladder: ['Perawat Terampil', 'Perawat Ners', 'Kepala Ruang Perawatan', 'Manajer Keperawatan'],
    promoRules: [
      { minYears: 2, reqEdu: 'S1', reqHint: 'Naik ke Perawat Ners butuh ijazah S1 Keperawatan / Profesi Ners.' },
      { minYears: 3 },
      { minYears: 3 }
    ]
  },
  {
    id: 'apoteker', title: 'Apoteker Klinis / Industri', sector: 'medis', company: 'RS & Farmasi Nusantara',
    salary: 9400000, reqEdu: 'Profesi', bonusMajor: 'farmasi', minIntel: 68, skckClean: true, quizCat: 'medis',
    ladder: ['Apoteker Pratama', 'Apoteker Senior', 'Kepala Instalasi Farmasi', 'Direktur Mutu Farmasi'],
    promoRules: [
      { minYears: 2 },
      { minYears: 3 },
      { minYears: 3, reqCert: 'cert_mgt' }
    ]
  },
  {
    id: 'psikolog', title: 'Psikolog Klinis / Asesor', sector: 'medis', company: 'Klinik & Biro Psikologi Nusantara',
    salary: 9000000, reqEdu: 'Profesi', bonusMajor: 'psikologi', minIntel: 68, skckClean: true, quizCat: 'medis',
    ladder: ['Psikolog Pratama', 'Psikolog Senior', 'Kepala Unit Psikologi', 'Direktur Layanan Klinis'],
    promoRules: [
      { minYears: 2 },
      { minYears: 3 },
      { minYears: 3, reqCert: 'cert_mgt' }
    ]
  },
  {
    id: 'dokter', title: 'Dokter Umum', sector: 'medis', company: 'RS Harapan Nusantara',
    salary: 14500000, reqEdu: 'Profesi', bonusMajor: 'kedokteran', minIntel: 76, skckClean: true, quizCat: 'medis',
    ladder: ['Dokter Umum', 'Dokter Senior', 'Dokter Spesialis', 'Kepala SMF', 'Direktur Rumah Sakit'],
    promoRules: [
      { minYears: 2 },
      { minYears: 2, reqCert: 'ppds', reqHint: 'Untuk naik menjadi Dokter Spesialis, wajib lulus Profesi PPDS di Tab Sekolah → Lanjut Studi.' },
      { minYears: 3 },
      { minYears: 3, reqCert: 'cert_mgt', reqHint: 'Naik ke Direktur RS butuh Sertifikasi Manajemen atau S2 Bisnis.' }
    ]
  },
  // 4. Pendidikan
  {
    id: 'guru', title: 'Guru Honorer', sector: 'pendidikan', company: 'Sekolah Negeri Daerah',
    salary: 2400000, reqEdu: 'S1', skckClean: true, quizCat: 'pendidikan',
    ladder: ['Guru Honorer', 'Guru Tetap', 'Wali Kelas / Koordinator', 'Wakil Kepala Sekolah', 'Kepala Sekolah', 'Kepala Dinas Pendidikan'],
    promoRules: [
      { minYears: 2 },
      { minYears: 2, reqCert: 'ppg', reqHint: 'Guru bersertifikasi memerlukan Profesi PPG di Tab Sekolah → Lanjut Studi.' },
      { minYears: 3 },
      { minYears: 3, reqCert: 'cert_mgt', reqHint: 'Naik ke Kepala Sekolah butuh Sertifikasi Manajemen atau S2.' },
      { minYears: 3 }
    ]
  },
  {
    id: 'dosen', title: 'Asisten Ahli (Dosen)', sector: 'pendidikan', company: 'Universitas Negeri',
    salary: 7400000, reqEdu: 'S2', minIntel: 75, skckClean: true, quizCat: 'pendidikan',
    ladder: ['Asisten Ahli (Dosen)', 'Lektor', 'Lektor Kepala', 'Guru Besar (Profesor)', 'Dekan', 'Rektor'],
    promoRules: [
      { minYears: 2 },
      { minYears: 3, reqEdu: 'S3', reqHint: 'Lektor Kepala membutuhkan kualifikasi S3 (Doktor).' },
      { minYears: 4, reqEdu: 'S3', reqHint: 'Untuk naik ke Guru Besar (Profesor), wajib lulus S3 (Doktor).' },
      { minYears: 3 },
      { minYears: 3 }
    ]
  },
  // 5. Hukum
  {
    id: 'advokat', title: 'Paralegal / Staf Legal', sector: 'hukum', company: 'Firma Hukum Nusantara',
    salary: 6200000, reqEdu: 'S1', bonusMajor: 'hukum', skckClean: true, quizCat: 'hukum',
    ladder: ['Paralegal / Staf Legal', 'Advokat Magang', 'Advokat Associate', 'Senior Associate', 'Junior Partner', 'Managing Partner'],
    promoRules: [
      { minYears: 1, reqCert: 'pkpa', reqHint: 'Wajib lulus PKPA & Ujian Advokat di Tab Pelatihan.' },
      { minYears: 2 },
      { minYears: 3 },
      { minYears: 3 },
      { minYears: 3 }
    ]
  },
  {
    id: 'notaris', title: 'Notaris / PPAT', sector: 'hukum', company: 'Kantor Notaris & PPAT',
    salary: 12500000, reqEdu: 'S2', bonusMajor: 'hukum', minIntel: 68, skckClean: true, quizCat: 'hukum',
    ladder: ['Notaris Muda', 'Notaris Senior', 'Notaris & PPAT Rekanan', 'Managing Notary Partner'],
    promoRules: [
      { minYears: 2 },
      { minYears: 3 },
      { minYears: 3 }
    ]
  },
  // 5b. Teknik Konstruksi & Arsitektur
  {
    id: 'insinyur_arsitek', title: 'Insinyur Sipil / Arsitek Proyek', sector: 'teknik', company: 'PT Wijaya Konstruksi',
    salary: 9200000, reqEdu: 'S1', bonusMajor: 'teknik_sipil', minIntel: 68, skckClean: true, quizCat: 'teknik',
    ladder: ['Junior Engineer / Arsitek', 'Project Engineer', 'Principal Architect / Site Manager', 'Direktur Teknik'],
    promoRules: [
      { minYears: 2 },
      { minYears: 3 },
      { minYears: 3, reqCert: 'cert_mgt' }
    ]
  },
  // 6. Publik & Layanan
  {
    id: 'damkar', title: 'Anggota Damkar', sector: 'publik', company: 'Dinas Pemadam Kebakaran',
    salary: 4600000, reqEdu: 'SMA', skckClean: true, quizCat: 'asn',
    ladder: ['Anggota Damkar', 'Regu Penyelamat Senior', 'Komandan Regu', 'Kepala Seksi Operasi', 'Kepala Dinas Damkar'],
    promoRules: [{ minYears: 2 }, { minYears: 2 }, { minYears: 3, reqEdu: 'S1' }, { minYears: 3, reqCert: 'diklatpim' }]
  },
  // 7. Media & Hiburan
  {
    id: 'jurnalis', title: 'Reporter / Desainer Grafis', sector: 'media', company: 'Media Nusantara',
    salary: 5200000, reqEdu: 'SMA', skckClean: false, quizCat: 'media',
    ladder: ['Reporter / Desainer Grafis', 'Senior Kreatif', 'Editor / Art Director', 'Pemimpin Redaksi'],
    promoRules: [{ minYears: 2 }, { minYears: 3 }, { minYears: 3 }]
  },
  {
    id: 'model_musik', title: 'Model Katalog / Penyanyi Kafe', sector: 'media', company: 'Agensi Hiburan Ibu Kota',
    salary: 5500000, reqEdu: 'SMA', skckClean: false, fameAtTop: true, quizCat: 'media',
    ladder: ['Model Katalog / Penyanyi Kafe', 'Talent Iklan / Rekaman', 'Artis Utama', 'Bintang Pop / Supermodel'],
    promoRules: [{ minYears: 2 }, { minYears: 2 }, { minYears: 3 }]
  },
  // 8. Kuliner & Ritel
  {
    id: 'kasir', title: 'Kasir / Barista Ritel', sector: 'kuliner', company: 'Gerai Ritel Nusantara',
    salary: 3300000, reqEdu: 'SMA', skckClean: false, quizCat: 'kuliner',
    ladder: ['Kasir / Barista Ritel', 'Shift Leader', 'Asisten Manajer Gerai', 'Manajer Area'],
    promoRules: [{ minYears: 2 }, { minYears: 2 }, { minYears: 3 }]
  },
  {
    id: 'chef', title: 'Line Cook Dapur', sector: 'kuliner', company: 'Restoran & Hotel Bintang',
    salary: 4400000, reqEdu: 'SMA', skckClean: false, quizCat: 'kuliner',
    ladder: ['Line Cook Dapur', 'Chef de Partie', 'Sous Chef', 'Executive Chef'],
    promoRules: [{ minYears: 2 }, { minYears: 3 }, { minYears: 3 }]
  },
  // 9. Teknik, Lapangan, Transportasi & Maritim
  {
    id: 'ojol', title: 'Ojek Online', sector: 'teknik', company: 'Mitra Ojek Daring',
    salary: 3900000, reqEdu: 'SMP', minYear: 2015, reqSim: 'C', reqMotor: true, skckClean: false, quizCat: 'teknik',
    ladder: ['Ojek Online', 'Mitra Prioritas', 'Koordinator Komunitas Mitra'],
    promoRules: [{ minYears: 2 }, { minYears: 3 }]
  },
  {
    id: 'taksi_online', title: 'Taksi Online', sector: 'teknik', company: 'Mitra Taksi Daring',
    salary: 5200000, reqEdu: 'SMP', minYear: 2015, reqSim: 'A_UMUM', skckClean: false, quizCat: 'teknik',
    ladder: ['Taksi Online', 'Mitra Taksi Prioritas', 'Koordinator Armada Daring'],
    promoRules: [{ minYears: 2 }, { minYears: 3 }]
  },
  {
    id: 'sopir_angkot', title: 'Sopir Angkot', sector: 'teknik', company: 'Organda / Trayek Kota',
    salary: 3600000, reqEdu: 'SD', reqSim: 'A_UMUM', skckClean: false, quizCat: 'teknik',
    ladder: ['Sopir Angkot', 'Sopir Trayek Utama', 'Mandor Terminal'],
    promoRules: [{ minYears: 2 }, { minYears: 3 }]
  },
  {
    id: 'sopir_bus', title: 'Sopir Bus', sector: 'teknik', company: 'PO Bus Antar-Kota',
    salary: 5800000, reqEdu: 'SMP', reqSim: 'BI_UMUM', skckClean: true, quizCat: 'teknik',
    ladder: ['Sopir Bus', 'Sopir Bus Eksekutif AKAP', 'Kepala Pool Armada'],
    promoRules: [{ minYears: 2 }, { minYears: 3 }]
  },
  {
    id: 'sopir_truk', title: 'Sopir Truk', sector: 'teknik', company: 'Ekspedisi Logistik Nusantara',
    salary: 6100000, reqEdu: 'SMP', reqSim: 'BI_UMUM', skckClean: true, quizCat: 'teknik',
    ladder: ['Sopir Truk', 'Sopir Logistik Lintas Provinsi', 'Koordinator Ekspedisi'],
    promoRules: [{ minYears: 2 }, { minYears: 3 }]
  },
  {
    id: 'pelaut', title: 'ABK Kapal Niaga', sector: 'teknik', company: 'Pelayaran Nusantara',
    salary: 5800000, reqEdu: 'SMA', skckClean: true, quizCat: 'teknik',
    ladder: ['ABK Kapal Niaga', 'Kepala Dek', 'Mualim', 'Nakhoda / Kapten Kapal'],
    promoRules: [
      { minYears: 2 },
      { minYears: 2, reqCert: 'skk_laut', reqHint: 'Naik ke Mualim wajib memiliki Sertifikat Kepelautan (SKK).' },
      { minYears: 3, reqCert: 'skk_laut' }
    ]
  },
  {
    id: 'pilot', title: 'Pilot Trainee', sector: 'teknik', company: 'Maskapai Nasional',
    salary: 16000000, reqEdu: 'SMA', reqCert: 'pilot_cpl', minIntel: 72, skckClean: true, quizCat: 'teknik',
    ladder: ['Pilot Trainee', 'Co-Pilot (First Officer)', 'Kapten Pilot', 'Chief Pilot'],
    promoRules: [{ minYears: 2 }, { minYears: 3 }, { minYears: 4 }]
  }
];

export const STATE_TRACKS = [
  {
    id: 'cpns', title: 'Seleksi CPNS -> PNS', cat: 'asn', isAsn: 'cpns',
    salary: 5600000, reqEdu: 'S1', minAge: 18, maxAge: 35, skckClean: true, minIntel: 64, quizCat: 'asn',
    ladder: ['CPNS (Percobaan 80%)', 'PNS Pertama (III/a)', 'PNS Muda (III/c)', 'PNS Madya (IV/a)', 'Pejabat Eselon II (IV/c)', 'Sekretaris Daerah (IV/e)'],
    promoRules: [
      { minYears: 1 },
      { minYears: 3 },
      { minYears: 3, reqCert: 'diklatpim', reqHint: 'Naik ke Madya/Eselon butuh Diklatpim ASN di menu Pelatihan.' },
      { minYears: 3, reqCert: 'diklatpim' },
      { minYears: 3, reqCert: 'diklatpim' }
    ]
  },
  {
    id: 'pppk', title: 'Seleksi PPPK (Kontrak Instansi)', cat: 'asn', isAsn: 'pppk',
    salary: 5200000, reqEdu: 'S1', minAge: 20, minYear: 2019, skckClean: true, quizCat: 'asn',
    ladder: ['PPPK Ahli Pertama', 'PPPK Ahli Muda', 'PPPK Ahli Madya'],
    promoRules: [{ minYears: 3 }, { minYears: 4, reqCert: 'diklatpim' }]
  },
  {
    id: 'cpns_kesehatan', title: 'CPNS Tenaga Kesehatan (Dokter / Ners / Apoteker)', cat: 'asn', isAsn: 'cpns',
    salary: 7400000, reqEdu: 'Profesi', minAge: 18, maxAge: 35, skckClean: true, minIntel: 68, quizCat: 'medis',
    ladder: ['CPNS Nakes', 'Nakes Pertama (III/b)', 'Nakes Muda (III/d)', 'Nakes Madya (IV/a)', 'Kepala RSUD / Dinkes'],
    promoRules: [
      { minYears: 1 },
      { minYears: 3 },
      { minYears: 3, reqCert: 'diklatpim' },
      { minYears: 3, reqCert: 'diklatpim' }
    ]
  },
  {
    id: 'cpns_guru', title: 'CPNS / PPPK Guru Negeri', cat: 'asn', isAsn: 'cpns',
    salary: 5800000, reqEdu: 'S1', minAge: 18, maxAge: 35, skckClean: true, minIntel: 60, quizCat: 'pendidikan',
    ladder: ['CPNS Guru', 'Guru Pertama (III/a)', 'Guru Muda (III/c)', 'Guru Madya (IV/a)', 'Kepala Sekolah Negeri'],
    promoRules: [
      { minYears: 1 },
      { minYears: 2, reqCert: 'ppg', reqHint: 'Guru bersertifikasi memerlukan Profesi PPG di Tab Sekolah → Lanjut Studi.' },
      { minYears: 3, reqCert: 'diklatpim' },
      { minYears: 3, reqCert: 'diklatpim' }
    ]
  },
  {
    id: 'cpns_keuangan', title: 'CPNS Keuangan & Auditor (BPK / DJP / Kemenkeu)', cat: 'asn', isAsn: 'cpns',
    salary: 7800000, reqEdu: 'S1', minAge: 18, maxAge: 35, skckClean: true, minIntel: 70, quizCat: 'bank',
    ladder: ['CPNS Auditor / Analis Keuangan', 'Auditor Pertama (III/a)', 'Auditor Muda (III/c)', 'Auditor Madya (IV/a)', 'Kepala Kantor / Inspektur', 'Pejabat Eselon II Kemenkeu'],
    promoRules: [
      { minYears: 1 },
      { minYears: 3 },
      { minYears: 3, reqCert: 'diklatpim' },
      { minYears: 3, reqCert: 'diklatpim' },
      { minYears: 3, reqCert: 'diklatpim' }
    ]
  },
  {
    id: 'cpns_hukum', title: 'CPNS Kejaksaan & Kehakiman (Jaksa / Hakim)', cat: 'asn', isAsn: 'cpns',
    salary: 8200000, reqEdu: 'S1', minAge: 18, maxAge: 35, skckClean: true, minIntel: 72, quizCat: 'hukum',
    ladder: ['CPNS Hukum', 'Calon Jaksa / Hakim', 'Jaksa / Hakim Pratama', 'Jaksa / Hakim Madya', 'Hakim Tinggi / Kajati', 'Hakim Agung / Jaksa Agung'],
    promoRules: [
      { minYears: 1 },
      { minYears: 3 },
      { minYears: 3, reqCert: 'diklatpim' },
      { minYears: 3, reqCert: 'diklatpim' },
      { minYears: 4, reqCert: 'diklatpim' }
    ]
  },
  {
    id: 'cpns_teknis', title: 'CPNS Teknis (PUPR / Kominfo / BPS / Pertanian)', cat: 'asn', isAsn: 'cpns',
    salary: 6600000, reqEdu: 'S1', minAge: 18, maxAge: 35, skckClean: true, minIntel: 66, quizCat: 'teknik',
    ladder: ['CPNS Teknis', 'Analis Teknis Pertama (III/a)', 'Analis Muda (III/c)', 'Analis Madya (IV/a)', 'Kepala Balai / Dinas'],
    promoRules: [
      { minYears: 1 },
      { minYears: 3 },
      { minYears: 3, reqCert: 'diklatpim' },
      { minYears: 3, reqCert: 'diklatpim' }
    ]
  },
  {
    id: 'tni_bintara', title: 'TNI (AD / AL / AU) — Bintara', cat: 'tni_polri', isMil: 'TNI',
    salary: 5100000, reqEdu: 'SMA', minAge: 18, maxAge: 24, minAtlet: 55, skckClean: true, quizCat: 'tni_polri',
    ladder: ['Serda TNI', 'Serka TNI', 'Peltu TNI', 'Letda TNI (Secapa)', 'Kapten TNI', 'Mayor TNI', 'Kolonel TNI'],
    promoRules: [
      { minYears: 2 },
      { minYears: 3 },
      { minYears: 3, reqCert: 'seskoad', reqHint: 'Alih golongan Bintara ke Perwira wajib lulus Secapa/Seskoad.' },
      { minYears: 3 },
      { minYears: 3, reqCert: 'seskoad' },
      { minYears: 3, reqCert: 'seskoad' }
    ]
  },
  {
    id: 'polri_perwira', title: 'Polri — Jalur Perwira (Akpol / SIPSS)', cat: 'tni_polri', isMil: 'Polri',
    salary: 6400000, reqEdu: 'S1', minAge: 18, maxAge: 28, minAtlet: 60, minIntel: 65, skckClean: true, quizCat: 'tni_polri',
    ladder: ['Ipda Polri', 'Iptu Polri', 'AKP Polri', 'Kompol Polri', 'Kombes Polri', 'Irjen / Jenderal Polisi'],
    promoRules: [
      { minYears: 2 },
      { minYears: 2 },
      { minYears: 3, reqCert: 'seskoad', reqHint: 'Naik ke Perwira Menengah/Tinggi wajib Sespim/Seskoad.' },
      { minYears: 3, reqCert: 'seskoad' },
      { minYears: 4, reqCert: 'seskoad' }
    ]
  },
  {
    id: 'politik', title: 'Karier Politik (Caleg -> Pejabat Publik)', cat: 'politik', isPolitik: true,
    salary: 12000000, reqEdu: 'SMA', minAge: 21, minRepKampung: 65, modal: 25000000, skckClean: true, fameAtTop: true, quizCat: 'asn',
    ladder: ['Anggota DPRD Daerah', 'Anggota DPR RI', 'Kepala Daerah (Wali Kota/Bupati)', 'Gubernur / Menteri'],
    promoRules: [{ minYears: 3 }, { minYears: 3 }, { minYears: 4 }]
  }
];

export const TEEN_JOBS = [
  { id: 'jaga_warung', title: 'Bantu Jaga Warung Tetangga', salary: 520000, minAge: 12, hours: 2, weeklyHours: 14, desc: 'Jaga warung sore/malam, gaji bulanan tetap.' },
  { id: 'loper', title: 'Loper Koran / Antar Galon Ringan', salary: 480000, minAge: 12, hours: 2, weeklyHours: 12, desc: 'Antar pesanan rutin tiap pagi/sore di lingkungan sekitar.' },
  { id: 'jaga_fotokopi', title: 'Bantu Toko Fotokopi / ATK', salary: 680000, minAge: 13, hours: 3, weeklyHours: 18, desc: 'Melayani fotokopi, jilid tugas, dan kasir toko.' },
  { id: 'admin_olshop', title: 'Admin Media Sosial / Olshop', salary: 950000, minAge: 13, minYear: 2014, hours: 2, weeklyHours: 14, desc: 'Balas chat pembeli dan rekap paket setiap hari.' },
  { id: 'les_sd', title: 'Guru Les Anak SD', salary: 840000, minAge: 15, minIntel: 58, hours: 2, weeklyHours: 12, desc: 'Mengajar PR dan berhitung anak SD 4× seminggu.' },
  { id: 'kurir_sore', title: 'Kurir Paket Sore / Laundry', salary: 920000, minAge: 15, hours: 2.5, weeklyHours: 16, desc: 'Antar-jemput paket & cucian pelanggan rutin tiap sore.' },
  { id: 'kasir_pt', title: 'Barista / Kasir / Kru Bioskop', salary: 1080000, minAge: 15, hours: 3, weeklyHours: 18, desc: 'Shift sore/akhir pekan, gaji bulanan & pengalaman kerja.' },
  { id: 'jaga_warnet', title: 'Operator Warnet / Kafe Malam', salary: 1180000, minAge: 16, minYear: 1998, hours: 3, weeklyHours: 21, desc: 'Shift malam rutin, bayaran lumayan tapi cukup menguras jam.' },
  { id: 'asdos', title: 'Asisten Dosen / Lab (Mahasiswa)', salary: 1350000, minAge: 18, studentOnly: true, hours: 2.5, weeklyHours: 15, desc: 'Bantu praktikum & koreksi tugas kampus setiap minggu.' }
];

export const FREELANCE_GIGS = [
  { id: 'fl_suruh', title: 'Jasa Suruh / Belanja Warung', ico: '🛍️', minAge: 12, basePay: 35000, hourly: true, defaultHours: 2, minHours: 1, maxHours: 4, unit: 'jam' },
  { id: 'fl_pet_walk', title: 'Ajak Jalan Hewan Peliharaan', ico: '🐕', minAge: 12, basePay: 40000, hourly: true, defaultHours: 2, minHours: 1, maxHours: 4, unit: 'jam' },
  { id: 'fl_babysit', title: 'Jaga Anak Tetangga (Momong)', ico: '🍼', minAge: 12, basePay: 45000, hourly: true, defaultHours: 3, minHours: 2, maxHours: 6, unit: 'jam' },
  { id: 'fl_rumput', title: 'Bersih Halaman / Potong Rumput', ico: '🌿', minAge: 12, basePay: 50000, hourly: true, defaultHours: 3, minHours: 2, maxHours: 5, unit: 'jam' },
  { id: 'fl_pet_sit', title: 'Titip & Rawat Kucing Tetangga', ico: '🐈', minAge: 12, basePay: 125000, hourly: false, unit: 'hari' },
  { id: 'fl_desain', title: 'Ketik Tugas / Desain Grafis Lepas', ico: '💻', minAge: 14, minYear: 2004, basePay: 75000, hourly: true, defaultHours: 3, minHours: 2, maxHours: 6, unit: 'jam' },
  { id: 'fl_les', title: 'Tutor / Les Privat Per Jam', ico: '✏️', minAge: 15, basePay: 65000, hourly: true, defaultHours: 2, minHours: 1, maxHours: 5, unit: 'jam' },
  { id: 'fl_lansia', title: 'Pendamping Lansia Per Jam', ico: '🩺', minAge: 17, basePay: 70000, hourly: true, defaultHours: 4, minHours: 2, maxHours: 6, unit: 'jam' },
  { id: 'fl_servis', title: 'Tukang Servis / Perbaikan Rumah', ico: '🔨', minAge: 18, basePay: 110000, hourly: true, defaultHours: 3, minHours: 2, maxHours: 6, unit: 'jam' },
  { id: 'fl_coding', title: 'Proyek IT / Coding & Data Lepas', ico: '💻', minAge: 18, basePay: 220000, hourly: true, defaultHours: 3, minHours: 2, maxHours: 6, unit: 'jam', reqLinear: true },
  { id: 'fl_pajak_akuntansi', title: 'Jasa Pembukuan / Pajak UMKM', ico: 'chart', minAge: 18, basePay: 210000, hourly: true, defaultHours: 3, minHours: 2, maxHours: 6, unit: 'jam', reqLinear: true },
  { id: 'fl_konsultasi_hukum', title: 'Konsultasi Hukum & Kontrak', ico: 'scroll', minAge: 18, basePay: 250000, hourly: true, defaultHours: 2, minHours: 1, maxHours: 5, unit: 'jam', reqLinear: true }
];

export const BUSINESS_CATALOG = [
  { id: 'warung_kopi', name: 'Warung Makan / Angkringan', modal: 12000000, monthlyNet: 2600000, staff: 1 },
  { id: 'kedai_kopi', name: 'Kedai Kopi Kekinian', modal: 28000000, monthlyNet: 5400000, staff: 2 },
  { id: 'laundry', name: 'Usaha Laundry Kiloan', modal: 25000000, monthlyNet: 4800000, staff: 2 },
  { id: 'bengkel', name: 'Bengkel Motor & Servis', modal: 40000000, monthlyNet: 7200000, staff: 3 },
  { id: 'kelontong', name: 'Toko Kelontong / Sembako', modal: 32000000, monthlyNet: 5800000, staff: 2 },
  { id: 'konveksi', name: 'Usaha Konveksi & Sablon', modal: 65000000, monthlyNet: 11000000, staff: 5 },
  { id: 'cv_jasa', name: 'Agensi / CV Jasa', modal: 120000000, monthlyNet: 19500000, staff: 7 },
  { id: 'pt_besar', name: 'Perusahaan Terbatas (PT)', modal: 280000000, monthlyNet: 44000000, staff: 15 }
];

export const BUSINESS_LEVELS = ['UMKM', 'Bercabang', 'PT Menengah', 'Holding Group', 'Tbk (IPO)'];

export const BUSINESS_STRATEGIES = [
  {
    id: 'margin',
    label: 'Fokus Margin',
    desc: 'Efisiensi operasional ketat: laba tahunan +15%, moral staf −2.',
    profitMult: 1.15,
    valGrowth: 1.04,
    moraleDelta: -2,
    repDelta: 1,
    strikeRisk: 0.08
  },
  {
    id: 'ekspansi',
    label: 'Ekspansi Agresif',
    desc: 'Promo & penetrasi pasar: valuasi +12%, reputasi +4, laba awal sedikit tertekan (95%), moral −4.',
    profitMult: 0.95,
    valGrowth: 1.12,
    moraleDelta: -4,
    repDelta: 4,
    strikeRisk: 0.14
  },
  {
    id: 'karyawan',
    label: 'Jaga Karyawan',
    desc: 'Bonus & budaya sehat: moral +8, reputasi +5, risiko mogok minim, laba stabil (96%).',
    profitMult: 0.96,
    valGrowth: 1.05,
    moraleDelta: 8,
    repDelta: 5,
    strikeRisk: 0.02
  }
];

export const BUSINESS_ANNUAL_EVENTS = [
  {
    id: 'akuisisi',
    title: 'Tawaran Akuisisi Investor',
    desc: 'Grup investor besar melirik kinerja usahamu dan mengajukan penawaran beli tunai di atas harga pasar (1,35x valuasi).',
    choices: [
      { id: 'accept', label: 'Terima Akuisisi (Jual Tunai 1,35x Valuasi)', hint: 'Cair dana besar · Bisnis berpindah tangan' },
      { id: 'reject', label: 'Tolak & Pertahankan Kontrol', hint: '+6 Reputasi · Fokus bangun kerajaan bisnis sendiri' }
    ]
  },
  {
    id: 'viral_tiktok',
    title: 'Usaha Viral di TikTok!',
    desc: 'Konten pelanggan yang mengulas produkmu mendadak tembus jutaan tayangan. Antrean pesanan membludak drastis!',
    choices: [
      { id: 'push', label: 'Gencarkan Produksi & Live Promo', hint: '+35% Laba tahun ini · +8 Reputasi · −4 Moral staf' },
      { id: 'steady', label: 'Jaga Kualitas & Batasi Kuota Harian', hint: '+15% Laba · +5 Reputasi · Moral tetap aman' }
    ]
  },
  {
    id: 'mogok_kerja',
    title: 'Karyawan Ancam Mogok Kerja',
    desc: 'Sebagian staf mengeluhkan beban lembur dan menuntut kenaikan insentif tahunan.',
    choices: [
      { id: 'bonus', label: 'Beri Bonus & Dialog Terbuka', hint: 'Bayar insentif dari kas usaha · +14 Moral · +4 Reputasi' },
      { id: 'strict', label: 'Tegas Tolak & Potong Tunjangan', hint: 'Hemat kas · −15 Moral · −6 Reputasi · Omzet turun' }
    ]
  },
  {
    id: 'audit_pajak',
    title: 'Pemeriksaan & Audit Pajak',
    desc: 'Tim pemeriksa pajak melakukan audit kepatuhan pembukuan usahamu tahun ini.',
    choices: [
      { id: 'comply', label: 'Kooperatif & Bayar Koreksi Resmi', hint: 'Bayar koreksi ringan · +5 Reputasi · Bebas masalah hukum' },
      { id: 'dodge', label: 'Pakai Celah Konsultan Nakal', hint: 'Risiko denda berat & −10 Integritas jika ketahuan' }
    ]
  },
  {
    id: 'mitra_curang',
    title: 'Mitra Pemasok Curang',
    desc: 'Tim operasional menemukan indikasi penggelapan stok bahan baku oleh pemasok lama.',
    choices: [
      { id: 'sue', label: 'Ganti Vendor & Proses Hukum', hint: 'Biaya hukum ringan · +5 Reputasi · Laba kembali sehat' },
      { id: 'quiet', label: 'Putus Kontrak Diam-Diam', hint: 'Rugi sebagian kas usaha · Cepat selesai tanpa ribut' }
    ]
  },
  {
    id: 'food_vlogger',
    title: 'Review Viral Food Vlogger',
    desc: 'Vlogger kuliner terkenal dengan jutaan pengikut tiba-tiba datang membawa kamera untuk mengulas produkmu tanpa jadwal sebelumnya.',
    choices: [
      { id: 'special', label: 'Layani Spesial & Beri Voucher Subscriber', hint: 'Biaya promo ringan · +10 Reputasi · Potensi lonjakan laba besar' },
      { id: 'normal', label: 'Layani Normal Apa Adanya', hint: 'Tanpa biaya tambahan · Ulasan jujur (+4 s.d. +6 Reputasi)' }
    ]
  },
  {
    id: 'supplier_naik',
    title: 'Supplier Naik Harga Mendadak',
    desc: 'Pemasok utama mengirim surat kenaikan harga bahan baku sebesar 20% akibat lonjakan ongkos distribusi bulan ini.',
    choices: [
      { id: 'negotiate', label: 'Negosiasi Kontrak & Cari Vendor Alternatif', hint: 'Stres ringan · Margin terjaga · +4 Reputasi' },
      { id: 'raise_price', label: 'Naikkan Harga Jual ke Pelanggan', hint: 'Kas aman · Risiko −4 Reputasi karena pelanggan kaget' }
    ]
  },
  {
    id: 'kompetitor_banting',
    title: 'Kompetitor Banting Harga',
    desc: 'Usaha pesaing baru membuka gerai tepat di seberang dan memasang diskon 50% selama sebulan penuh.',
    choices: [
      { id: 'quality', label: 'Fokus Kualitas & Program Loyalitas', hint: '+6 Reputasi · Omzet stabil jangka panjang' },
      { id: 'price_war', label: 'Ikut Perang Promo Sementara', hint: 'Pangkas kas usaha · Pertahankan pangsa pasar & +3 Omzet' }
    ]
  },
  {
    id: 'tawaran_franchise',
    title: 'Tawaran Franchise Luar Kota',
    desc: 'Pengusaha asal kota tetangga tertarik membuka cabang kemitraan memakai nama brand dan SOP usahamu.',
    choices: [
      { id: 'accept', label: 'Terima Kemitraan & Pungut Royalti', hint: 'Masuk biaya lisensi besar · +5 Reputasi · Omzet bulanan naik' },
      { id: 'decline', label: 'Tolak Dulu Demi Jaga Standar', hint: '+4 Moral · Fokus perkuat kualitas internal' }
    ]
  },
  {
    id: 'karyawan_dibajak',
    title: 'Karyawan Andalan Dibajak',
    desc: 'Kepala operasional terbaikmu menerima tawaran gaji lebih tinggi dari perusahaan pesaing dan berencana pindah bulan depan.',
    choices: [
      { id: 'counter', label: 'Counter-Offer Naik Gaji & Jenjang', hint: 'Keluar kas retensi · +10 Moral · Kinerja tetap ngebut' },
      { id: 'let_go', label: 'Lepas Baik-Baik & Rekrut Baru', hint: 'Hemat kas · −6 Moral sementara · +2 Reputasi' }
    ]
  },
  {
    id: 'audit_bpom',
    title: 'Audit Izin BPOM / Halal',
    desc: 'Petugas melakukan pemeriksaan kelengkapan izin edar, kebersihan, dan sertifikasi standar produk usahamu.',
    choices: [
      { id: 'certify', label: 'Urus Sertifikasi Penuh & Transparan', hint: 'Bayar biaya sertifikasi · +9 Reputasi · Buka akses pasar luas' },
      { id: 'delay', label: 'Tunda & Pangkas Sementara Varian Produk', hint: 'Hemat biaya awal · −5 Reputasi & omzet turun sedikit' }
    ]
  },
  {
    id: 'kolaborasi_brand',
    title: 'Tawaran Kolaborasi Brand Besar',
    desc: 'Perusahaan nasional menawarkan proyek edisi terbatas bersama brand usahamu untuk kampanye akhir tahun.',
    choices: [
      { id: 'collab', label: 'Ambil Kontrak Co-Branding', hint: 'Laba & valuasi melonjak · +8 Reputasi · −3 Moral (lembur)' },
      { id: 'indie', label: 'Tolak Demi Identitas Independen', hint: '+5 Moral · +3 Reputasi komunitas loyal' }
    ]
  }
];

export const PROMO_QUIZ_BANK = {
  korporat: [
    { q: 'Saat proyek tim mundur dari tenggat karena miskomunikasi antar divisi, langkah manajerial terbaik adalah...', opts: ['Menyalahkan divisi lain di grup', 'Menyusun ulang prioritas dan menyamakan jalur koordinasi', 'Menunda laporan sampai masalah hilang', 'Mengundurkan diri dari proyek'], a: 1 },
    { q: 'Indikator kinerja terukur yang digunakan untuk menilai pencapaian target kerja disebut...', opts: ['KPI (Key Performance Indicator)', 'NPWP', 'BPJS', 'KTP'], a: 0 },
    { q: 'Agar arus kas operasional tetap sehat, perusahaan harus memantau rasio...', opts: ['Jumlah meja kantor', 'Pemasukan kas dan biaya operasional', 'Warna seragam', 'Jumlah hari libur'], a: 1 },
    { q: 'Saat rekan kerja menyampaikan masukan kritis dalam rapat evaluasi, respons profesional terbaik adalah...', opts: ['Memotong pembicaraan', 'Mencatat poin objektif dan membahas solusinya', 'Keluar ruangan', 'Membalas sindiran pribadi'], a: 1 }
  ],
  bank: [
    { q: 'Prinsip mengenal nasabah untuk mencegah pencucian uang di perbankan dikenal dengan istilah...', opts: ['KYC (Know Your Customer)', 'FIFO', 'COD', 'DIY'], a: 0 },
    { q: 'Lembaga di Indonesia yang menjamin simpanan nasabah perbankan hingga batas tertentu adalah...', opts: ['LPS (Lembaga Penjamin Simpanan)', 'KPU', 'PMI', 'BMKG'], a: 0 },
    { q: 'Kredit bermasalah atau kredit macet dalam rasio perbankan disebut...', opts: ['NPL (Non-Performing Loan)', 'IPO', 'PPh', 'UMK'], a: 0 },
    { q: 'Prinsip kehati-hatian 5C dalam analisis kredit mencakup Character, Capacity, Capital, Collateral, dan...', opts: ['Condition', 'Color', 'Comfort', 'Cinema'], a: 0 }
  ],
  medis: [
    { q: 'Dalam sistem triase IGD, pasien yang ditangani paling pertama adalah pasien berkode warna...', opts: ['Hijau', 'Merah (gawat darurat mengancam nyawa)', 'Kuning', 'Putih'], a: 1 },
    { q: 'Persetujuan medis tertulis dari pasien/keluarga setelah mendapat penjelasan dokter disebut...', opts: ['Informed Consent', 'Surat Tilang', 'Akta Notaris', 'Resep Bebas'], a: 0 },
    { q: 'Penggunaan antibiotik yang tidak tuntas sesuai resep berisiko memicu...', opts: ['Resistensi bakteri', 'Penurunan berat badan instan', 'Penglihatan makin tajam', 'Tekanan darah nol'], a: 0 },
    { q: 'Langkah paling mendasar mencegah infeksi silang antar pasien di rumah sakit adalah...', opts: ['Cuci tangan sesuai standar 6 langkah', 'Mematikan lampu ruangan', 'Mengurangi jam istirahat', 'Menutup jendela'], a: 0 }
  ],
  pendidikan: [
    { q: 'Pendekatan pembelajaran yang menyesuaikan metode mengajar dengan kebutuhan tiap siswa disebut...', opts: ['Pembelajaran berdiferensiasi', 'Hafalan tunggal', 'Hukuman kolektif', 'Ujian dadakan'], a: 0 },
    { q: 'Evaluasi yang dilakukan selama proses belajar untuk memperbaiki cara mengajar disebut asesmen...', opts: ['Formatif', 'Permanen', 'Administratif', 'Finansial'], a: 0 },
    { q: 'Ketika seorang siswa tiba-tiba pasif dan nilainya merosot drastis, langkah pertama pendidik adalah...', opts: ['Langsung memarahi di depan kelas', 'Mengajak bicara empat mata dan menggali kendalanya', 'Mengabaikan saja', 'Mengeluarkan dari kelas'], a: 1 },
    { q: 'Integritas akademik dalam riset mengharuskan setiap kutipan sumber dicantumkan melalui...', opts: ['Sitasi dan daftar pustaka', 'Komentar lisan saja', 'Tanda tangan teman', 'Stempel warung'], a: 0 }
  ],
  hukum: [
    { q: 'Dalam litigasi perdata, tahap upaya damai wajib sebelum pokok perkara diperiksa disebut...', opts: ['Mediasi', 'Eksekusi', 'Kasasi', 'Grasi'], a: 0 },
    { q: 'Upaya hukum terhadap putusan Pengadilan Negeri ke Pengadilan Tinggi disebut...', opts: ['Banding', 'Somasi', 'Subpoena', 'Amnesti'], a: 0 },
    { q: 'Kewajiban advokat menjaga rahasia informasi yang dipercayakan klien merupakan bagian dari...', opts: ['Kode Etik Profesi', 'Peraturan lalu lintas', 'Hukum dagang pasar', 'Tata tertib kantin'], a: 0 },
    { q: 'Surat teguran resmi kepada pihak yang wanprestasi sebelum menggugat disebut...', opts: ['Somasi', 'Wasiat', 'Ijazah', 'Kuitansi'], a: 0 }
  ],
  asn: [
    { q: 'Penilaian kinerja tahunan pegawai ASN di Indonesia dituangkan dalam dokumen...', opts: ['SKP (Sasaran Kinerja Pegawai)', 'SIM C', 'BPKB', 'STNK'], a: 0 },
    { q: 'Core Values ASN "BerAKHLAK" dimulai dari nilai pelayanan utama yaitu...', opts: ['Berorientasi Pelayanan', 'Berorientasi Liburan', 'Berorientasi Pribadi', 'Berorientasi Keuntungan'], a: 0 },
    { q: 'Saat menerima pemberian barang/uang yang berhubungan dengan jabatan, sikap ASN berintegritas adalah...', opts: ['Menolak atau melaporkan gratifikasi', 'Menyimpan diam-diam', 'Membagi ke ruang sebelah', 'Meminta tambahan'], a: 0 },
    { q: 'Prinsip utama ASN dalam menghadapi tahun politik dan pemilu adalah...', opts: ['Netralitas ASN', 'Kampanye terbuka di kantor', 'Memihak salah satu calon', 'Menutup layanan publik'], a: 0 }
  ],
  tni_polri: [
    { q: 'Dalam prosedur operasi lapangan, perintah komando yang sah harus dilaksanakan dengan prinsip...', opts: ['Disiplin, terukur, dan patuh hukum', 'Tergesa-gesa tanpa koordinasi', 'Mengabaikan keselamatan warga', 'Bekerja sendiri-sendiri'], a: 0 },
    { q: 'Saat menghadapi kerumunan warga yang tegang di lapangan, pendekatan pertama yang diutamakan adalah...', opts: ['Dialog persuasif dan pengamanan humanis', 'Langsung bertindak keras', 'Meninggalkan lokasi tugas', 'Memancing emosi'], a: 0 },
    { q: 'Kesiapan fisik dan kesehatan berkala bagi aparat negara sangat penting untuk...', opts: ['Menjaga kesiapsiagaan tugas di segala medan', 'Syarat liburan saja', 'Menghindari piket', 'Sekadar formalitas'], a: 0 },
    { q: 'Penanganan barang bukti di tempat kejadian perkara wajib menjaga...', opts: ['Keutuhan rantai bukti (chain of custody)', 'Foto untuk media sosial pribadi', 'Penjualan cepat', 'Penghapusan catatan'], a: 0 }
  ],
  media: [
    { q: 'Kaidah dasar penulisan berita faktual selalu memuat unsur...', opts: ['5W + 1H', '3M + 2K', 'A + B', 'P + L'], a: 0 },
    { q: 'Sebelum menayangkan informasi sensitif dari satu narasumber, jurnalis wajib melakukan...', opts: ['Verifikasi dan keberimbangan (cover both sides)', 'Langsung unggah demi viral', 'Mengubah fakta', 'Menghapus sumber'], a: 0 },
    { q: 'Hak kekayaan intelektual atas karya desain, tulisan, atau musik dilindungi oleh...', opts: ['Hak Cipta', 'SIM A', 'Surat Jalan', 'Faktur Pajak'], a: 0 },
    { q: 'Untuk menjaga kualitas proyek kreatif bersama klien, dokumen panduan awal yang disepakati disebut...', opts: ['Creative Brief', 'Surat Tilang', 'Slip Gaji', 'Akta Lahir'], a: 0 }
  ],
  kuliner: [
    { q: 'Prinsip penyimpanan bahan makanan di dapur restoran "FIFO" berarti...', opts: ['First In, First Out (masuk duluan dipakai duluan)', 'Fast In, Fast Out', 'Food Is For One', 'Fry In Fresh Oil'], a: 0 },
    { q: 'Untuk mencegah kontaminasi silang di dapur, talenan daging mentah dan sayur segar harus...', opts: ['Dipisahkan dengan jelas', 'Dipakai bersamaan tanpa dicuci', 'Disimpan di lantai', 'Direndam minyak'], a: 0 },
    { q: 'Saat pelanggan mengeluhkan pesanan keliru dengan nada tinggi, sikap layanan terbaik adalah...', opts: ['Minta maaf tenang dan segera perbaiki pesanan', 'Membalas membentak', 'Menyalahkan dapur di depan tamu', 'Pergi ke belakang'], a: 0 },
    { q: 'Perhitungan biaya bahan baku dibanding harga jual menu dalam bisnis F&B disebut...', opts: ['Food Cost / HPP', 'Pajak Bumi', 'Bunga KPR', 'Ongkos Kirim'], a: 0 }
  ],
  teknik: [
    { q: 'Prinsip K3 (Keselamatan dan Kesehatan Kerja) di lapangan mewajibkan pekerja memakai...', opts: ['APD (Alat Pelindung Diri) sesuai standar', 'Sandal jepit agar santai', 'Tanpa helm', 'Pakaian longgar dekat mesin'], a: 0 },
    { q: 'Sebelum mengoperasikan kendaraan niaga, kapal, atau pesawat, langkah wajib pertama adalah...', opts: ['Pemeriksaan keselamatan pra-operasi (pre-check)', 'Langsung tancap gas', 'Mematikan indikator', 'Mengabaikan cuaca'], a: 0 },
    { q: 'Perawatan mesin secara berkala sebelum rusak total disebut...', opts: ['Preventive Maintenance', 'Total Breakdown', 'Random Repair', 'Late Fixing'], a: 0 },
    { q: 'Saat menemukan potensi bahaya teknis di area kerja, tindakan benar adalah...', opts: ['Hentikan proses berbahaya dan laporkan segera', 'Diamkan sampai shift selesai', 'Biarkan rekan lain terkena', 'Tutup dengan kardus'], a: 0 }
  ]
};

export const INTERVIEW_QUESTIONS = [
  // Korporat & Perbankan
  { sector: 'korporat', q: 'Direktur bertanya: "Target kuartal ini sudah mepet, tapi satu divisi lambat kirim data. Apa langkahmu?"', opts: ['Ambil inisiatif koordinasi dan sepakati deadline parsial', 'Tunggu saja sampai mereka ingat sendiri', 'Lapor ke semua orang di grup agar mereka malu'], good: 0 },
  { sector: 'korporat', q: 'HRD bertanya: "Bagaimana cara kamu meyakinkan klien yang ragu dengan proposal harga kita?"', opts: ['Tunjukkan nilai tambah dan rincian ROI yang realistis', 'Langsung banting harga tanpa izin manajer', 'Bilang kalau tidak mau ya cari vendor lain'], good: 0 },
  // Teknik, IT, Aviasi & Maritim
  { sector: 'teknik', q: 'Lead Engineer bertanya: "Sistem produksi tiba-tiba error di jam sibuk. Apa tindakan pertamamu?"', opts: ['Isolasi gangguan, rollback versi stabil, lalu cari akar masalah', 'Hapus log error supaya tidak terlihat di dashboard', 'Restart server terus-menerus sambil berdoa'], good: 0 },
  { sector: 'teknik', q: 'Penguji teknis bertanya: "Demi mengejar jadwal rilis, apakah kamu akan melewatkan pengecekan keselamatan/QA?"', opts: ['Tidak, utamakan mitigasi risiko dan rilis fitur inti secara aman', 'Tentu saja, urusan bug nanti dikerjakan tahun depan', 'Lempar tanggung jawab QA ke tim pemasaran'], good: 0 },
  // Medis & Kesehatan
  { sector: 'medis', q: 'Kepala instalasi bertanya: "Tiga pasien datang bersamaan dengan tingkat keparahan berbeda. Bagaimana kamu menentukan urutan?"', opts: ['Gunakan prinsip triase berdasarkan kegawatdaruratan klinis', 'Layani yang paling ramai bersuara lebih dulu', 'Layani berdasarkan urutan kedatangan tanpa cek vital sign'], good: 0 },
  { sector: 'medis', q: 'Pewawancara medis bertanya: "Bagaimana sikapmu jika pasien datang membawa diagnosis mandiri dari internet yang keliru?"', opts: ['Dengarkan dengan empati lalu edukasi berbasis pemeriksaan medis', 'Tertawakan pasien di depan perawat', 'Langsung iyakan saja agar cepat pulang'], good: 0 },
  // Pendidikan & Akademik
  { sector: 'pendidikan', q: 'Kepala sekolah bertanya: "Ada siswa pintar yang mendadak mogok belajar dan sering mengantuk di kelas. Apa langkahmu?"', opts: ['Ajak bicara empat mata untuk memahami akar masalahnya', 'Langsung beri nilai nol dan umumkan di papan kelas', 'Biarin saja asal tidak berisik'], good: 0 },
  { sector: 'pendidikan', q: 'Penguji bertanya: "Bagaimana menghadapi wali murid yang melayangkan protes keras lewat grup WA?"', opts: ['Tanggapi sopan dan ajak berdiskusi privat dengan bukti objektif', 'Balas dengan sindiran tajam di grup agar kapok', 'Keluarkan wali murid dari grup tanpa penjelasan'], good: 0 },
  // Hukum & Legal
  { sector: 'hukum', q: 'Partner firma bertanya: "Klien meminta kamu menyembunyikan bukti penting demi memenangkan perkara. Sikapmu?"', opts: ['Tolak tegas dan jelaskan batasan kode etik profesi', 'Setujui diam-diam asal bayarannya besar', 'Simpan bukti itu untuk mengancam klien nanti'], good: 0 },
  { sector: 'hukum', q: 'Pewawancara bertanya: "Kapan jalur mediasi lebih dianjurkan dibanding langsung menggugat ke pengadilan?"', opts: ['Saat sengketa masih bisa diselesaikan lebih cepat dan adil secara damai', 'Hanya jika kita pasti kalah di sidang', 'Tidak pernah, semua masalah harus ribut dulu'], good: 0 },
  // ASN & Birokrasi Publik
  { sector: 'asn', q: 'Panitia seleksi bertanya: "Kerabat pejabat meminta berkas izinnya dipercepat tanpa syarat lengkap. Apa keputusanmu?"', opts: ['Tolak dengan sopan dan tetap proses sesuai antrean resmi', 'Dahulukan saja biar cepat beres dan aman', 'Minta uang terima kasih di balik meja'], good: 0 },
  { sector: 'asn', q: 'Pewawancara instansi bertanya: "Bagaimana sikap ASN menghadapi tahun politik dan kampanye di lingkungan kantor?"', opts: ['Menjaga netralitas penuh dan fokus melayani seluruh warga', 'Ikut memasang spanduk salah satu calon di meja kerja', 'Berhenti melayani warga yang beda pilihan'], good: 0 },
  // TNI & Polri
  { sector: 'tni_polri', q: 'Komandan penguji bertanya: "Terjadi ketegangan massa di lapangan. Pendekatan awal mana yang kamu pilih?"', opts: ['Dialog persuasif dan pengamanan humanis sesuai SOP', 'Langsung bertindak keras tanpa peringatan', 'Menunggu sampai situasi kacau dulu baru bergerak'], good: 0 },
  { sector: 'tni_polri', q: 'Pewawancara bertanya: "Apa yang kamu lakukan jika melihat rekan satu regu melanggar aturan disiplin saat piket?"', opts: ['Tegur sesuai prosedur dan laporkan bila membahayakan tugas', 'Tutupi terus karena merasa tidak enak hati', 'Ikut-ikutan meninggalkan pos lebih awal'], good: 0 },
  // Media, Kreatif & Konten
  { sector: 'media', q: 'Pemimpin redaksi bertanya: "Isu panas beredar dari satu sumber anonim. Apa yang kamu lakukan sebelum tayang?"', opts: ['Lakukan verifikasi silang dan konfirmasi keberimbangan narasumber', 'Langsung unggah pakai judul sensasional biar viral', 'Tambahkan bumbu opini pribadi sebagai fakta'], good: 0 },
  { sector: 'media', q: 'Creative director bertanya: "Klien meminta revisi ke-8 yang bertentangan dengan brief awal. Bagaimana responsmu?"', opts: ['Rujuk kembali ke brief yang disepakati dan ajukan opsi solusi terukur', 'Mengeluh lewat utas media sosial tentang klien tersebut', 'Hapus seluruh proyek tanpa kabar'], good: 0 },
  // Kuliner & F&B
  { sector: 'kuliner', q: 'Chef bertanya: "Saat jam makan malam penuh, pesanan tamu salah antar dan tamu mulai marah. Apa aksimu?"', opts: ['Minta maaf dengan tenang dan prioritaskan penggantian hidangan', 'Debat dengan tamu bahwa itu salah pelayan lain', 'Suruh tamu pindah restoran saja'], good: 0 },
  { sector: 'kuliner', q: 'Manajer restoran bertanya: "Mengapa prinsip FIFO dan pemisahan talenan wajib diterapkan di dapur?"', opts: ['Menjaga kesegaran bahan dan mencegah kontaminasi silang', 'Biar dapur terlihat penuh peralatan saja', 'Supaya waktu masak jadi lebih lama'], good: 0 },
  // Umum (Tetap dipertahankan sebagai fallback lintas sektor)
  { sector: 'umum', q: 'Pewawancara bertanya: "Jika kamu diberi tenggat mendadak di akhir pekan, apa sikapmu?"', opts: ['Negosiasikan prioritas dan pastikan hasil tepat waktu', 'Langsung matikan ponsel tanpa kabar', 'Lempar seluruh tugas ke junior'], good: 0 },
  { sector: 'umum', q: 'HRD bertanya: "Apa kekuatan terbesar yang kamu bawa ke instansi/perusahaan ini?"', opts: ['Kedisiplinan, kemauan belajar cepat, dan kerja tim', 'Suka datang terlambat tapi santai', 'Hanya mencari gaji tanpa mau berkembang'], good: 0 },
  { sector: 'umum', q: 'User bertanya: "Bagaimana cara kamu menyikapi kritik tajam dari atasan?"', opts: ['Mendengarkan objektif dan menjadikannya bahan perbaikan', 'Membantah keras di depan semua orang', 'Langsung menulis keluhan di media sosial'], good: 0 }
];

export const VEHICLES = [
  { id: 'sepeda', name: 'Sepeda Kayuh', type: 'sepeda', reqSim: null, price: 1400000, upkeep: 60000, minAge: 6 },
  { id: 'motor_bebek', name: 'Motor Bebek / Matik (<=250cc)', type: 'motor', reqSim: 'C', price: 18500000, upkeep: 900000, minAge: 17 },
  { id: 'motor_sport', name: 'Motor Sport 300cc (250–500cc)', type: 'motor', reqSim: 'CI', price: 68000000, upkeep: 2400000, minAge: 17 },
  { id: 'motor_moge', name: 'Moge Touring (>500cc)', type: 'motor', reqSim: 'CII', price: 195000000, upkeep: 5200000, minAge: 18 },
  { id: 'mobil_keluarga', name: 'Mobil Keluarga MPV', type: 'mobil', reqSim: 'A', price: 245000000, upkeep: 9000000, minAge: 18 },
  { id: 'truk_pribadi', name: 'Truk Box / Bus Pribadi', type: 'truk', reqSim: 'BI', price: 420000000, upkeep: 14000000, minAge: 20 }
];

export const PROPERTIES = [
  // 1. Hunian
  { id: 'rumah_kpr', name: 'Rumah Subsidi / KPR', segment: 'hunian', location: 'Kota Domisili', country: 'Indonesia', price: 210000000, dp: 35000000, monthlyRent: 1100000, upkeep: 2400000 },
  { id: 'apartemen_studio', name: 'Apartemen Studio Kota', segment: 'hunian', location: 'Kota Domisili', country: 'Indonesia', price: 420000000, dp: 85000000, monthlyRent: 2800000, upkeep: 4800000 },
  { id: 'rumah_kota', name: 'Rumah Tapak Kota', segment: 'hunian', location: 'Kota Domisili', country: 'Indonesia', price: 650000000, dp: 130000000, monthlyRent: 3800000, upkeep: 6000000 },
  { id: 'vila_bali', name: 'Vila Pribadi Bali / Puncak', segment: 'hunian', location: 'Bali', country: 'Indonesia', price: 4800000000, dp: 1100000000, monthlyRent: 38000000, upkeep: 45000000 },
  { id: 'penthouse_jakarta', name: 'Penthouse Jakarta SCBD', segment: 'hunian', location: 'Jakarta', country: 'Indonesia', price: 9500000000, dp: 2200000000, monthlyRent: 72000000, upkeep: 85000000 },
  // 2. Komersial / Sewa
  { id: 'kos_4pintu', name: 'Kontrakan / Kos 4 Pintu', segment: 'komersial', location: 'Kota Domisili', country: 'Indonesia', price: 480000000, dp: 110000000, monthlyRent: 3600000, upkeep: 4200000 },
  { id: 'kos_eksklusif', name: 'Kos Eksklusif 12 Pintu', segment: 'komersial', location: 'Kota Domisili', country: 'Indonesia', price: 2200000000, dp: 480000000, monthlyRent: 19500000, upkeep: 22000000 },
  { id: 'ruko_strategis', name: 'Ruko 2 Lantai Pinggir Jalan', segment: 'komersial', location: 'Kota Domisili', country: 'Indonesia', price: 1350000000, dp: 300000000, monthlyRent: 9500000, upkeep: 11000000 },
  // 3. Lahan Produktif (Farm Market Lokal)
  { id: 'tanah_desa', name: 'Tanah Lahan Luas Desa', segment: 'lahan_produktif', location: 'Kota Domisili', country: 'Indonesia', price: 180000000, dp: 180000000, monthlyRent: 0, upkeep: 600000, isLand: true },
  { id: 'sawah_produktif', name: 'Sawah Irigasi Produktif (2 Ha)', segment: 'lahan_produktif', location: 'Jawa / Pedesaan', country: 'Indonesia', price: 240000000, dp: 240000000, monthlyRent: 3200000, upkeep: 1800000, isProductiveLand: true, harvestLabel: 'Panen Padi' },
  { id: 'kebun_sawit', name: 'Kebun Kelapa Sawit (5 Ha)', segment: 'lahan_produktif', location: 'Sumatera / Kalimantan', country: 'Indonesia', price: 680000000, dp: 220000000, monthlyRent: 9500000, upkeep: 5400000, isProductiveLand: true, harvestLabel: 'Panen Sawit' },
  { id: 'tambak_udang', name: 'Tambak Udang Vaname Modern', segment: 'lahan_produktif', location: 'Pesisir Nusantara', country: 'Indonesia', price: 520000000, dp: 180000000, monthlyRent: 8200000, upkeep: 6200000, isProductiveLand: true, harvestLabel: 'Panen Udang' },
  // 4. Properti Khusus Angker
  { id: 'rumah_tua_angker', name: 'Rumah Tua Harga Miring (Angker)', segment: 'angker', location: 'Kota Domisili', country: 'Indonesia', price: 160000000, dp: 160000000, monthlyRent: 2600000, upkeep: 2200000, haunted: true },
  // 5. Properti Investasi Lintas Kota Indonesia & Luar Negeri (Sprint 8)
  { id: 'homestay_jogja', name: 'Homestay Estetik Prawirotaman', segment: 'komersial', location: 'Yogyakarta', country: 'Indonesia', price: 1150000000, dp: 260000000, monthlyRent: 10500000, upkeep: 9500000 },
  { id: 'townhouse_bandung', name: 'Townhouse Sejuk Dago Utara', segment: 'hunian', location: 'Bandung', country: 'Indonesia', price: 1850000000, dp: 420000000, monthlyRent: 15500000, upkeep: 14000000 },
  { id: 'vila_canggu_bali', name: 'Vila Kolam Renang Canggu', segment: 'komersial', location: 'Bali', country: 'Indonesia', price: 3600000000, dp: 850000000, monthlyRent: 34000000, upkeep: 32000000 },
  { id: 'apartemen_scbd_jakarta', name: 'Apartemen Eksekutif Jakarta Selatan', segment: 'komersial', location: 'Jakarta', country: 'Indonesia', price: 4200000000, dp: 950000000, monthlyRent: 36000000, upkeep: 34000000 },
  { id: 'kondo_singapura', name: 'Kondominium Orchard Singapura', segment: 'internasional', location: 'Singapura', country: 'Singapura', isInternational: true, price: 14500000000, dp: 4200000000, monthlyRent: 98000000, upkeep: 92000000 },
  { id: 'apt_tokyo_shibuya', name: 'Apartemen Investasi Shibuya Tokyo', segment: 'internasional', location: 'Tokyo, Jepang', country: 'Jepang', isInternational: true, price: 11800000000, dp: 3500000000, monthlyRent: 84000000, upkeep: 78000000 },
  { id: 'flat_london_zone2', name: 'Flat Modern Zone 2 London', segment: 'internasional', location: 'London, Inggris', country: 'Inggris', isInternational: true, price: 16200000000, dp: 4800000000, monthlyRent: 112000000, upkeep: 105000000 }
];

