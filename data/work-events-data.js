// =====================================================================
// KATALOG EVENT KERJA: SITUASI LAPANGAN (SEKTOR + 17 NEGARA LN),
// EFEK LINTAS TAHUN (delayedQueue + ChatAja) & TANTANGAN UTAMA 3 TAHAP
// Mode Modern Abadi · 100% Istilah Asli · Tanpa Tahun Kalender
// =====================================================================

// 8 Callback lintas tahun yang dipicu oleh pilihan kunci di Situasi Lapangan
export const WORK_DELAYED_CALLBACKS = {
  cb_work_audit_honest: {
    id: 'cb_work_audit_honest',
    title: 'Apresiasi Auditor Pusat',
    sender: 'Tim Audit Independen',
    chatText: 'Halo! Catatan laporan jujurmu beberapa waktu lalu baru saja dibahas di rapat pimpinan. Integritasmu direkomendasikan untuk jalur percepatan promosi.',
    story: 'Keberanianmu melaporkan selisih pembukuan dengan jujur berbuah manis. Auditor pusat mengirimkan surat apresiasi resmi yang mendongkrak reputasimu di industri.',
    effects: { integritas: 8, industryReputation: 7, pengaruh: 6, meritToken: true }
  },
  cb_work_vendor_kickback: {
    id: 'cb_work_vendor_kickback',
    title: 'Temuan Audit Mendadak',
    sender: 'Komite Etik Perusahaan',
    chatText: 'Mohon segera hadir ke ruang evaluasi. Audit lanjutan menemukan kejanggalan transaksi vendor yang pernah kamu setujui.',
    story: 'Komisi gelap dari vendor yang dulu kamu terima akhirnya terungkap dalam pemeriksaan mendadak. Reputasimu terpukul keras dan manajemen menjatuhkan sanksi berat.',
    effects: { integritas: -18, industryReputation: -12, capaian: -14, addSp: 2 }
  },
  cb_work_asn_reform: {
    id: 'cb_work_asn_reform',
    title: 'Undangan Tim Reformasi Birokrasi',
    sender: 'Pejabat Pembina Instansi',
    chatText: 'Sikap tegasmu menolak berkas titipan dulu meninggalkan kesan kuat. Kami mengundangmu bergabung di gugus tugas reformasi layanan.',
    story: 'Konsistensimu menjaga prosedur bersih membuat pejabat pembina menunjukmu masuk tim reformasi. Pengaruh dan peluang promosi meningkat drastis.',
    effects: { pengaruh: 10, integritas: 7, industryReputation: 5, meritToken: true }
  },
  cb_work_outage_poach: {
    id: 'cb_work_outage_poach',
    title: 'Rekomendasi Mantan Ketua Proyek',
    sender: 'Mantan Ketua Proyek',
    chatText: 'Aku masih ingat cara tenangmu memulihkan sistem saat lumpuh total dulu. Di perusahaan baruku ada posisi strategis yang cocok untukmu.',
    story: 'Tanggung jawab penuhmu saat krisis sistem dulu tidak dilupakan. Mantan rekan kerjamu merekomendasikanmu ke perekrut perusahaan besar.',
    effects: { industryReputation: 8, pengaruh: 5, triggerPoach: true }
  },
  cb_work_ally_promoted: {
    id: 'cb_work_ally_promoted',
    title: 'Balas Budi Rekan yang Naik Jabatan',
    sender: 'Rekan Sejawat',
    chatText: 'Terima kasih dulu sudah menolongku saat hampir kena teguran! Sekarang aku baru dilantik jadi kepala unit dan sudah mengusulkan namamu ke pimpinan.',
    story: 'Rekan yang pernah kamu bantu di masa sulit kini menempati posisi penting dan secara terbuka mendukung kenaikan jenjangmu.',
    effects: { pengaruh: 9, capaian: 6, kebahagiaan: 6, meritToken: true }
  },
  cb_work_safety_backfire: {
    id: 'cb_work_safety_backfire',
    title: 'Insiden Ulangan Akibat Celah Keselamatan',
    sender: 'Manajer Operasional',
    chatText: 'Laporan inspeksi terbaru menyorot kelonggaran prosedur keselamatan yang dulu kamu loloskan. Kamu diminta menandatangani surat peringatan.',
    story: 'Keputusan memotong prosedur demi mengejar target akhirnya berbalik menjadi insiden operasional. Pimpinan menjatuhkan teguran resmi.',
    effects: { capaian: -12, integritas: -10, industryReputation: -8, addSp: 1 }
  },
  cb_work_academic_reviewer: {
    id: 'cb_work_academic_reviewer',
    title: 'Undangan Penelaah Forum Nasional',
    sender: 'Dewan Redaksi Ilmiah',
    chatText: 'Kami mengikuti ketegasanmu menjaga etika riset dan publikasi. Apakah kamu bersedia menjadi penelaah kehormatan untuk edisi mendatang?',
    story: 'Keberanianmu membongkar plagiarisme dan membela kejujuran ilmiah membuat namamu disegani di lingkaran profesi.',
    effects: { industryReputation: 9, integritas: 6, pengaruh: 6, kebahagiaan: 5 }
  },
  cb_work_global_headhunter: {
    id: 'cb_work_global_headhunter',
    title: 'Sapaan Perekrut Regional',
    sender: 'Perekrut Talenta Global',
    chatText: 'Halo! Keberhasilanmu memimpin proyek lintas negara menarik perhatian jaringan mitra kami. Kami menyiapkan tawaran kompensasi menarik jika kamu terbuka.',
    story: 'Rekam jejakmu menangani koordinasi global membuka pintu tawaran baru dengan kompensasi dan posisi lebih tinggi.',
    effects: { industryReputation: 9, pengaruh: 6, triggerPoach: true }
  }
};

// =====================================================================
// SITUASI LAPANGAN PER SEKTOR (1 LANGKAH)
// =====================================================================
export const SECTOR_WORK_SITUATIONS = {
  korporat: [
    {
      id: 'sit_corp_selisih',
      title: 'Selisih Laporan Kuartalan',
      body: 'Saat memeriksa berkas akhir triwulan, kamu menemukan selisih pengeluaran besar yang disamarkan sebagai biaya promosi.',
      choices: [
        {
          label: 'Laporkan resmi ke auditor dengan data lengkap',
          story: 'Kamu menyerahkan temuan lengkap tanpa menutupi apa pun. Suasana kantor sempat tegang, tetapi catatan kerjamu bersih.',
          effects: { integritas: 9, capaian: 5, stres: 7 },
          delayed: { callbackId: 'cb_work_audit_honest', years: 1, summary: 'Melaporkan selisih laporan kuartalan secara jujur' }
        },
        {
          label: 'Bahas diam-diam dengan manajer dulu',
          story: 'Kamu memilih jalur internal agar tidak gaduh. Selisih diperbaiki pelan-pelan, meski hatimu sedikit mengganjal.',
          effects: { pengaruh: 4, capaian: 3, integritas: -2, stres: 3 }
        },
        {
          label: 'Tutup mata agar tidak mencari musuh',
          story: 'Kamu membiarkan laporan berjalan apa adanya demi aman. Tidak ada konflik hari ini, tetapi reputasi integritasmu menurun.',
          effects: { integritas: -8, stres: -2 }
        }
      ]
    },
    {
      id: 'sit_corp_klaim',
      title: 'Rekan Mengklaim Hasil Kerjamu',
      body: 'Dalam rapat besar, rekan satu divisi memaparkan analisis yang kamu kerjakan lembur tanpa menyebut kontribusimu.',
      choices: [
        {
          label: 'Tambahkan detail teknis di forum agar semua tahu',
          story: 'Dengan tenang kamu menjelaskan angka dan asumsi di balik slide tersebut. Pimpinan langsung menangkap siapa penyusun aslinya.',
          effects: { capaian: 7, pengaruh: 7, stres: 4 }
        },
        {
          label: 'Tegur langsung secara pribadi usai rapat',
          story: 'Kamu menemuinya empat mata dan menetapkan batas kerja yang tegas. Ia meminta maaf dan berjanji berbagi kredit.',
          effects: { integritas: 4, pengaruh: 4, kebahagiaan: 2 }
        },
        {
          label: 'Diam saja demi menjaga suasana tim',
          story: 'Kamu memilih mengalah. Pujian jatuh ke tangan orang lain dan semangat kerjamu ikut merosot.',
          effects: { pengaruh: -6, kebahagiaan: -5, stres: 4 }
        }
      ]
    },
    {
      id: 'sit_corp_vendor',
      title: 'Tawaran Komisi Vendor Gelap',
      body: 'Perwakilan pemasok menawari amplop uang terima kasih di luar kontrak jika kamu meloloskan proposal mereka tanpa lelang ulang.',
      choices: [
        {
          label: 'Tolak tegas dan catat di laporan pengadaan',
          story: 'Kamu menolak mentah-mentah tawaran tersebut dan mewajibkan evaluasi terbuka. Pimpinan menghargai ketegasanmu.',
          effects: { integritas: 10, industryReputation: 4, stres: 3 }
        },
        {
          label: 'Terima komisi secara diam-diam',
          story: 'Saldo tunaimu langsung bertambah cukup besar, tetapi jejak persetujuan vendor itu kini tersimpan di arsip perusahaan.',
          effects: { cash: 12000000, integritas: -14, kebahagiaan: 4 },
          delayed: { callbackId: 'cb_work_vendor_kickback', years: 2, summary: 'Menerima komisi vendor di luar prosedur resmi' }
        }
      ]
    },
    {
      id: 'sit_corp_rekan_sp',
      title: 'Rekan Hampir Terkena Teguran',
      body: 'Seorang rekan satu tim salah mengirim berkas klien penting karena kelelahan mengurus keluarganya yang sakit.',
      choices: [
        {
          label: 'Bantu perbaiki dokumen bersama sampai beres',
          story: 'Kamu menyisihkan waktu lembur untuk membereskan kiriman pengganti dan meredam keluhan klien. Rekanmu sangat berterima kasih.',
          effects: { pengaruh: 6, integritas: 5, stres: 7 },
          delayed: { callbackId: 'cb_work_ally_promoted', years: 2, summary: 'Membantu rekan kerja melewati krisis sebelum terkena SP' }
        },
        {
          label: 'Serahkan sepenuhnya ke prosedur atasan',
          story: 'Kamu menjaga jarak agar fokus pada target pribadi. Rekanmu mendapat teguran, sementara pekerjaanmu tetap tepat waktu.',
          effects: { capaian: 4, pengaruh: -3, stres: -1 }
        }
      ]
    },
    {
      id: 'sit_corp_revisi',
      title: 'Klien Utama Minta Revisi Semalam',
      body: 'Menjelang penutupan kantor, klien utama meminta perubahan besar pada proposal kerja sama untuk rapat besok pagi.',
      choices: [
        {
          label: 'Ambil alih dan tuntaskan semalaman',
          story: 'Proposal selesai sebelum fajar dan klien sangat puas dengan ketangkasanmu, meski matamu terasa berat.',
          effects: { capaian: 10, industryReputation: 3, stres: 10, kesehatan: -3 }
        },
        {
          label: 'Negosiasikan ruang lingkup prioritas yang realistis',
          story: 'Kamu menyepakati poin inti untuk besok pagi dan sisanya menyusul. Klien menghargai ketenangan dan kejelasanmu.',
          effects: { capaian: 6, pengaruh: 6, stres: 3 }
        }
      ]
    }
  ],

  teknologi_kreatif: [
    {
      id: 'sit_tech_lumpuh',
      title: 'Layanan Lumpuh pada Jam Sibuk',
      body: 'Pembaruan terbaru memicu gangguan besar di jam puncak pengguna. Semua mata tertuju pada timmu.',
      choices: [
        {
          label: 'Ambil komando pemulihan dan lapor transparan',
          story: 'Kamu memimpin pengembalian versi stabil dan menulis analisis akar masalah secara terbuka. Kepercayaan tim meningkat pesat.',
          effects: { capaian: 10, integritas: 6, stres: 9, industryReputation: 4 },
          delayed: { callbackId: 'cb_work_outage_poach', years: 1, summary: 'Memimpin pemulihan gangguan sistem secara bertanggung jawab' }
        },
        {
          label: 'Tambal cepat agar segera menyala meski rapuh',
          story: 'Layanan kembali pulih cepat, tetapi beberapa celah teknis masih tersisa untuk diselesaikan nanti.',
          effects: { capaian: 5, stres: 5, integritas: -2 }
        },
        {
          label: 'Lempar kesalahan ke tim lain di rapat',
          story: 'Kamu terhindar dari sorotan sesaat, namun relasi lintas tim menjadi dingin.',
          effects: { pengaruh: -8, integritas: -7, stres: 2 }
        }
      ]
    },
    {
      id: 'sit_tech_tenggat',
      title: 'Tenggat Rilis Terlalu Mepet',
      body: 'Manajemen meminta fitur besar diluncurkan pekan ini meski pengujian keamanan belum tuntas.',
      choices: [
        {
          label: 'Ajukan rilis bertahap demi keamanan pengguna',
          story: 'Kamu memaparkan risiko bug secara jelas. Manajemen setuju merilis bertahap untuk pengguna terbatas dulu.',
          effects: { integritas: 6, pengaruh: 6, capaian: 5, stres: 3 }
        },
        {
          label: 'Kebut penuh dan rilis sekaligus',
          story: 'Target tanggal tercapai, tetapi kamu kehabisan tenaga mengawal laporan gangguan minor.',
          effects: { capaian: 8, stres: 10, kesehatan: -3 }
        }
      ]
    },
    {
      id: 'sit_tech_konflik',
      title: 'Perbedaan Arah Desain dan Teknis',
      body: 'Tim kreatif menginginkan tampilan penuh animasi berat, sedangkan tim teknis khawatir aplikasi melambat di ponsel lama.',
      choices: [
        {
          label: 'Buat purwarupa ringan sebagai titik tengah',
          story: 'Purwarupamu membuktikan tampilan tetap menarik tanpa mengorbankan kecepatan. Kedua tim sepakat.',
          effects: { capaian: 8, pengaruh: 7, industryReputation: 3, stres: 4 }
        },
        {
          label: 'Pertahankan pendapat divisimu dengan keras',
          story: 'Keputusan akhirnya mengikuti arahmu, tetapi perdebatan menyisakan ketegangan.',
          effects: { capaian: 4, pengaruh: -4, stres: 5 }
        }
      ]
    },
    {
      id: 'sit_tech_sampingan',
      title: 'Tawaran Proyek Rahasia dari Pesaing',
      body: 'Kenalan industri menawarkan bayaran tinggi untuk membantu proyek singkat milik perusahaan kompetitor.',
      choices: [
        {
          label: 'Tolak demi menjaga etika dan kerahasiaan',
          story: 'Kamu menolak secara sopan. Kredibilitas profesionalmu tetap terjaga bersih.',
          effects: { integritas: 8, industryReputation: 3 }
        },
        {
          label: 'Kerjakan diam-diam di akhir pekan',
          story: 'Bayaran cepat masuk ke kantong, tetapi waktu istirahatmu habis dan ada risiko konflik kepentingan.',
          effects: { cash: 9500000, integritas: -11, stres: 8 },
          delayed: { callbackId: 'cb_work_vendor_kickback', years: 2, summary: 'Mengerjakan proyek pesaing tanpa izin kantor' }
        }
      ]
    }
  ],

  asn_publik: [
    {
      id: 'sit_asn_titipan',
      title: 'Titipan Berkas dari Kerabat Pejabat',
      body: 'Seseorang menyebut nama pejabat senior dan meminta izin usahanya didahulukan tanpa melengkapi syarat wajib.',
      choices: [
        {
          label: 'Tolak halus dan tetap ikuti antrean resmi',
          story: 'Kamu menjelaskan aturan secara sopan namun tegas. Berkas tetap diproses sesuai syarat yang berlaku.',
          effects: { integritas: 10, capaian: 5, stres: 5 },
          delayed: { callbackId: 'cb_work_asn_reform', years: 1, summary: 'Menolak berkas titipan demi menjaga layanan bersih' }
        },
        {
          label: 'Bantu percepat asalkan syarat menyusul',
          story: 'Urusan selesai cepat dan pihak tersebut senang, tetapi kamu memikul risiko jika ada pemeriksaan.',
          effects: { pengaruh: 5, integritas: -9, stres: 4 },
          delayed: { callbackId: 'cb_work_vendor_kickback', years: 2, summary: 'Meloloskan berkas titipan tanpa syarat lengkap' }
        }
      ]
    },
    {
      id: 'sit_asn_antrean',
      title: 'Antrean Layanan Membludak',
      body: 'Sistem antrean daring sempat melambat sehingga ruang tunggu penuh warga yang mulai gelisah.',
      choices: [
        {
          label: 'Buka loket tambahan dan beri informasi rutin',
          story: 'Kamu mengatur alur manual sementara dan menjelaskan estimasi waktu dengan ramah. Warga kembali tenang.',
          effects: { capaian: 9, pengaruh: 6, integritas: 4, stres: 6 }
        },
        {
          label: 'Tetap jalan sesuai jam biasa tanpa lembur',
          story: 'Sebagian warga diminta kembali esok hari. Keluhan sempat ramai di media lokal.',
          effects: { capaian: -5, stres: -2, pengaruh: -4 }
        }
      ]
    },
    {
      id: 'sit_asn_media',
      title: 'Sorotan Media atas Anggaran Program',
      body: 'Wartawan lokal mempertanyakan efisiensi serapan anggaran pada program yang ikut kamu tangani.',
      choices: [
        {
          label: 'Siapkan rincian data terbuka untuk pimpinan',
          story: 'Paparan data yang rapi menjawab semua pertanyaan publik dan memperkuat reputasi instansimu.',
          effects: { capaian: 7, integritas: 7, industryReputation: 4, stres: 5 }
        },
        {
          label: 'Hindari komentar dan tunggu arahan atasan',
          story: 'Isu mereda perlahan dalam beberapa pekan, tanpa dampak besar namun tanpa sorotan positif pula.',
          effects: { stres: 2, pengaruh: -2 }
        }
      ]
    },
    {
      id: 'sit_asn_mutasi',
      title: 'Penugasan Sementara ke Wilayah Pelosok',
      body: 'Instansi membutuhkan perwakilan berpengalaman untuk mendampingi layanan di kecamatan terpencil selama beberapa bulan.',
      choices: [
        {
          label: 'Terima tugas dengan penuh tanggung jawab',
          story: 'Pengalaman langsung di lapangan memperkaya wawasanmu dan dicatat sebagai pengabdian unggul.',
          effects: { capaian: 9, integritas: 6, pengaruh: 6, stres: 6, industryReputation: 4 }
        },
        {
          label: 'Ajukan keberatan dengan alasan keluarga',
          story: 'Permintaanmu dikabulkan, tetapi peluang masuk daftar promosi prioritas sedikit tertahan.',
          effects: { kebahagiaan: 3, pengaruh: -5 }
        }
      ]
    }
  ],

  militer: [
    {
      id: 'sit_mil_bencana',
      title: 'Panggilan Siaga Bencana Alam',
      body: 'Banjir bandang melanda wilayah tetangga pada malam hari dan satuanmu mendapat perintah siaga cepat.',
      choices: [
        {
          label: 'Pimpin regu evakuasi garis depan',
          story: 'Evakuasi warga berlangsung tertib dan cepat. Dedikasimu mendapat pujian langsung dari komandan.',
          effects: { capaian: 11, integritas: 7, pengaruh: 6, stres: 8, kesehatan: -2 }
        },
        {
          label: 'Kendalikan posko logistik dan komunikasi',
          story: 'Distribusi bantuan berjalan rapi tanpa tumpang tindih. Tim lapangan terbantu besar oleh koordinasimu.',
          effects: { capaian: 8, pengaruh: 6, stres: 4 }
        }
      ]
    },
    {
      id: 'sit_mil_disiplin',
      title: 'Pelanggaran Disiplin Anggota Regu',
      body: 'Seorang junior kedapatan meninggalkan pos jaga lebih awal karena masalah pribadi yang mendesak.',
      choices: [
        {
          label: 'Beri pembinaan tegas sesuai aturan satuan',
          story: 'Sanksi dan pembinaan diberikan secara adil. Regumu makin menghormati ketegasan dan konsistensimu.',
          effects: { integritas: 8, pengaruh: 5, capaian: 5 }
        },
        {
          label: 'Bantu tutupi sambil beri peringatan pribadi',
          story: 'Junior itu berterima kasih dan memperbaiki diri, meski kamu mengambil risiko tanggung jawab.',
          effects: { pengaruh: 4, integritas: -5 },
          delayed: { callbackId: 'cb_work_ally_promoted', years: 2, summary: 'Membina anggota junior secara kekeluargaan di saat kritis' }
        }
      ]
    },
    {
      id: 'sit_mil_tekanan',
      title: 'Tekanan Pihak Luar pada Pemeriksaan',
      body: 'Seorang tokoh berpengaruh menghubungi dan meminta proses pemeriksaan pelanggaran diringankan.',
      choices: [
        {
          label: 'Tegakkan aturan tanpa pandang bulu',
          story: 'Pemeriksaan berjalan objektif sesuai bukti. Reputasi integritasmu disegani atasan maupun rekan.',
          effects: { integritas: 10, industryReputation: 5, stres: 5 },
          delayed: { callbackId: 'cb_work_asn_reform', years: 1, summary: 'Menolak intervensi pihak luar dalam pemeriksaan' }
        },
        {
          label: 'Lunakkan laporan demi menghindari konflik',
          story: 'Tekanan berhenti, tetapi rasa bersalah dan celah audit menghantui catatan tugasmu.',
          effects: { integritas: -12, pengaruh: 3, stres: 4 },
          delayed: { callbackId: 'cb_work_safety_backfire', years: 2, summary: 'Melunakkan laporan pemeriksaan karena tekanan luar' }
        }
      ]
    },
    {
      id: 'sit_mil_pengamanan',
      title: 'Pengamanan Kunjungan Penting',
      body: 'Satuanmu ditunjuk mengawal agenda kenegaraan dengan jadwal ketat dan standar keamanan tinggi.',
      choices: [
        {
          label: 'Periksa ulang setiap titik rute sebelum hari pelaksanaan',
          story: 'Seluruh rangkaian acara berlangsung lancar tanpa satu pun gangguan. Pimpinan mencatat kinerjamu.',
          effects: { capaian: 9, pengaruh: 6, stres: 6, industryReputation: 3 }
        },
        {
          label: 'Ikuti rencana standar tanpa perubahan',
          story: 'Acara berjalan aman meski sempat terjadi kepadatan kecil di gerbang masuk.',
          effects: { capaian: 4, stres: 2 }
        }
      ]
    }
  ],

  medis: [
    {
      id: 'sit_med_igd',
      title: 'Ruang Gawat Darurat Penuh Sesak',
      body: 'Kecelakaan beruntun membuat ruang gawat darurat penuh dalam hitungan menit sementara tenaga jaga terbatas.',
      choices: [
        {
          label: 'Atur triase tegas dan perpanjang jam jaga',
          story: 'Seluruh pasien kritis tertangani tepat waktu. Tim medis memuji ketenanganmu di bawah tekanan.',
          effects: { capaian: 11, integritas: 6, industryReputation: 4, stres: 10, kesehatan: -3 }
        },
        {
          label: 'Fokus pada pasien paling berat dan panggil bantuan cadangan',
          story: 'Koordinasi cepat mendatangkan tim pendukung sehingga penanganan tetap terkendali.',
          effects: { capaian: 8, pengaruh: 6, stres: 5 }
        }
      ]
    },
    {
      id: 'sit_med_obat',
      title: 'Kekurangan Stok Obat Esensial',
      body: 'Pasokan obat penting terlambat datang, padahal beberapa pasien rawat inap membutuhkannya malam ini.',
      choices: [
        {
          label: 'Hubungi jaringan rumah sakit mitra untuk pinjam darurat',
          story: 'Upaya cepatmu mendatangkan stok cadangan tepat sebelum jadwal pemberian obat berikutnya.',
          effects: { capaian: 9, pengaruh: 7, integritas: 5, stres: 6 }
        },
        {
          label: 'Siapkan alternatif terapi sesuai pedoman klinis',
          story: 'Penyesuaian berjalan aman meski butuh pemantauan ekstra terhadap kondisi pasien.',
          effects: { capaian: 6, integritas: 5, stres: 4 }
        }
      ]
    },
    {
      id: 'sit_med_keluarga',
      title: 'Keluarga Pasien Emosi di Bangsal',
      body: 'Keluarga pasien menaikkan suara karena cemas menunggu hasil pemeriksaan lanjutan.',
      choices: [
        {
          label: 'Dengarkan dengan tenang dan jelaskan langkah medisnya',
          story: 'Sikap empatimu meredakan ketegangan. Keluarga pasien berterima kasih dan mempercayakan perawatan kepadamu.',
          effects: { integritas: 6, pengaruh: 6, kebahagiaan: 4, stres: 3 }
        },
        {
          label: 'Minta petugas keamanan menenangkan situasi',
          story: 'Suasana cepat tertib, tetapi hubungan komunikasi dengan keluarga pasien terasa kaku.',
          effects: { capaian: 3, pengaruh: -3, stres: 2 }
        }
      ]
    },
    {
      id: 'sit_med_rujukan',
      title: 'Kasus Langka Butuh Keputusan Cepat',
      body: 'Gejala pasien tidak biasa dan rekan sejawat ragu apakah harus segera dirujuk atau diobservasi dulu.',
      choices: [
        {
          label: 'Konsultasi cepat dengan senior dan siapkan rujukan',
          story: 'Keputusan cepatmu menyelamatkan waktu emas penanganan pasien dan dipuji saat konferensi kasus.',
          effects: { capaian: 9, industryReputation: 5, integritas: 5, stres: 5 }
        },
        {
          label: 'Observasi dulu dengan pemantauan ketat',
          story: 'Kondisi pasien stabil setelah pemeriksaan tambahan, memberi pelajaran klinis berharga.',
          effects: { capaian: 5, stres: 4 }
        }
      ]
    }
  ],

  hukum_akademik: [
    {
      id: 'sit_law_plagiat',
      title: 'Dugaan Plagiarisme di Tim Riset',
      body: 'Menjelang pengiriman naskah besar, kamu menemukan bagian penting karya rekan yang menyalin sumber tanpa kutipan.',
      choices: [
        {
          label: 'Minta revisi total dan laporkan sesuai kode etik',
          story: 'Pengiriman sempat mundur beberapa hari, tetapi integritas karya dan lembagamu terjaga sepenuhnya.',
          effects: { integritas: 10, industryReputation: 5, stres: 5 },
          delayed: { callbackId: 'cb_work_academic_reviewer', years: 2, summary: 'Menjaga etika ilmiah dan menolak plagiarisme' }
        },
        {
          label: 'Bantu perbaiki diam-diam tanpa melapor',
          story: 'Naskah terbit tepat waktu dan rekanmu lega, meski pelanggaran etika tidak tercatat resmi.',
          effects: { pengaruh: 5, capaian: 4, integritas: -3, stres: 4 }
        }
      ]
    },
    {
      id: 'sit_law_nilai',
      title: 'Tekanan Ubah Penilaian atau Rekomendasi',
      body: 'Pihak tertentu memintamu melonggarkan standar penilaian demi meluluskan kandidat yang belum memenuhi syarat.',
      choices: [
        {
          label: 'Pertahankan standar objektif dan tawarkan bimbingan ulang',
          story: 'Kamu memberi umpan balik jujur dan kesempatan perbaikan resmi. Keteguhanmu dihargai rekan senior.',
          effects: { integritas: 9, capaian: 5, pengaruh: 4, stres: 4 }
        },
        {
          label: 'Longgarkan nilai agar urusan cepat selesai',
          story: 'Tidak ada protes hari ini, tetapi reputasi ketegasanmu sedikit tercoreng.',
          effects: { integritas: -9, stres: -2 }
        }
      ]
    },
    {
      id: 'sit_law_saksi',
      title: 'Saksi atau Data Kunci Mendadak Ragu',
      body: 'Sehari sebelum paparan penting, narasumber utama ragu memberikan konfirmasi tertulis.',
      choices: [
        {
          label: 'Temui langsung dan yakinkan dengan jaminan perlindungan',
          story: 'Pendekatan profesionalmu memulihkan kepercayaan mereka. Berkas pembuktian menjadi jauh lebih kokoh.',
          effects: { capaian: 9, pengaruh: 7, industryReputation: 3, stres: 6 }
        },
        {
          label: 'Susun ulang argumen dengan bukti sekunder',
          story: 'Kerja lembur membuahkan argumen cadangan yang tetap cukup solid.',
          effects: { capaian: 6, stres: 7 }
        }
      ]
    },
    {
      id: 'sit_law_damai',
      title: 'Tawaran Penyelesaian Tidak Adil',
      body: 'Pihak lawan menawarkan kesepakatan cepat yang menguntungkan secara finansial namun merugikan pihak yang kamu bela.',
      choices: [
        {
          label: 'Tolak dan negosiasikan syarat yang adil',
          story: 'Perundingan berlangsung alot, tetapi hasil akhirnya jauh lebih bermartabat dan mengangkat namamu.',
          effects: { integritas: 8, capaian: 7, industryReputation: 4, stres: 5 }
        },
        {
          label: 'Sarankan terima agar perkara cepat tutup',
          story: 'Perkara selesai lebih singkat, namun kepuasan profesionalmu terasa hambar.',
          effects: { capaian: 2, integritas: -6, stres: -2 }
        }
      ]
    }
  ],

  operasional: [
    {
      id: 'sit_ops_keselamatan',
      title: 'Temuan Celah Keselamatan Kerja',
      body: 'Kamu melihat komponen peralatan utama mulai aus, sementara jadwal produksi atau perjalanan sedang padat.',
      choices: [
        {
          label: 'Hentikan sementara untuk perbaikan penuh',
          story: 'Target harian sempat melambat, tetapi potensi kecelakaan berhasil dicegah total. Pimpinan menghargai disiplinmu.',
          effects: { integritas: 9, capaian: 5, industryReputation: 4, stres: 4 }
        },
        {
          label: 'Paksa lanjut dulu demi mengejar target hari ini',
          story: 'Target hari ini tercapai, namun kondisi peralatan makin rawan memicu insiden di kemudian hari.',
          effects: { capaian: 7, integritas: -9, stres: 5 },
          delayed: { callbackId: 'cb_work_safety_backfire', years: 1, summary: 'Memaksakan operasi meski ada celah keselamatan' }
        }
      ]
    },
    {
      id: 'sit_ops_viral',
      title: 'Keluhan Pelanggan Ramai di Media Sosial',
      body: 'Sebuah kesalahan layanan kecil di shift kamu terekam dan mulai ramai dibicarakan warganet.',
      choices: [
        {
          label: 'Sampaikan permintaan maaf tulus dan solusi cepat',
          story: 'Pelanggan mengapresiasi respons cepatmu dan menghapus keluhan. Atasan memuji kedewasaanmu.',
          effects: { capaian: 8, pengaruh: 6, integritas: 5, stres: 5 }
        },
        {
          label: 'Debat balik untuk membela diri',
          story: 'Situasi makin panas sebelum akhirnya ditangani manajemen pusat.',
          effects: { capaian: -7, pengaruh: -6, stres: 8, addSp: 1 }
        }
      ]
    },
    {
      id: 'sit_ops_cuaca',
      title: 'Cuaca Buruk Mengancam Jadwal',
      body: 'Hujan badai membuat jalur distribusi dan jadwal operasional terancam tertunda berjam-jam.',
      choices: [
        {
          label: 'Susun rute dan jadwal cadangan bersama tim',
          story: 'Penyesuaian sigap menjaga pengiriman dan penumpang tetap aman meski agak mundur.',
          effects: { capaian: 9, pengaruh: 5, stres: 6, industryReputation: 2 }
        },
        {
          label: 'Tunggu kondisi reda sepenuhnya di pos',
          story: 'Keselamatan tetap terjaga, meski ada sedikit penumpukan pekerjaan setelahnya.',
          effects: { integritas: 4, capaian: 3, stres: 2 }
        }
      ]
    },
    {
      id: 'sit_ops_mesin',
      title: 'Mesin Utama Bermasalah Saat Target Tinggi',
      body: 'Peralatan inti tiba-tiba berhenti bekerja tepat ketika pesanan puncak sedang berlangsung.',
      choices: [
        {
          label: 'Koordinasikan perbaikan cepat dan bagi beban ke unit lain',
          story: 'Produksi tetap bergerak tanpa membuang banyak waktu. Penyelia mencatat inisiatifmu.',
          effects: { capaian: 9, pengaruh: 6, stres: 7 }
        },
        {
          label: 'Tunggu teknisi pusat tanpa mengubah alur',
          story: 'Masalah akhirnya beres, namun target harian tertinggal cukup jauh.',
          effects: { capaian: -4, stres: 1 }
        }
      ]
    },
    {
      id: 'sit_ops_lembur',
      title: 'Lembur Beruntun Menjelang Musim Ramai',
      body: 'Permintaan melonjak tajam dan perusahaan membuka shift tambahan dengan insentif lembur.',
      choices: [
        {
          label: 'Ambil shift lembur penuh demi tambahan penghasilan',
          story: 'Bonus lembur terasa nyata di kantong, meski tubuhmu perlu istirahat ekstra.',
          effects: { cash: 3200000, capaian: 8, stres: 9, kesehatan: -4 }
        },
        {
          label: 'Ambil sebagian saja agar stamina terjaga',
          story: 'Kamu tetap berkontribusi dan menerima bonus wajar tanpa kelelahan berlebihan.',
          effects: { cash: 1500000, capaian: 5, stres: 3 }
        }
      ]
    }
  ],

  luar_negeri: [
    {
      id: 'sit_ab_global_lead',
      title: 'Kepercayaan Memimpin Proyek Lintas Negara',
      body: 'Pimpinan menawarimu menjadi penghubung utama antara kantor pusat dan mitra regional di beberapa zona waktu.',
      choices: [
        {
          label: 'Terima tantangan dan rapikan sistem komunikasi tim',
          story: 'Koordinasi lintas negara berjalan mulus dan namamu mulai dikenal perekrut kawasan.',
          effects: { capaian: 10, pengaruh: 8, industryReputation: 5, stres: 8 },
          delayed: { callbackId: 'cb_work_global_headhunter', years: 1, summary: 'Berhasil memimpin proyek lintas negara' }
        },
        {
          label: 'Fokus tuntaskan peran saat ini terlebih dahulu',
          story: 'Kinerja harianmu tetap stabil dan terjaga tanpa beban lembur lintas waktu.',
          effects: { capaian: 5, stres: -1 }
        }
      ]
    }
  ]
};

// =====================================================================
// SKENARIO KHAS 17 NEGARA LUAR NEGERI
// =====================================================================
export const ABROAD_COUNTRY_SITUATIONS = {
  sg: {
    id: 'sit_ln_sg',
    countryId: 'sg',
    title: 'Target Kinerja Ketat dan Evaluasi Kuota Singapura',
    body: 'Kantor di Singapura meninjau ulang kontribusi tiap staf menjelang perpanjangan izin kerja. Persaingan antar profesional sangat cepat.',
    choices: [
      {
        label: 'Tampilkan metrik efisiensi terukur dalam tinjauan',
        story: 'Angka kinerjamu meyakinkan manajemen Singapura untuk mempertahankan posisimu.',
        effects: { capaian: 9, industryReputation: 5, stres: 7 },
        delayed: { callbackId: 'cb_work_global_headhunter', years: 2, summary: 'Mencetak metrik kinerja unggulan di Singapura' }
      },
      {
        label: 'Perkuat kolaborasi dengan tim lintas negara',
        story: 'Kemitraan hangat membuat posisimu dinilai penting bagi koordinasi regional.',
        effects: { pengaruh: 8, capaian: 5, stres: 3 }
      }
    ]
  },
  my: {
    id: 'sit_ln_my',
    countryId: 'my',
    title: 'Penyesuaian Tim Multibudaya di Malaysia',
    body: 'Proyek gabungan di Kuala Lumpur mempertemukan gaya kerja yang beragam dan sempat memicu salah paham jadwal.',
    choices: [
      {
        label: 'Jembatani komunikasi dengan panduan kerja jelas',
        story: 'Peran penengahmu melancarkan proyek dan membangun kepercayaan lintas budaya.',
        effects: { pengaruh: 8, capaian: 7, kebahagiaan: 3, stres: 3 }
      },
      {
        label: 'Fokus bereskan bagian kerjamu secepat mungkin',
        story: 'Tugasmu tuntas rapi meski koordinasi tim butuh waktu lebih lama.',
        effects: { capaian: 6, stres: 2 }
      }
    ]
  },
  jp: {
    id: 'sit_ln_jp',
    countryId: 'jp',
    title: 'Budaya Lembur dan Tata Krama Horenso di Jepang',
    body: 'Atasan di Jepang menghargai pelaporan bertahap yang sangat rinci sebelum keputusan kecil diambil, sementara jam kerja terasa panjang.',
    choices: [
      {
        label: 'Terapkan laporan rutin rapi dan jaga ketepatan waktu',
        story: 'Kedisiplinanmu membuat atasan Jepang makin percaya dan memberi tanggung jawab lebih besar.',
        effects: { capaian: 9, integritas: 6, industryReputation: 4, stres: 7 }
      },
      {
        label: 'Usulkan efisiensi rapat agar jam pulang lebih sehat',
        story: 'Setelah dijelaskan dengan sopan, sebagian alur kerja benar-benar menjadi lebih ringkas.',
        effects: { pengaruh: 6, kesehatan: 3, stres: -3 }
      }
    ]
  },
  kr: {
    id: 'sit_ln_kr',
    countryId: 'kr',
    title: 'Tekanan Senioritas dan Jamuan Tim di Korea Selatan',
    body: 'Ritme kerja serba cepat di Seoul disertai ekspektasi hadir di jamuan malam tim seusai kantor.',
    choices: [
      {
        label: 'Hadiri seperlunya sambil tunjukkan hasil kerja cepat',
        story: 'Kamu menjaga etika tim tanpa mengorbankan kesehatan. Hubungan dengan senior membaik.',
        effects: { pengaruh: 8, capaian: 6, stres: 5 }
      },
      {
        label: 'Minta izin pulang tepat waktu demi kebugaran',
        story: 'Tenagamu terjaga baik, meski butuh usaha ekstra membuktikan dedikasi di jam kerja.',
        effects: { kesehatan: 4, capaian: 4, pengaruh: -2 }
      }
    ]
  },
  tw: {
    id: 'sit_ln_tw',
    countryId: 'tw',
    title: 'Audit Jam Kerja dan Hak Pekerja di Taiwan',
    body: 'Pengawas lokal menanyakan kesesuaian jam lembur dan keselamatan kerja di tempatmu bertugas di Taiwan.',
    choices: [
      {
        label: 'Sampaikan catatan jam kerja secara jujur dan tertib',
        story: 'Transparansimu mendorong perbaikan jadwal istirahat dan pembayaran lembur yang lebih adil.',
        effects: { integritas: 8, kebahagiaan: 4, capaian: 5 }
      },
      {
        label: 'Ikuti arahan mandor demi menjaga kelancaran kontrak',
        story: 'Kontrak tetap tenang, namun kelelahan kerja belum sepenuhnya berkurang.',
        effects: { capaian: 4, stres: 5, integritas: -4 }
      }
    ]
  },
  cn: {
    id: 'sit_ln_cn',
    countryId: 'cn',
    title: 'Ritme Kerja Cepat di Proyek Besar Tiongkok',
    body: 'Target pengembangan di kota besar Tiongkok menuntut eksekusi kilat dan pembaruan progres hampir setiap hari.',
    choices: [
      {
        label: 'Kejar target agresif dengan otomatisasi alur kerja',
        story: 'Kecepatan eksekusimu mencuri perhatian pimpinan dan mengangkat reputasi globalmu.',
        effects: { capaian: 10, industryReputation: 5, stres: 8 },
        delayed: { callbackId: 'cb_work_global_headhunter', years: 2, summary: 'Menuntaskan proyek berkecepatan tinggi di Tiongkok' }
      },
      {
        label: 'Jaga kualitas inti meski kecepatan moderat',
        story: 'Hasil kerjamu minim kesalahan dan menjadi rujukan saat audit mutu.',
        effects: { capaian: 6, integritas: 5, stres: 3 }
      }
    ]
  },
  eg: {
    id: 'sit_ln_eg',
    countryId: 'eg',
    title: 'Adaptasi Birokrasi dan Jadwal Kerja di Mesir',
    body: 'Urusan dokumen mitra di Kairo berjalan lebih lambat dari rencana dan menguji kesabaran negosiasimu.',
    choices: [
      {
        label: 'Bangun kedekatan personal sambil kawal berkas rutin',
        story: 'Pendekatan ramah membuat proses administrasi bergerak jauh lebih lancar.',
        effects: { pengaruh: 8, capaian: 6, kebahagiaan: 3, stres: 3 }
      },
      {
        label: 'Kirim pengingat formal berkala tanpa kompromi',
        story: 'Dokumen akhirnya beres tepat waktu meski komunikasi terasa lebih kaku.',
        effects: { capaian: 5, integritas: 4, stres: 4 }
      }
    ]
  },
  ae: {
    id: 'sit_ln_ae',
    countryId: 'ae',
    title: 'Presentasi Klien Internasional di Uni Emirat Arab',
    body: 'Kamu dipercaya mendampingi paparan proyek bernilai tinggi di depan investor dari berbagai negara di Dubai.',
    choices: [
      {
        label: 'Tampil percaya diri dengan data ROI tajam',
        story: 'Investor terpikat dan proyek disetujui. Jejaring profesionalmu meluas drastis.',
        effects: { capaian: 10, pengaruh: 8, industryReputation: 6, stres: 6 },
        delayed: { callbackId: 'cb_work_global_headhunter', years: 1, summary: 'Memukau investor internasional di Dubai' }
      },
      {
        label: 'Dukung dari belakang layar pada kesiapan materi',
        story: 'Materi presentasi berjalan tanpa cela dan pimpinan berterima kasih atas ketelitianmu.',
        effects: { capaian: 7, integritas: 4, stres: 3 }
      }
    ]
  },
  sa: {
    id: 'sit_ln_sa',
    countryId: 'sa',
    title: 'Proyek Strategis Musim Padat di Arab Saudi',
    body: 'Lonjakan aktivitas musim puncak di Arab Saudi menuntut ketangguhan operasional dan pengaturan shift yang cermat.',
    choices: [
      {
        label: 'Susun rotasi tim tangguh menghadapi jam sibuk',
        story: 'Layanan berjalan tertib tanpa keluhan berarti dan timmu mendapat bonus apresiasi.',
        effects: { capaian: 9, pengaruh: 6, cash: 4000000, stres: 6 }
      },
      {
        label: 'Utamakan keselamatan dan hidrasi tim di lapangan',
        story: 'Tidak ada insiden kelelahan sepanjang musim padat. Integritas kepemimpinanmu dipuji.',
        effects: { integritas: 7, kesehatan: 3, capaian: 6 }
      }
    ]
  },
  tr: {
    id: 'sit_ln_tr',
    countryId: 'tr',
    title: 'Fluktuasi Biaya Hidup dan Kontrak di Turki',
    body: 'Perubahan harga barang di Turki membuat rekan kerja ramai membahas penyesuaian tunjangan tahunan.',
    choices: [
      {
        label: 'Ajukan data biaya hidup secara tenang saat evaluasi',
        story: 'Perusahaan menyetujui penyesuaian tunjangan wajar bagi tim internasional.',
        effects: { pengaruh: 6, capaian: 5, cash: 2500000, stres: 3 }
      },
      {
        label: 'Atur ulang anggaran pribadi dan fokus naik pangkat',
        story: 'Disiplin keuanganmu menjaga tabungan tetap aman sambil mempersiapkan promosi.',
        effects: { capaian: 6, integritas: 4, stres: 2 }
      }
    ]
  },
  uk: {
    id: 'sit_ln_uk',
    countryId: 'uk',
    title: 'Ulasan Sponsor Pekerja Terampil di Inggris',
    body: 'Manajemen di London mengadakan tinjauan kepatuhan dan kontribusi tahunan bagi pemegang visa sponsor kerja.',
    choices: [
      {
        label: 'Dokumentasikan seluruh dampak proyek secara lengkap',
        story: 'Ulasan berjalan mulus dan perusahaan berkomitmen penuh memperpanjang sponsormu.',
        effects: { capaian: 8, industryReputation: 5, integritas: 5, stres: 4 }
      },
      {
        label: 'Minta umpan balik langsung untuk rencana kenaikan pangkat',
        story: 'Atasan memberimu peta jalan jelas menuju posisi lebih tinggi tahun depan.',
        effects: { pengaruh: 7, capaian: 6, stres: 3 }
      }
    ]
  },
  de: {
    id: 'sit_ln_de',
    countryId: 'de',
    title: 'Presisi Standar Kerja dan Hak Cuti di Jerman',
    body: 'Kantor di Jerman menekankan ketepatan prosedur teknis sekaligus mewajibkan karyawan mengambil jatah cuti tahunan.',
    choices: [
      {
        label: 'Tuntaskan dokumentasi presisi lalu ambil cuti pemulihan',
        story: 'Mutu kerjamu dipuji dan kamu kembali bekerja dengan pikiran jauh lebih segar.',
        effects: { capaian: 8, integritas: 6, stres: -8, kebahagiaan: 6 }
      },
      {
        label: 'Tunda cuti demi mengejar sertifikasi bahasa kerja',
        story: 'Kemampuan bahasa kerjamu naik tajam, meski tubuh terasa sedikit lelah.',
        effects: { capaian: 7, industryReputation: 4, stres: 4 }
      }
    ]
  },
  nl: {
    id: 'sit_ln_nl',
    countryId: 'nl',
    title: 'Diskusi Terbuka Tanpa Hierarki di Belanda',
    body: 'Dalam rapat di Belanda, atasan justru menantangmu mengkritik rencananya secara lugas dan konstruktif.',
    choices: [
      {
        label: 'Sampaikan masukan jujur berbasis data tanpa ragu',
        story: 'Keterusteranganmu sangat dihargai dalam budaya kerja Belanda dan mendongkrak pengaruhmu.',
        effects: { pengaruh: 9, capaian: 7, industryReputation: 4, stres: 2 }
      },
      {
        label: 'Setujui saja demi menjaga sopan santun',
        story: 'Atasan merasa kamu masih terlalu sungkan untuk mengambil peran kepemimpinan.',
        effects: { pengaruh: -4, capaian: 3 }
      }
    ]
  },
  us: {
    id: 'sit_ln_us',
    countryId: 'us',
    title: 'Evaluasi Kuartalan Ketat di Amerika Serikat',
    body: 'Perusahaan di Amerika Serikat menerapkan tinjauan dampak bisnis yang tajam sekaligus ketidakpastian kuota visa kerja.',
    choices: [
      {
        label: 'Pimpin inisiatif berdampak langsung pada pendapatan',
        story: 'Kontribusimu dinilai vital sehingga tim hukum kantor memperjuangkan status kerjamu.',
        effects: { capaian: 10, industryReputation: 6, pengaruh: 6, stres: 8 },
        delayed: { callbackId: 'cb_work_global_headhunter', years: 1, summary: 'Mencetak dampak bisnis besar di Amerika Serikat' }
      },
      {
        label: 'Perluas jejaring profesional lintas kota',
        story: 'Banyak kontak baru terbuka sebagai jaring pengaman sekaligus peluang karier.',
        effects: { pengaruh: 7, industryReputation: 5, stres: 3 }
      }
    ]
  },
  ca: {
    id: 'sit_ln_ca',
    countryId: 'ca',
    title: 'Rekomendasi Pengalaman Kerja Lokal di Kanada',
    body: 'Pimpinan cabang di Kanada siap menulis surat referensi resmi untuk memperkuat jalur menetap jangka panjangmu.',
    choices: [
      {
        label: 'Bantu latih karyawan baru sebagai bukti kepemimpinan',
        story: 'Referensi kerjamu berisi pujian lengkap atas kepemimpinan dan etos kolaborasimu.',
        effects: { pengaruh: 8, capaian: 7, industryReputation: 5, kebahagiaan: 4 }
      },
      {
        label: 'Fokus penuhi target dokumentasi tahunan',
        story: 'Semua syarat administrasi terpenuhi rapi tepat waktu.',
        effects: { capaian: 6, integritas: 5 }
      }
    ]
  },
  au: {
    id: 'sit_ln_au',
    countryId: 'au',
    title: 'Kepatuhan Keselamatan dan Upah Lembur di Australia',
    body: 'Inspeksi rutin di Australia memastikan setiap pekerja memahami hak upah lembur dan standar keselamatan tempat kerja.',
    choices: [
      {
        label: 'Pimpin pengecekan standar keselamatan regu',
        story: 'Hasil inspeksi sempurna dan manajemen mengangkatmu sebagai teladan kepatuhan.',
        effects: { integritas: 8, capaian: 7, industryReputation: 4 }
      },
      {
        label: 'Manfaatkan hak lembur resmi pada akhir pekan',
        story: 'Tambahan penghasilan resmi mengalir deras ke tabunganmu.',
        effects: { cash: 4500000, capaian: 5, stres: 5 }
      }
    ]
  },
  nz: {
    id: 'sit_ln_nz',
    countryId: 'nz',
    title: 'Keseimbangan Kerja dan Kolaborasi di Selandia Baru',
    body: 'Tim kecil di Selandia Baru mengutamakan rasa saling percaya, komunikasi hangat, dan kerja efektif tanpa lembur berlebihan.',
    choices: [
      {
        label: 'Tuntaskan target tepat waktu dan jaga kekompakan tim',
        story: 'Kualitas hidup dan performa kerjamu tumbuh beriringan dengan sangat sehat.',
        effects: { capaian: 7, kebahagiaan: 7, stres: -6, pengaruh: 5 }
      },
      {
        label: 'Ambil peran tambahan membantu cabang lain',
        story: 'Inisiatifmu mempercepat reputasi profesional di lingkungan kerja setempat.',
        effects: { capaian: 9, industryReputation: 4, stres: 4 }
      }
    ]
  }
};

// =====================================================================
// TANTANGAN UTAMA 3 TAHAP PER SEKTOR (SKOR 0-9)
// <4 = TERHAMBAT | 4-6 = TUNTAS | >=7 = CEMERLANG
// =====================================================================
export const WORK_CHALLENGES = {
  korporat: [
    {
      id: 'ch_corp_rescue',
      title: 'Penyelamatan Proyek Terancam Gagal',
      summary: 'Proyek bernilai besar tertinggal jadwal dan klien mulai mengancam membatalkan kontrak.',
      stages: [
        {
          stepTitle: 'Tahap 1: Pemetaan Akar Masalah',
          prompt: 'Anggaran menipis dan tim saling menyalahkan. Langkah pembuka apa yang kamu ambil?',
          choices: [
            { label: 'Audit data tenggat dan susun ulang prioritas inti', score: 3, feedback: 'Akar hambatan langsung terlihat jelas dan tim punya arah pasti.' },
            { label: 'Kumpulkan seluruh divisi untuk diskusi panjang', score: 2, feedback: 'Beberapa masalah terungkap, meski memakan waktu berharga.' },
            { label: 'Minta semua orang lembur tanpa mengubah rencana', score: 1, feedback: 'Tim makin lelah sementara hambatan utama belum terpecahkan.' }
          ]
        },
        {
          stepTitle: 'Tahap 2: Negosiasi Anggaran dan Tim',
          prompt: 'Kamu butuh dukungan sumber daya tambahan agar tahap krusial selesai tepat waktu.',
          choices: [
            { label: 'Ajukan proposal efisiensi sekaligus relokasi staf inti', score: 3, feedback: 'Direksi menyetujui dukungan karena hitungannya sangat realistis.' },
            { label: 'Minta bantuan sukarela dari rekan divisi lain', score: 2, feedback: 'Sebagian rekan membantu sehingga beban kerja agak berkurang.' },
            { label: 'Tutup kekurangan dengan memangkas uji mutu', score: 0, feedback: 'Celah kualitas mulai memicu keluhan baru dari penguji.' }
          ]
        },
        {
          stepTitle: 'Tahap 3: Presentasi Akhir di Depan Direksi',
          prompt: 'Saatnya memaparkan hasil pemulihan proyek di hadapan pimpinan dan perwakilan klien.',
          choices: [
            { label: 'Tunjukkan capaian terukur dan jaminan tindak lanjut', score: 3, feedback: 'Klien puas dan direksi memuji kepemimpinanmu.' },
            { label: 'Paparkan hasil utama dengan gaya aman', score: 2, feedback: 'Proyek diterima dengan beberapa catatan perbaikan kecil.' },
            { label: 'Sembunyikan sisa kendala agar rapat cepat usai', score: 0, feedback: 'Pertanyaan tajam klien membuat kepercayaan langsung turun.' }
          ]
        }
      ]
    },
    {
      id: 'ch_corp_ekspansi',
      title: 'Audit Nasional dan Ekspansi Cabang',
      summary: 'Perusahaan bersiap membuka cabang baru sambil menjalani audit kepatuhan menyeluruh.',
      stages: [
        {
          stepTitle: 'Tahap 1: Kesiapan Berkas Audit',
          prompt: 'Beberapa dokumen cabang lama belum tersusun rapi menjelang pemeriksaan.',
          choices: [
            { label: 'Bentuk daftar periksa terpusat dan verifikasi silang', score: 3, feedback: 'Seluruh berkas siap sebelum tim pemeriksa tiba.' },
            { label: 'Bagi tugas merapikan berkas ke masing-masing staf', score: 2, feedback: 'Sebagian besar beres, tinggal beberapa koreksi minor.' },
            { label: 'Fokus ke rencana ekspansi dulu dan tunda arsip', score: 0, feedback: 'Auditor langsung menemukan kekosongan bukti sejak hari pertama.' }
          ]
        },
        {
          stepTitle: 'Tahap 2: Analisis Lokasi dan Biaya',
          prompt: 'Manajemen meminta rekomendasi skema biaya untuk pembukaan cabang baru.',
          choices: [
            { label: 'Susun tiga skenario keuangan lengkap dengan risiko', score: 3, feedback: 'Rekomendasimu menjadi pegangan utama keputusan investasi.' },
            { label: 'Gunakan proyeksi rata-rata tahun lalu', score: 2, feedback: 'Cukup masuk akal meski belum menangkap perubahan pasar terbaru.' },
            { label: 'Tawarkan target sangat tinggi tanpa cadangan biaya', score: 1, feedback: 'Tim keuangan menilai proyeksimu terlalu berisiko.' }
          ]
        },
        {
          stepTitle: 'Tahap 3: Pengesahan Rencana Kerja',
          prompt: 'Dewan pimpinan meminta komitmen jadwal dan penanggung jawab operasional.',
          choices: [
            { label: 'Tetapkan target bertahap dengan penanggung jawab jelas', score: 3, feedback: 'Ekspansi disahkan dan namamu masuk daftar pemimpin potensial.' },
            { label: 'Usulkan uji coba terbatas dulu di satu wilayah', score: 2, feedback: 'Langkah aman yang diterima dengan baik oleh pimpinan.' },
            { label: 'Serahkan seluruh detail teknis ke pelaksana nanti', score: 1, feedback: 'Pimpinan meragukan kesiapan koordinasi lapangan.' }
          ]
        }
      ]
    }
  ],

  teknologi_kreatif: [
    {
      id: 'ch_tech_migrasi',
      title: 'Migrasi Sistem Skala Besar',
      summary: 'Infrastruktur lama harus dipindahkan ke arsitektur baru tanpa memutus layanan jutaan pengguna.',
      stages: [
        {
          stepTitle: 'Tahap 1: Uji Beban dan Rencana Cadangan',
          prompt: 'Bagaimana kamu menyiapkan migrasi sebelum malam pemindahan?',
          choices: [
            { label: 'Jalankan simulasi beban penuh dan siapkan tombol balik', score: 3, feedback: 'Celah performa tertangkap lebih awal dan jalur darurat teruji.' },
            { label: 'Uji sebagian modul paling penting saja', score: 2, feedback: 'Fungsi utama aman, namun beberapa layanan pendukung belum teruji.' },
            { label: 'Langsung jadwalkan pindah agar hemat waktu', score: 0, feedback: 'Tanpa simulasi, risiko gangguan malam migrasi melonjak.' }
          ]
        },
        {
          stepTitle: 'Tahap 2: Insiden Hari Peluncuran',
          prompt: 'Lonjakan trafik memicu keterlambatan respons di salah satu layanan inti.',
          choices: [
            { label: 'Alihkan trafik bertahap dan optimalkan antrean data', score: 3, feedback: 'Kecepatan pulih dalam hitungan menit tanpa kehilangan data.' },
            { label: 'Tambah kapasitas peladen sementara', score: 2, feedback: 'Layanan stabil meski biaya infrastruktur melonjak sementara.' },
            { label: 'Matikan layanan sementara tanpa pemberitahuan', score: 0, feedback: 'Keluhan pengguna langsung membanjiri kanal bantuan.' }
          ]
        },
        {
          stepTitle: 'Tahap 3: Evaluasi Retensi dan Pasca Rilis',
          prompt: 'Seminggu setelah migrasi, tim mengevaluasi hasil dan pelajaran penting.',
          choices: [
            { label: 'Susun laporan pasca rilis terbuka dan otomatisasi pantau', score: 3, feedback: 'Sistem baru berjalan mulus dan menjadi standar emas tim.' },
            { label: 'Catat perbaikan untuk siklus kerja berikutnya', score: 2, feedback: 'Migrasi dinyatakan berhasil memenuhi target dasar.' },
            { label: 'Langsung pindah proyek baru tanpa dokumentasi', score: 1, feedback: 'Rekan lain kesulitan memahami perubahan sistem barumu.' }
          ]
        }
      ]
    },
    {
      id: 'ch_tech_produk',
      title: 'Peluncuran Produk Unggulan',
      summary: 'Produk kreatif andalan perusahaan akan diperkenalkan ke publik luas bulan ini.',
      stages: [
        {
          stepTitle: 'Tahap 1: Riset Pengguna Awal',
          prompt: 'Uji coba awal menunjukkan sebagian pengguna bingung dengan alur utama.',
          choices: [
            { label: 'Sederhanakan alur berdasarkan rekaman uji pengguna', score: 3, feedback: 'Tingkat keberhasilan pengguna langsung melonjak tajam.' },
            { label: 'Tambahkan panduan singkat di layar awal', score: 2, feedback: 'Cukup membantu meski antarmuka masih agak padat.' },
            { label: 'Pertahankan rancangan awal agar tampilan tetap dramatis', score: 0, feedback: 'Banyak pengguna berhenti di tengah proses pendaftaran.' }
          ]
        },
        {
          stepTitle: 'Tahap 2: Koordinasi Peluncuran',
          prompt: 'Tim pemasaran dan teknis punya jadwal yang belum selaras.',
          choices: [
            { label: 'Susun papan kendali bersama hingga hari peluncuran', score: 3, feedback: 'Kampanye dan kesiapan aplikasi berjalan tepat serempak.' },
            { label: 'Selesaikan bagianmu dulu lalu serahkan ke tim lain', score: 2, feedback: 'Peluncuran berjalan meski ada sedikit penyesuaian mendadak.' },
            { label: 'Biarkan tiap tim jalan sendiri', score: 1, feedback: 'Pesan promosi tidak cocok dengan fitur yang tersedia.' }
          ]
        },
        {
          stepTitle: 'Tahap 3: Respon Umpan Balik Publik',
          prompt: 'Hari pertama rilis memunculkan banyak saran dan beberapa laporan kendala.',
          choices: [
            { label: 'Rilis pembaruan cepat untuk tiga kendala terbesar', score: 3, feedback: 'Ulasan pengguna melesat tinggi dan produk jadi sorotan positif.' },
            { label: 'Kumpulkan seluruh masukan untuk pembaruan bulan depan', score: 2, feedback: 'Respons dinilai cukup baik dan stabil.' },
            { label: 'Abaikan keluhan minor demi fokus angka unduhan', score: 0, feedback: 'Penilaian produk turun karena keluhan berulang.' }
          ]
        }
      ]
    }
  ],

  asn_publik: [
    {
      id: 'ch_asn_digital',
      title: 'Digitalisasi Layanan Publik Daerah',
      summary: 'Instansimu ditugaskan memindahkan layanan perizinan dan administrasi ke sistem daring terpadu.',
      stages: [
        {
          stepTitle: 'Tahap 1: Sosialisasi Lintas Unit',
          prompt: 'Sebagian pegawai senior khawatir sistem baru terlalu rumit diterapkan.',
          choices: [
            { label: 'Adakan pelatihan pendampingan langsung per loket', score: 3, feedback: 'Seluruh unit merasa dilibatkan dan cepat menguasai alur baru.' },
            { label: 'Sebarkan buku panduan tertulis ke semua bagian', score: 2, feedback: 'Sebagian pegawai paham, namun masih butuh banyak bantuan.' },
            { label: 'Wajibkan langsung mulai pekan depan tanpa uji coba', score: 0, feedback: 'Penolakan internal membuat layanan awal tersendat.' }
          ]
        },
        {
          stepTitle: 'Tahap 2: Hambatan Akses Warga',
          prompt: 'Warga lanjut usia dan wilayah sinyal lemah kesulitan mendaftar secara daring.',
          choices: [
            { label: 'Sediakan pojok bantu tatap muka di setiap loket', score: 3, feedback: 'Layanan inklusif mendapat pujian luas dari masyarakat.' },
            { label: 'Buka nomor pesan bantuan pada jam kerja', score: 2, feedback: 'Banyak warga terbantu meski antrean pesan cukup padat.' },
            { label: 'Minta warga mencari bantuan mandiri di luar kantor', score: 0, feedback: 'Keluhan warga ramai masuk ke kanal pengaduan.' }
          ]
        },
        {
          stepTitle: 'Tahap 3: Laporan Pertanggungjawaban Publik',
          prompt: 'Saatnya melaporkan capaian waktu layanan dan kepuasan warga kepada pimpinan daerah.',
          choices: [
            { label: 'Tampilkan data perbandingan waktu layanan secara terbuka', score: 3, feedback: 'Programmu dijadikan percontohan bagi instansi lain.' },
            { label: 'Laporkan ringkasan umum keberhasilan', score: 2, feedback: 'Laporan diterima baik sebagai capaian standar.' },
            { label: 'Tunda publikasi angka sampai semua sempurna', score: 1, feedback: 'Pimpinan menilai transparansi kurang optimal.' }
          ]
        }
      ]
    }
  ],

  militer: [
    {
      id: 'ch_mil_tanggap',
      title: 'Operasi Tanggap Darurat Bencana',
      summary: 'Satuanmu dikerahkan membuka akses wilayah terisolasi dan menyalurkan logistik darurat.',
      stages: [
        {
          stepTitle: 'Tahap 1: Kesiapan Komando dan Logistik',
          prompt: 'Jalur darat terputus di dua titik. Bagaimana kamu menyusun keberangkatan regu?',
          choices: [
            { label: 'Bagi tim perintis jalur dan tim distribusi secara terpadu', score: 3, feedback: 'Pergerakan satuan cepat dan seluruh perlengkapan tepat sasaran.' },
            { label: 'Berangkatkan seluruh regu dalam satu rombongan', score: 2, feedback: 'Aman dan kompak meski perjalanan lebih lambat.' },
            { label: 'Berangkat seadanya tanpa daftar logistik rinci', score: 0, feedback: 'Kekurangan alat berat menghambat pembukaan akses.' }
          ]
        },
        {
          stepTitle: 'Tahap 2: Pengendalian Situasi Kritis',
          prompt: 'Cuaca kembali memburuk saat proses penyeberangan warga berlangsung.',
          choices: [
            { label: 'Amankan jalur evakuasi cadangan dan jaga ketenangan warga', score: 3, feedback: 'Seluruh warga dievakuasi tanpa satu pun korban tambahan.' },
            { label: 'Tunggu hujan reda sambil perkuat tenda darurat', score: 2, feedback: 'Kondisi terkendali meski jadwal evakuasi bergeser.' },
            { label: 'Paksakan penyeberangan di arus deras', score: 0, feedback: 'Risiko tinggi memicu insiden peralatan dan teguran komando.' }
          ]
        },
        {
          stepTitle: 'Tahap 3: Evaluasi Keberhasilan Satuan',
          prompt: 'Operasi tuntas dan markas meminta laporan menyeluruh.',
          choices: [
            { label: 'Sampaikan laporan taktis jujur beserta rekomendasi siaga', score: 3, feedback: 'Satuanmu menerima penghargaan operasi terbaik.' },
            { label: 'Laporkan jumlah warga dan bantuan tersalurkan', score: 2, feedback: 'Tugas dinyatakan tuntas sesuai perintah.' },
            { label: 'Lewati catatan kendala lapangan', score: 1, feedback: 'Pelajaran penting untuk operasi mendatang terlewatkan.' }
          ]
        }
      ]
    }
  ],

  medis: [
    {
      id: 'ch_med_wabah',
      title: 'Penanganan Lonjakan Wabah Musiman',
      summary: 'Jumlah pasien demam dan infeksi saluran napas meningkat tiga kali lipat dalam dua pekan.',
      stages: [
        {
          stepTitle: 'Tahap 1: Triase dan Pengaturan Bangsal',
          prompt: 'Ruang rawat hampir penuh sementara pasien baru terus berdatangan.',
          choices: [
            { label: 'Buka zona triase cepat dan atur rujukan berjenjang', score: 3, feedback: 'Alur pasien menjadi sangat tertib dan kasus berat langsung tertangani.' },
            { label: 'Tambah tempat tidur darurat di koridor utama', score: 2, feedback: 'Semua pasien tertampung meski ruang gerak tim agak sempit.' },
            { label: 'Layani sesuai urutan datang tanpa pemilahan', score: 0, feedback: 'Pasien berisiko tinggi sempat terlambat mendapat penanganan.' }
          ]
        },
        {
          stepTitle: 'Tahap 2: Pengelolaan Stamina Tim Medis',
          prompt: 'Banyak tenaga kesehatan mulai kelelahan di pekan kedua lonjakan.',
          choices: [
            { label: 'Susun rotasi istirahat wajib dan tarik tenaga pendukung', score: 3, feedback: 'Kesalahan medis tercegah dan daya tahan tim terjaga.' },
            { label: 'Berikan suplemen dan lanjutkan jadwal lama', score: 2, feedback: 'Tim bertahan meski tingkat stres tetap tinggi.' },
            { label: 'Hapus jatah libur sampai lonjakan selesai', score: 0, feedback: 'Beberapa anggota tim tumbang sehingga beban makin berat.' }
          ]
        },
        {
          stepTitle: 'Tahap 3: Audit Keselamatan dan Edukasi',
          prompt: 'Gelombang kasus mulai menurun dan rumah sakit mengevaluasi hasil penanganan.',
          choices: [
            { label: 'Terbitkan protokol siaga dan penyuluhan warga sekitar', score: 3, feedback: 'Angka kesembuhan tinggi dan reputasi tim medis melesat.' },
            { label: 'Rapikan rekam medis dan laporan bulanan', score: 2, feedback: 'Penanganan dinyatakan tuntas memenuhi standar mutu.' },
            { label: 'Tutup evaluasi tanpa pembahasan kendala', score: 1, feedback: 'Kesiapan menghadapi musim berikutnya kurang matang.' }
          ]
        }
      ]
    }
  ],

  hukum_akademik: [
    {
      id: 'ch_law_sidang',
      title: 'Sidang Perkara atau Uji Riset Berdampak Luas',
      summary: 'Kamu memegang peran kunci dalam perkara atau hibah riset yang menjadi sorotan lembaga nasional.',
      stages: [
        {
          stepTitle: 'Tahap 1: Verifikasi Bukti dan Metodologi',
          prompt: 'Ditemukan satu celah argumen yang berpotensi diserang penguji atau pihak lawan.',
          choices: [
            { label: 'Lengkapi data pembanding dari sumber independen', score: 3, feedback: 'Argumenmu menjadi sangat kokoh dan sulit dibantah.' },
            { label: 'Perhalus penyajian bagian tersebut agar tidak mencolok', score: 2, feedback: 'Cukup membantu meski risiko pertanyaan tajam tetap ada.' },
            { label: 'Abaikan karena yakin bagian lain sudah kuat', score: 0, feedback: 'Celah itu langsung menjadi sasaran utama di forum.' }
          ]
        },
        {
          stepTitle: 'Tahap 2: Uji Silang dan Pembelaan',
          prompt: 'Di tengah forum, muncul pertanyaan tak terduga yang menantang kesimpulan utamamu.',
          choices: [
            { label: 'Jawab sistematis dengan bukti faktual dan sikap tenang', score: 3, feedback: 'Panel penguji dan hadirin terkesan oleh ketajaman analismu.' },
            { label: 'Minta waktu singkat meninjau catatan sebelum menjawab', score: 2, feedback: 'Jawabanmu tetap akurat meski alur sempat terhenti.' },
            { label: 'Tanggapi dengan nada emosional', score: 0, feedback: 'Kredibilitas penyampaianmu menurun di mata forum.' }
          ]
        },
        {
          stepTitle: 'Tahap 3: Pengesahan dan Publikasi Hasil',
          prompt: 'Tahap akhir menentukan dampak jangka panjang atas karyamu.',
          choices: [
            { label: 'Susun ringkasan rekomendasi terbuka untuk rujukan profesi', score: 3, feedback: 'Hasil akhir cemerlang dan mengangkat namamu di tingkat nasional.' },
            { label: 'Arsipkan dokumen lengkap sesuai ketentuan lembaga', score: 2, feedback: 'Target tercapai dengan predikat baik.' },
            { label: 'Selesaikan sekadarnya tanpa penutup rapi', score: 1, feedback: 'Dampak akhir tidak sekuat potensi awalnya.' }
          ]
        }
      ]
    }
  ],

  operasional: [
    {
      id: 'ch_ops_mudik',
      title: 'Puncak Musim Ramai dan Logistik Nasional',
      summary: 'Volume pelanggan, penumpang, atau produksi melonjak drastis selama musim puncak tahunan.',
      stages: [
        {
          stepTitle: 'Tahap 1: Kesiapan Kapasitas dan Awak',
          prompt: 'Bagaimana kamu menyiapkan unit sebelum arus puncak dimulai?',
          choices: [
            { label: 'Periksa seluruh peralatan dan siapkan jadwal cadangan', score: 3, feedback: 'Operasional meluncur mulus sejak hari pertama puncak.' },
            { label: 'Fokus menambah jam kerja awak utama', score: 2, feedback: 'Kapasitas naik, tetapi awak cepat terasa lelah.' },
            { label: 'Jalankan seperti hari biasa sambil lihat situasi', score: 0, feedback: 'Antrean dan keterlambatan langsung menumpuk.' }
          ]
        },
        {
          stepTitle: 'Tahap 2: Gangguan Mendadak di Jam Sibuk',
          prompt: 'Satu jalur atau unit utama mengalami hambatan saat beban mencapai puncak.',
          choices: [
            { label: 'Aktifkan prosedur cadangan dan kabari pelanggan transparan', score: 3, feedback: 'Alur tetap bergerak dan pelanggan memuji keterbukaanmu.' },
            { label: 'Tahan sementara antrean sampai gangguan selesai', score: 2, feedback: 'Aman meski sebagian jadwal mundur cukup lama.' },
            { label: 'Paksakan kapasitas berlebih pada unit tersisa', score: 0, feedback: 'Risiko kerusakan beruntun dan keluhan meningkat tajam.' }
          ]
        },
        {
          stepTitle: 'Tahap 3: Evaluasi Nol Insiden',
          prompt: 'Musim puncak berakhir dan manajemen menilai kinerja operasionalmu.',
          choices: [
            { label: 'Laporkan angka ketepatan waktu dan nol kecelakaan', score: 3, feedback: 'Catatan operasionalmu jadi teladan dan berbuah bonus.' },
            { label: 'Kirim rekap operasional standar', score: 2, feedback: 'Kinerja dinilai tuntas dan dapat diandalkan.' },
            { label: 'Lewati laporan perawatan pasca puncak', score: 1, feedback: 'Pimpinan mengingatkan pentingnya pemeliharaan lanjutan.' }
          ]
        }
      ]
    }
  ],

  luar_negeri: [
    {
      id: 'ch_ab_global',
      title: 'Proyek Klien Global dan Evaluasi Sponsor',
      summary: 'Kamu menangani proyek lintas negara sekaligus evaluasi penting bagi kelanjutan kontrak internasionalmu.',
      stages: [
        {
          stepTitle: 'Tahap 1: Penyelarasan Standar Internasional',
          prompt: 'Tim di tiga negara memakai format kerja dan ekspektasi yang berbeda.',
          choices: [
            { label: 'Susun panduan standar bersama dan jadwal lintas zona', score: 3, feedback: 'Seluruh tim global bergerak serempak tanpa miskomunikasi.' },
            { label: 'Sesuaikan dokumen satu per satu secara manual', score: 2, feedback: 'Proyek tetap jalan meski menyita banyak waktumu.' },
            { label: 'Biarkan tiap kantor memakai caranya sendiri', score: 0, feedback: 'Hasil akhir saling bertabrakan saat digabungkan.' }
          ]
        },
        {
          stepTitle: 'Tahap 2: Krisis Komunikasi Klien Utama',
          prompt: 'Perbedaan istilah budaya membuat klien mengira target proyek meleset.',
          choices: [
            { label: 'Gelar panggilan klarifikasi singkat dengan demo langsung', score: 3, feedback: 'Salah paham langsung tuntas dan klien makin percaya kepadamu.' },
            { label: 'Kirim surat elektronik penjelasan panjang', score: 2, feedback: 'Masalah mereda perlahan setelah beberapa balasan.' },
            { label: 'Tunggu manajer pusat yang menjelaskan', score: 1, feedback: 'Klien menilai responsmu kurang sigap.' }
          ]
        },
        {
          stepTitle: 'Tahap 3: Ulasan Akhir Pimpinan Global',
          prompt: 'Pimpinan regional mengevaluasi kontribusimu untuk perpanjangan kontrak dan jenjang berikutnya.',
          choices: [
            { label: 'Paparkan hasil terukur serta rencana pengembangan tim', score: 3, feedback: 'Kontrak dan dukungan sponsor diperpanjang dengan apresiasi tinggi.' },
            { label: 'Tunjukkan ketuntasan seluruh tugas sesuai kontrak', score: 2, feedback: 'Evaluasi lulus baik dan posisimu tetap aman.' },
            { label: 'Hadir tanpa menyiapkan ringkasan pencapaian', score: 1, feedback: 'Kontribusimu kurang terlihat dibanding kandidat lain.' }
          ]
        }
      ]
    }
  ]
};
