/**
 * Garis Hidup — Katalog Interaksi Pasangan, Mode LDR vs Sekota, Dependent Visa, & Selingkuh (18+)
 * Murni data (tanpa impor engine) agar bebas circular dependency.
 */

export const PARTNER_QUOTAS = {
  anniversary: 1,
  ldr_visit: 2,
  counseling: 2,
  deep_talk: 2,
  date_night: 3,
  apologize: 2,
  video_call: 3,
  watch_party: 2,
  care_package: 3,
  joint_save: 2,
  ldr_commitment: 1,
  baby_talk: 1,
  relocate_partner: 1,
  cheating: 2,
  teen_jealousy: 1
};

export const LDR_ACTIONS = [
  {
    id: 'video_call',
    label: 'Video Call / Telepon Malam',
    desc: 'Melepas rindu lewat panggilan jarak jauh.',
    ico: 'chat',
    quotaKey: 'video_call',
    baseCost: 0
  },
  {
    id: 'watch_party',
    label: 'Watch Party / Sleep Call Online',
    desc: 'Nonton bareng & ditemani sampai tidur via online.',
    ico: 'film',
    quotaKey: 'watch_party',
    baseCost: 0
  },
  {
    id: 'care_package',
    label: 'Kirim Care Package / Jajanin Online',
    desc: 'Kirim kejutan online lengkap dengan ongkos kirim.',
    ico: 'gift',
    quotaKey: 'care_package',
    picker: 'partner_care_picker',
    baseCost: 0
  },
  {
    id: 'reunion_visit',
    label: 'Kunjungi Pasangan (Tiket / Reunion)',
    desc: 'Beli tiket kunjungan agar bisa bertatap muka tahun ini.',
    ico: 'map',
    quotaKey: 'ldr_visit',
    picker: 'partner_reunion_modal',
    baseCost: 0
  },
  {
    id: 'ldr_commitment',
    label: 'Bahas Rencana Masa Depan / Komitmen LDR',
    desc: 'Menyatukan visi hubungan agar tak goyah oleh jarak.',
    ico: 'scroll',
    quotaKey: 'ldr_commitment',
    baseCost: 0
  },
  {
    id: 'relocate_partner',
    label: 'Boyong Pasangan ke Lokasimu',
    desc: 'Ajak pasangan pindah satu kota atau satu negara bersamamu.',
    ico: 'home',
    quotaKey: 'relocate_partner',
    picker: 'partner_relocate_modal',
    baseCost: 0
  }
];

export const LOCAL_PARTNER_ACTIONS = [
  {
    id: 'date_night',
    label: 'Kencan Spesial',
    desc: 'Pilih tempat & gaya kencan berdua.',
    ico: 'star',
    quotaKey: 'date_night',
    picker: 'partner_date_picker'
  },
  {
    id: 'deep_talk',
    label: 'Deep Talk / Pillow Talk',
    desc: 'Obrolan dari hati ke hati untuk memperkuat kepercayaan.',
    ico: 'chat',
    quotaKey: 'deep_talk'
  },
  {
    id: 'anniversary',
    label: 'Rayakan Anniversary / Ulang Tahun',
    desc: 'Momen tahunan spesial untuk mempererat cinta (1×/th).',
    ico: 'spark',
    quotaKey: 'anniversary'
  },
  {
    id: 'cook_together',
    label: 'Masak Bareng di Rumah',
    desc: 'Bikin masakan favorit berdua dengan hemat & hangat.',
    ico: 'home',
    quotaKey: 'date_night'
  },
  {
    id: 'joint_save',
    label: 'Nabung Target Bersama',
    desc: 'Sisihkan dana ke tabungan impian berdua.',
    ico: 'bank',
    quotaKey: 'joint_save',
    picker: 'partner_joint_save_modal'
  },
  {
    id: 'apologize',
    label: 'Minta Maaf / Perbaiki Hubungan',
    desc: 'Tulus memperbaiki luka saat kedekatan atau kepercayaan merosot.',
    ico: 'rel',
    quotaKey: 'apologize',
    showWhenLow: true
  },
  {
    id: 'counseling',
    label: 'Konseling Pasangan',
    desc: 'Sesi profesional berbayar untuk memulihkan kepercayaan & komunikasi.',
    ico: 'med',
    quotaKey: 'counseling',
    adultOnly: true
  },
  {
    id: 'baby_talk',
    label: 'Bahas Momongan / Rencana Anak',
    desc: 'Diskusi kesiapan membangun keluarga kecil (khusus menikah).',
    ico: 'baby',
    quotaKey: 'baby_talk',
    marriedOnly: true
  }
];

export const SPECIAL_DATE_OPTIONS = [
  {
    id: 'angkringan',
    label: 'Angkringan / Street Food',
    desc: 'Sederhana, akrab, dan murah meriah di tepi jalan.',
    cost: 85000,
    closeness: 8,
    trust: 3,
    happy: 7,
    stress: -6
  },
  {
    id: 'piknik',
    label: 'Piknik / Kopi Senja',
    desc: 'Sore santai ditemani kopi, camilan, dan obrolan ringan.',
    cost: 210000,
    closeness: 11,
    trust: 5,
    happy: 9,
    stress: -8
  },
  {
    id: 'romantic_dinner',
    label: 'Makan Malam Romantis',
    desc: 'Restoran temaram penuh lilin dan suasana intim.',
    cost: 750000,
    closeness: 15,
    trust: 6,
    happy: 13,
    stress: -9
  },
  {
    id: 'staycation',
    label: 'Staycation / Roadtrip',
    desc: 'Liburan singkat berdua lepas dari rutinitas kota.',
    cost: 2200000,
    closeness: 20,
    trust: 10,
    happy: 18,
    stress: -14
  }
];

export const CARE_PACKAGE_OPTIONS = [
  {
    id: 'jajan_online',
    label: 'Jajanin Makanan & Kopi Online',
    desc: 'Pesan cepat favorit pasangan biar merasa diperhatikan.',
    baseCost: 110000,
    shipDomestic: 20000,
    shipAbroad: 120000,
    closeness: 7,
    trust: 3,
    happy: 5
  },
  {
    id: 'snack_box',
    label: 'Care Package Snack & Surat Tangan',
    desc: 'Kotak cemilan rumah plus catatan rindu tulisan tangan.',
    baseCost: 260000,
    shipDomestic: 45000,
    shipAbroad: 420000,
    closeness: 11,
    trust: 5,
    happy: 7
  },
  {
    id: 'bouquet',
    label: 'Buket Bunga & Parfum Favorit',
    desc: 'Kejutan romantis yang bikin pasangan senyum sepanjang hari.',
    baseCost: 520000,
    shipDomestic: 65000,
    shipAbroad: 680000,
    closeness: 15,
    trust: 6,
    happy: 10
  },
  {
    id: 'premium_gift',
    label: 'Paket Kado Eksklusif',
    desc: 'Barang impian pasangan dikirim dengan kemasan khusus.',
    baseCost: 1350000,
    shipDomestic: 90000,
    shipAbroad: 950000,
    closeness: 20,
    trust: 8,
    happy: 13
  }
];

export const REUNION_ACTIVITY_OPTIONS = [
  {
    id: 'dinner',
    label: 'Makan Malam Reuni Hangat',
    desc: 'Melepas rindu sambil bercerita tentang hari-hari yang terlewat.',
    closeness: 16,
    happy: 12
  },
  {
    id: 'movie',
    label: 'Nonton Bioskop Berdua',
    desc: 'Duduk berdampingan di bioskop setelah sekian lama hanya lewat layar.',
    closeness: 15,
    happy: 13
  },
  {
    id: 'walk',
    label: 'Jalan Sore & Beli Oleh-oleh',
    desc: 'Menikmati kota pasangan dengan langkah santai tanpa terburu-buru.',
    closeness: 14,
    happy: 11
  },
  {
    id: 'intimate',
    label: 'Momen Intim Berdua (18+)',
    desc: 'Waktu privat penuh kehangatan untuk membayar rindu.',
    closeness: 19,
    happy: 15,
    adultOnly: true
  }
];

export const REUNION_TICKET_COST = {
  domestic: 1450000,
  international: 9800000
};

export const RELOCATION_MOVE_COST = {
  domestic: 3200000,
  international: 18500000
};

export const COUNSELING_BASE_COST = 950000;
export const ANNIVERSARY_BASE_COST = 850000;
export const JOINT_SAVE_PRESETS = [500000, 1500000, 3500000, 7500000];

export const DEPENDENT_VISA_BY_SPONSOR_CODE = {
  'F-1': { code: 'F-2', label: 'Dependent Visa F-2', canWork: false, note: 'Visa F-2 tidak mengizinkan bekerja di AS.' },
  'J-1': { code: 'J-2', label: 'Dependent Visa J-2', canWork: true, note: 'Visa J-2 memungkinkan mengajukan izin kerja (EAD).' },
  'H-1B': { code: 'H-4', label: 'Dependent Visa H-4', canWork: false, note: 'Visa H-4 umumnya belum boleh bekerja bebas.' },
  'OPT': { code: 'F-2', label: 'Dependent Visa F-2', canWork: false, note: 'Visa F-2 mengikuti status OPT dan melarang kerja.' },
  'Tier 4': { code: 'Dependant', label: 'Student Dependant Visa', canWork: false, note: 'Izin kerja terbatas untuk pasangan pelajar.' },
  'Student Visa': { code: 'Dependant', label: 'Dependant Visa', canWork: false, note: 'Visa tanggungan pasangan pelajar tidak memberi izin kerja penuh.' }
};

export const DEFAULT_DEPENDENT_VISA_BY_COUNTRY = {
  'Amerika Serikat': { code: 'F-2', label: 'Dependent Visa F-2', canWork: false, note: 'Pasangan tidak diizinkan bekerja dengan visa F-2.' },
  'Inggris': { code: 'Dependant', label: 'UK Dependant Visa', canWork: true, note: 'Pasangan pekerja berhak tinggal dan bekerja di Inggris.' },
  'Australia': { code: 'Dependent 500/482', label: 'Australian Partner Dependant Visa', canWork: true, note: 'Pasangan dapat bekerja paruh/penuh sesuai jenis visa sponsor.' },
  'Jepang': { code: 'Dependent', label: 'Dependent Visa (Kazoku Taizai)', canWork: false, note: 'Perlu izin khusus (Shikakugai Katsudo) dan terbatas jam kerja.' },
  'Korea Selatan': { code: 'F-3', label: 'Dependent Family Visa F-3', canWork: false, note: 'Visa F-3 tidak mengizinkan bekerja secara langsung.' },
  'Jerman': { code: 'Family Reunion', label: 'Ehegattennachzug (Family Reunion)', canWork: true, note: 'Pasangan mendapat izin tinggal & akses kerja terbatas/penuh.' },
  'Belanda': { code: 'Partner Visa', label: 'MVV Partner Residence Permit', canWork: true, note: 'Pasangan dapat menetap & bekerja mendampingi sponsor.' },
  'Kanada': { code: 'SOWP', label: 'Spousal Open Work Permit', canWork: true, note: 'Pasangan berhak bekerja penuh waktu di Kanada.' },
  'Singapura': { code: 'DP', label: 'Dependant\'s Pass (DP)', canWork: false, note: 'Perlu Letter of Consent/Work Pass terpisah untuk bekerja.' },
  'Malaysia': { code: 'DP', label: 'Dependant Pass Malaysia', canWork: false, note: 'Tidak otomatis boleh bekerja tanpa Employment Pass sendiri.' },
  'Arab Saudi': { code: 'Dependent Iqama', label: 'Dependent Iqama (Keluarga)', canWork: false, note: 'Terkena biaya tanggungan keluarga (dependent levy) tahunan.' },
  'Uni Emirat Arab': { code: 'Spouse Residence', label: 'UAE Spouse Residence Visa', canWork: true, note: 'Membutuhkan NOC/kontrak kerja bila ingin bekerja resmi.' }
};

export const REMOTE_INSULTS = [
  'Kamu cuma sibuk sama dunia kamu sendiri!',
  'Capek banget deh ngomong sama kamu lewat chat, nggak pernah nyambung.',
  'Kalo nggak ada niat serius mending bilang aja dari sekarang!',
  'Kamu tuh berubah banget semenjak jauh.',
  'Baca pesan aja lama, apalagi ngertiin perasaanku.'
];

export const CHEATING_SOURCES = [
  {
    id: 'coworker',
    label: 'Rekan Kerja (Cinlok Gelap)',
    desc: 'Sering lembur bareng hingga batas profesional kabur. Berisiko SP HRD!',
    ico: 'briefcase',
    hrdRisk: true,
    detectBonus: 0.12
  },
  {
    id: 'acquaintance',
    label: 'Kenalan / Teman Dekat',
    desc: 'Berawal dari curhat soal pasangan, berujung melewati batas.',
    ico: 'people',
    hrdRisk: false,
    detectBonus: 0.08
  },
  {
    id: 'ex',
    label: 'Mantan (CLBK Diam-Diam)',
    desc: 'Kenangan lama kembali menyala di belakang pasangan.',
    ico: 'rel',
    hrdRisk: false,
    detectBonus: 0.1
  },
  {
    id: 'dating_app',
    label: 'Dating App Gelap',
    desc: 'Mencari sensasi baru dengan orang asing lewat aplikasi kencan.',
    ico: 'chat',
    hrdRisk: false,
    detectBonus: 0.05
  }
];

export const PARTNER_AFFAIR_HINT_MESSAGES = [
  'Eh, aku lihat pasanganmu beberapa kali jalan berdua di kafe sama seseorang yang bukan teman biasanya. Coba kamu cek baik-baik deh.',
  'Maaf ikut campur, tapi kemarin akun sosmed pasanganmu kelihatan akrab banget komen-komenan mesra sama orang lain.',
  'Kayaknya kamu perlu ngobrol serius sama pasanganmu... beberapa hari ini dia kelihatan sering nutupin layar HP.'
];

export const TEEN_JEALOUSY_TEMPLATES = [
  'Kamu kedapatan asyik membalas chat dari gebetan lain di sekolah. Pasanganmu cemburu dan ngambek seharian!',
  'Pasanganmu melihatmu memuji teman sekelas terlalu berlebihan di depan umum. Suasana langsung canggung!',
  'Gara-gara saling follow dan saling menyapa manis dengan kakak/adik kelas lain, kalian sempat salah paham kecil.'
];

export const PHYSICAL_ACTIONS_BLOCKED_IN_LDR = new Set([
  'make_love',
  'movie',
  'assault',
  'spend_time',
  'date_night',
  'cook_together',
  'deep_talk',
  'anniversary',
  'counseling',
  'baby_talk'
]);
