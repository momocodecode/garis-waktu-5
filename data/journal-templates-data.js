// Bank Variasi Narasi Album Kenangan / Jurnal (Tahap 2)
// Aturan wajib:
// - Sudut pandang orang pertama ("Aku...") yang hangat, padat, dan natural.
// - Mode Modern Abadi: TIDAK BOLEH ada tahun kalender (gunakan Umur {age} th atau frasa alami).
// - Bebas emoji.
// - Tidak memakai kata kunci pemicu Polaroid/Stempel di narasi biasa agar classifyJournalMoment akurat.

export const JOURNAL_TEMPLATE_POOLS = {
  // ===== PEMBUKA TAHUN KONTEKSTUAL (PRIORITAS BERJENJANG) =====
  opener_lapas: [
    { id: 'op_lap_1', text: 'Umur {age} tahun kujalani di balik tembok lapas. Hari-hari terasa berjalan lambat, tapi aku berusaha menjaga pikiran tetap jernih.' },
    { id: 'op_lap_2', text: 'Di balik jeruji pada umur {age} tahun, aku belajar menghargai hal-hal kecil seperti udara pagi dan waktu tenang di sel.' },
    { id: 'op_lap_3', text: 'Memasuki umur {age} tahun di dalam tahanan membuatku banyak merenung tentang pilihan masa lalu dan rencana setelah bebas nanti.' },
    { id: 'op_lap_4', text: 'Sisa masa tahanan masih menunggu di umur {age} tahun ini. Aku mencoba menata disiplin diri agar kelak bisa memulai ulang dengan baik.' }
  ],
  opener_burnout: [
    { id: 'op_brn_1', text: 'Memasuki umur {age} tahun, pundakku terasa jauh lebih berat dari biasanya. Aku benar-benar perlu memperlambat langkah dan memberi tubuhku waktu istirahat.' },
    { id: 'op_brn_2', text: 'Di awal umur {age} tahun ini, rasa lelah rasanya belum juga hilang sejak beberapa waktu lalu. Kesehatan dan jam tidurku butuh perhatian segera.' },
    { id: 'op_brn_3', text: 'Aku mengawali umur {age} tahun dengan energi yang menipis. Mungkin sudah saatnya mengurangi beban dan lebih mendengarkan sinyal tubuh sendiri.' },
    { id: 'op_brn_4', text: 'Pikiranku terasa penuh saat memasuki umur {age} tahun. Tahun ini tidak harus serba cepat; yang penting aku bisa pulih perlahan.' }
  ],
  opener_abroad: [
    { id: 'op_abr_1', text: 'Umur {age} tahun kusapa di bawah langit {country}. Ada rasa bangga sekaligus rindu rumah yang kadang muncul diam-diam.' },
    { id: 'op_abr_2', text: 'Bangun di rantau negeri orang pada umur {age} tahun masih terasa unik. Setiap hari di {country} selalu memberi pengalaman baru untuk kupelajari.' },
    { id: 'op_abr_3', text: 'Memasuki umur {age} tahun jauh dari keluarga membuatku makin mandiri. Suasana {country} perlahan mulai terasa akrab di keseharianku.' },
    { id: 'op_abr_4', text: 'Di umur {age} tahun, perjalanan hidupku masih berlanjut di {country}. Sesekali aku merindukan aroma masakan rumah dan obrolan hangat keluarga.' },
    { id: 'op_abr_5', text: 'Menghirup udara {country} saat menginjak umur {age} tahun mengingatkanku betapa jauh langkah yang sudah kutempuh sejauh ini.' }
  ],
  opener_ldr: [
    { id: 'op_ldr_1', text: 'Umur {age} tahun kembali kumulai dengan jarak yang memisahkan aku dan {partnerName}. Pesan singkat dan panggilan malam jadi penghubung paling berarti.' },
    { id: 'op_ldr_2', text: 'Rindu terasa lebih akrab saat aku memasuki umur {age} tahun dalam hubungan jarak jauh. Semoga waktu segera mempertemukan kami kembali.' },
    { id: 'op_ldr_3', text: 'Di umur {age} tahun ini aku dan {partnerName} masih berjuang dari kota yang berbeda. Kepercayaan dan kabar rutin jadi pegangan utama kami.' },
    { id: 'op_ldr_4', text: 'Menapaki umur {age} tahun tanpa bertatap muka setiap hari dengan {partnerName} mengajarkanku banyak soal kesabaran.' }
  ],
  opener_college: [
    { id: 'op_col_1', text: 'Memasuki umur {age} tahun sebagai mahasiswa di {campusName}, jadwal kuliah dan tugas terasa makin padat sekaligus menantang.' },
    { id: 'op_col_2', text: 'Di umur {age} tahun, hari-hariku banyak berputar di sekitar ruang kuliah, catatan materi, dan diskusi panjang di {campusName}.' },
    { id: 'op_col_3', text: 'Aku membuka umur {age} tahun dengan semangat baru di bangku kuliah {campusName}. Banyak hal yang ingin kupahami lebih dalam.' },
    { id: 'op_col_4', text: 'Masa kuliah di umur {age} tahun terasa begitu dinamis. Kadang sibuk mengejar tenggat, kadang penuh tawa bersama teman satu jurusan.' },
    { id: 'op_col_5', text: 'Satu langkah lagi di {campusName} saat menginjak umur {age} tahun. Pelan-pelan aku mulai membayangkan arah hidup setelah masa studi ini.' }
  ],
  opener_school: [
    { id: 'op_sch_1', text: 'Umur {age} tahun dimulai dengan seragam rapi dan tas sekolah yang terasa sedikit lebih penuh di {schoolName}.' },
    { id: 'op_sch_2', text: 'Bel pagi di {schoolName} kembali menemani langkahku memasuki umur {age} tahun. Semoga pelajaran tahun ini terasa lebih menyenangkan.' },
    { id: 'op_sch_3', text: 'Di umur {age} tahun ini aku masih terus bertumbuh di bangku {schoolName}. Ada banyak cerita baru yang menunggu bersama teman-teman.' },
    { id: 'op_sch_4', text: 'Pagi di awal umur {age} tahun terasa ramai seperti biasa. Aku bersiap menjalani hari-hari sekolah dan mencari hal baru untuk dikuasai.' },
    { id: 'op_sch_5', text: 'Menginjak umur {age} tahun, rasanya waktu belajar di {schoolName} melaju cepat sekali. Aku ingin memanfaatkannya sebaik mungkin.' }
  ],
  opener_gap_year: [
    { id: 'op_gap_1', text: 'Di umur {age} tahun, masa jeda ini memberiku waktu untuk berpikir jernih sebelum menentukan langkah besar berikutnya.' },
    { id: 'op_gap_2', text: 'Meski belum kembali duduk di bangku studi, umur {age} tahun ini kupakai untuk menyiapkan diri lebih matang lagi.' },
    { id: 'op_gap_3', text: 'Menjalani masa jeda pada umur {age} tahun memang kadang bikin cemas, tapi aku berusaha tetap bergerak dengan ritme sendiri.' },
    { id: 'op_gap_4', text: 'Umur {age} tahun kujalani dengan jeda yang penuh persiapan. Setiap hari latihan dan evaluasi kecil semoga berbuah manis.' }
  ],
  opener_working: [
    { id: 'op_wrk_1', text: 'Di umur {age} tahun, ritme pagi sebagai {jobTitle} sudah terasa begitu akrab. Aku berharap tahun ini memberi ruang berkembang tanpa mengorbankan kesehatan.' },
    { id: 'op_wrk_2', text: 'Memasuki umur {age} tahun, agenda kerja sebagai {jobTitle} kembali menanti. Secangkir kopi pagi cukup untuk memulai langkah dengan tenang.' },
    { id: 'op_wrk_3', text: 'Aku menginjak umur {age} tahun dengan rutinitas yang makin mantap di dunia kerja. Menjaga keseimbangan antara target dan waktu istirahat jadi prioritasku.' },
    { id: 'op_wrk_4', text: 'Hari-hari sebagai {jobTitle} terasa cepat sekali sampai tahu-tahu aku sudah berumur {age} tahun. Semoga kerja kerasku membawa arah yang lebih baik.' },
    { id: 'op_wrk_5', text: 'Umur {age} tahun kusapa dengan daftar rencana kerja yang rapi. Tahun ini aku ingin bekerja lebih cerdas dan tetap hadir untuk orang-orang terdekat.' },
    { id: 'op_wrk_6', text: 'Pada umur {age} tahun ini, aku belajar bahwa perjalanan karier bukan cuma soal berlari kencang, tetapi juga menjaga stamina di sepanjang jalan.' }
  ],
  opener_retired: [
    { id: 'op_ret_1', text: 'Tidak ada lagi kejaran tenggat waktu saat aku menginjak umur {age} tahun. Pagi-pagi terasa lebih lapang untuk menikmati udara segar.' },
    { id: 'op_ret_2', text: 'Masa pensiun di umur {age} tahun menghadirkan ketenangan yang dulu sering kuimpikan. Kini hariku berjalan dengan ritme yang jauh lebih santai.' },
    { id: 'op_ret_3', text: 'Di umur {age} tahun, aku punya lebih banyak waktu untuk merawat kesehatan, menengok kenangan lama, dan berbincang hangat dengan keluarga.' },
    { id: 'op_ret_4', text: 'Menikmati umur {age} tahun tanpa kesibukan kantor terasa begitu damai. Setiap cangkir teh pagi kini terasa lebih nikmat.' }
  ],
  opener_fit_prime: [
    { id: 'op_fit_1', text: 'Tubuhku terasa enteng dan bugar saat menyambut umur {age} tahun. Kebiasaan bergerak rutin benar-benar terasa manfaatnya.' },
    { id: 'op_fit_2', text: 'Di umur {age} tahun ini staminaku sedang berada di kondisi yang menyenangkan. Langkah kaki terasa lebih ringan menjalani hari.' },
    { id: 'op_fit_3', text: 'Aku membuka umur {age} tahun dengan badan yang fit dan pikiran yang segar. Rasanya semua usaha menjaga olahraga terbayar nyata.' },
    { id: 'op_fit_4', text: 'Memasuki umur {age} tahun, napasku panjang dan tubuhku siap menghadapi berbagai aktivitas tanpa mudah lelah.' }
  ],
  opener_tight_money: [
    { id: 'op_mon_1', text: 'Aku mengawali umur {age} tahun dengan hitungan keuangan yang lebih ketat. Setiap pengeluaran kecil perlu kupikirkan dua kali.' },
    { id: 'op_mon_2', text: 'Dompet yang sedang tipis saat memasuki umur {age} tahun mengingatkanku untuk hidup lebih hemat dan menahan keinginan sesaat.' },
    { id: 'op_mon_3', text: 'Umur {age} tahun ini kuawali sambil menata ulang prioritas keuangan. Pelan-pelan aku ingin keluar dari tekanan tagihan.' },
    { id: 'op_mon_4', text: 'Catatan keuangan terasa agak berat di umur {age} tahun ini, tapi aku tetap berusaha mencari celah untuk bangkit perlahan.' }
  ],
  opener_season_default: [
    { id: 'op_def_1', text: 'Umur {age} tahun kusapa di tengah suasana {season} di {cityName}. Rasanya ada banyak cerita kecil yang siap kutulis.' },
    { id: 'op_def_2', text: 'Memasuki umur {age} tahun, pagi di {cityName} terasa familiar namun tetap menyimpan kejutan baru.' },
    { id: 'op_def_3', text: 'Satu halaman baru terbuka di umur {age} tahun ini. Di tengah {season}, aku mencoba berjalan lebih sadar dan bersyukur.' },
    { id: 'op_def_4', text: 'Di umur {age} tahun, langit {cityName} tampak tenang menyambut langkahku. Aku siap melihat ke mana tahun ini akan membawaku.' },
    { id: 'op_def_5', text: 'Waktu terasa mengalir begitu lembut hingga aku sudah menginjak umur {age} tahun. Semoga hari-hariku dipenuhi kabar baik.' },
    { id: 'op_def_6', text: 'Aku membuka catatan umur {age} tahun dengan pikiran ringan di {cityName}. Setiap pilihan kecil hari ini akan membentuk ceritaku nanti.' }
  ],

  // ===== KEBUGARAN & OLAHRAGA =====
  fitness_session: [
    { id: 'fit_s1', text: 'Aku menuntaskan {exercise} di {location} {modeTxt} ({result}). Napasku sempat memburu di bagian akhir, tapi badan terasa jauh lebih segar.' },
    { id: 'fit_s2', text: 'Sesi {exercise} di {location} selesai {modeTxt} ({result}). Keringat yang mengucur membuat kepalaku terasa lebih ringan.' },
    { id: 'fit_s3', text: 'Hari ini aku meluangkan waktu untuk {exercise} di {location} {modeTxt} ({result}). Sedikit pegal, namun rasanya memuaskan.' },
    { id: 'fit_s4', text: 'Aku menyelesaikan {exercise} di {location} {modeTxt} dengan capaian {result}. Disiplin kecil seperti ini pelan-pelan membentuk tubuhku.' }
  ],
  fitness_auto: [
    { id: 'fit_a1', text: 'Latihan Rutin tetap berjalan teratur di {placeName} ({gainNote}).' },
    { id: 'fit_a2', text: 'Sepanjang tahun aku konsisten menjaga ritme Latihan Rutin di {placeName} ({gainNote}).' },
    { id: 'fit_a3', text: 'Tanpa banyak alasan, aku terus menyisihkan waktu untuk Latihan Rutin di {placeName} ({gainNote}).' },
    { id: 'fit_a4', text: 'Kebiasaan Latihan Rutin di {placeName} membantuku menjaga kebugaran ({gainNote}).' }
  ],
  fitness_club: [
    { id: 'fit_c1', text: 'Latihan bersama klub {clubName} berjalan seru dan menguras tenaga. Kemahiranku kini di {skill} ({rankName}).' },
    { id: 'fit_c2', text: 'Aku kembali mengasah teknik di sesi klub {clubName}. Progres kemahiranku mencapai {skill} ({rankName}).' },
    { id: 'fit_c3', text: 'Irama latihan di klub {clubName} terasa makin solid. Kemahiranku sekarang berada di {skill} ({rankName}).' },
    { id: 'fit_c4', text: 'Keringat bercucuran di lapangan saat aku menuntaskan latihan klub {clubName} (Kemahiran {skill}, {rankName}).' }
  ],
  fitness_outdoor: [
    { id: 'fit_o1', text: 'Aku menuntaskan {actName} sejauh {distance} meter ({modeTxt}). Udara luar membuat pikiranku terasa lebih lapang.' },
    { id: 'fit_o2', text: 'Langkahku menyusuri rute {actName} berakhir di {distance} meter ({modeTxt}). Rasanya menyenangkan bisa keluar sebentar dari rutinitas.' },
    { id: 'fit_o3', text: 'Sesi {actName} sejauh {distance} meter selesai ({modeTxt}). Tubuh terasa hangat dan suasana hati ikut membaik.' },
    { id: 'fit_o4', text: 'Aku berhasil menempuh {distance} meter saat {actName} ({modeTxt}). Langkah demi langkah terasa ringan.' }
  ],

  // ===== KEUANGAN & GAYA HIDUP =====
  finance_summary: [
    { id: 'fin_1', text: 'Menutup umur {closedAge} tahun, catatanku menunjukkan pemasukan {totalIn} dan pengeluaran {totalOut}{topNote}{debtNote}.' },
    { id: 'fin_2', text: 'Rekap keuangan umur {closedAge} tahun: uang masuk {totalIn} dan keluar {totalOut}{topNote}{debtNote}. Pelan-pelan aku makin paham arah pengeluaranku.' },
    { id: 'fin_3', text: 'Di akhir umur {closedAge} tahun, dompetku mencatat masuk {totalIn} serta keluar {totalOut}{topNote}{debtNote}.' },
    { id: 'fin_4', text: 'Evaluasi keuangan umur {closedAge} tahun selesai: pemasukan {totalIn}, pengeluaran {totalOut}{topNote}{debtNote}.' }
  ],
  lifestyle_decay_ex: [
    { id: 'ld_ex1', text: 'Tubuhku terasa kaku dan mudah lelah karena sudah {years} tahun tidak pernah berolahraga.' },
    { id: 'ld_ex2', text: 'Staminaku merosot tajam; naik tangga saja sudah bikin ngos-ngosan setelah {years} tahun absen berolahraga.' },
    { id: 'ld_ex3', text: 'Punggung dan kakiku mulai sering pegal karena sudah {years} tahun aku membiarkan diri jarang bergerak.' },
    { id: 'ld_ex4', text: 'Badanku terasa kurang bugar. Sudah {years} tahun berlalu tanpa satu pun sesi olahraga yang serius.' }
  ],
  lifestyle_decay_read: [
    { id: 'ld_rd1', text: 'Pikiranku terasa agak tumpul karena sudah {years} tahun tidak membaca buku atau mempelajari hal baru.' },
    { id: 'ld_rd2', text: 'Fokusku mudah buyar belakangan ini; sudah {years} tahun aku jarang mengasah otak lewat bacaan.' },
    { id: 'ld_rd3', text: 'Aku merasa kurang tajam saat berdiskusi karena sudah {years} tahun absen belajar hal baru.' },
    { id: 'ld_rd4', text: 'Sudah {years} tahun berlalu sejak terakhir kali aku benar-benar meluangkan waktu untuk membaca dengan tenang.' }
  ],
  lifestyle_decay_groom: [
    { id: 'ld_gr1', text: 'Penampilanku tampak kurang terawat karena sudah {years} tahun tidak potong rambut atau merawat diri.' },
    { id: 'ld_gr2', text: 'Saat bercermin, aku sadar wajah dan rambutku sudah terlalu lama dibiarkan tanpa perawatan ({years} tahun).' },
    { id: 'ld_gr3', text: 'Kesibukan membuatku lupa merapikan penampilan; sudah {years} tahun aku jarang mampir ke tempat perawatan.' },
    { id: 'ld_gr4', text: 'Tampilanku mulai terlihat kuyu setelah {years} tahun tidak sempat merawat diri dengan layak.' }
  ],
  lifestyle_decay_fun: [
    { id: 'ld_fn1', text: 'Hari-hariku terasa jenuh dan kering karena sudah {years} tahun tidak pernah rekreasi atau bersantai.' },
    { id: 'ld_fn2', text: 'Aku merasa hidupku terlalu monoton; sudah {years} tahun aku lupa bagaimana rasanya berlibur sejenak.' },
    { id: 'ld_fn3', text: 'Pikiran rasanya penuh sesak karena sudah {years} tahun tidak ada jeda hiburan yang benar-benar menyegarkan.' },
    { id: 'ld_fn4', text: 'Rutinitas yang terus berulang tanpa rekreasi selama {years} tahun membuat semangatku ikut memudar.' }
  ],

  // ===== KARIER & EVALUASI =====
  work_action: [
    { id: 'wrk_a1', text: 'Aku menjalankan inisiatif "{label}" di {company}. Rasanya melegakan bisa berkontribusi lebih nyata.' },
    { id: 'wrk_a2', text: 'Di {company}, aku mengambil langkah "{label}" untuk memperkuat posisiku dan mutu kerja.' },
    { id: 'wrk_a3', text: 'Hari ini aku menuntaskan "{label}" di {company} dengan fokus penuh.' },
    { id: 'wrk_a4', text: 'Aku memanfaatkan peluang tahun ini lewat "{label}" di {company}.' }
  ],
  work_intensity: [
    { id: 'wrk_i1', text: 'Aku menyesuaikan ritme kerjaku menjadi {label} agar lebih selaras dengan tenaga yang kupunya.' },
    { id: 'wrk_i2', text: 'Mulai sekarang aku mengatur tempo kerja ke mode {label}.' },
    { id: 'wrk_i3', text: 'Demi menjaga napas panjang di pekerjaan, aku mengubah ritme kerja ke {label}.' },
    { id: 'wrk_i4', text: 'Aku menata ulang jadwal energi harianku dengan memilih ritme kerja {label}.' }
  ],

  // ===== PENDIDIKAN & PERAWATAN DIRI =====
  self_care_mcu: [
    { id: 'sc_m1', text: 'Aku menjalani pemeriksaan kesehatan rutin ({payLabel}). {statusTxt}' },
    { id: 'sc_m2', text: 'Aku meluangkan waktu untuk cek kesehatan menyeluruh ({payLabel}). {statusTxt}' },
    { id: 'sc_m3', text: 'Hari ini aku memastikan kondisi tubuhku lewat cek rutin ({payLabel}). {statusTxt}' },
    { id: 'sc_m4', text: 'Hasil pemeriksaan kesehatan rutin sudah keluar ({payLabel}). {statusTxt}' }
  ],
  self_care_donor: [
    { id: 'sc_d1', text: 'Aku mendonorkan darah di kantor PMI setempat dan pulang membawa susu serta sepotong roti hangat.' },
    { id: 'sc_d2', text: 'Setetes kebaikan di PMI hari ini berjalan lancar. Setelahnya aku beristirahat sambil menikmati susu dan roti.' },
    { id: 'sc_d3', text: 'Aku kembali berbagi lewat donor darah di PMI. Rasanya ringan dan hangat mengetahui ini bisa membantu sesama.' },
    { id: 'sc_d4', text: 'Sesi donor darahku di PMI selesai tanpa kendala. Tubuhku sempat sedikit lemas, tapi hatiku terasa lega.' }
  ],
  self_care_salon: [
    { id: 'sc_s1', text: 'Aku meluangkan waktu untuk {label}. Setelah selesai, penampilanku terasa jauh lebih rapi dan segar.' },
    { id: 'sc_s2', text: 'Perawatan {label} hari ini benar-benar mengangkat suasana hatiku. Melihat cermin terasa lebih menyenangkan.' },
    { id: 'sc_s3', text: 'Aku merawat diri lewat {label}. Rasanya seperti memberi hadiah kecil untuk diriku sendiri.' },
    { id: 'sc_s4', text: 'Selesai menjalani {label}, tubuh dan pikiranku terasa lebih ringan serta percaya diri.' }
  ]
};
