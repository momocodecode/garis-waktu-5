// Katalog Interaksi Relasi NPC — 9 Kategori Bersih (Tanpa Slash, Tanpa Emoji)
// Mencakup paket inti, peleburan aksi lama, perluasan Romantis, dan kategori dewasa Intim (18+).
// Siap diperluas oleh Batch 2 & Batch 3 melalui registerSocialInteractionPack().

export const SOCIAL_CATEGORIES = [
  {
    id: 'santai',
    label: 'Santai',
    visualTone: 'calm',
    iconKey: 'chat',
    desc: 'Obrolan ringan sehari-hari untuk menjaga komunikasi.'
  },
  {
    id: 'akrab',
    label: 'Akrab',
    visualTone: 'warm',
    iconKey: 'heart',
    desc: 'Percakapan tulus yang memperdalam rasa percaya.'
  },
  {
    id: 'candaan',
    label: 'Candaan',
    visualTone: 'playful',
    iconKey: 'smile',
    desc: 'Humor dan selera tawa untuk mencairkan suasana.'
  },
  {
    id: 'aktivitas',
    label: 'Aktivitas',
    visualTone: 'active',
    iconKey: 'compass',
    desc: 'Kegiatan bersama di rumah maupun di luar ruangan.'
  },
  {
    id: 'berbagi',
    label: 'Berbagi',
    visualTone: 'gift',
    iconKey: 'gift',
    desc: 'Kepedulian, dukungan finansial, dan kejutan kecil.'
  },
  {
    id: 'romantis',
    label: 'Romantis',
    visualTone: 'romantic',
    iconKey: 'spark',
    desc: 'Ungkapan kasih sayang untuk gebetan atau pasangan.'
  },
  {
    id: 'intim',
    label: 'Intim',
    visualTone: 'intimate',
    iconKey: 'flame',
    adultIntimateOnly: true,
    desc: 'Kedekatan dewasa khusus pasangan berusia 18 tahun ke atas.'
  },
  {
    id: 'usil',
    label: 'Usil',
    visualTone: 'mischief',
    iconKey: 'dice',
    desc: 'Keisengan akrab yang bisa menghibur atau memancing kesal.'
  },
  {
    id: 'konflik',
    label: 'Konflik',
    visualTone: 'conflict',
    iconKey: 'bolt',
    desc: 'Teguran, perdebatan, drama, dan batas tegas.'
  }
];

export const CONTEXTUAL_SOCIAL_CATEGORIES = [
  {
    id: 'asuh_bayi',
    label: 'Rawat & Ajak Main Bayi',
    visualTone: 'warm',
    iconKey: 'heart',
    contextualOnly: true,
    desc: 'Perawatan lembut dan stimulasi hangat khusus bayi usia 0 hingga 2 tahun.'
  },
  {
    id: 'asuh_balita',
    label: 'Dunia Balita',
    visualTone: 'playful',
    iconKey: 'smile',
    contextualOnly: true,
    desc: 'Dongeng, permainan kreatif, dan bimbingan harian untuk balita usia 3 hingga 5 tahun.'
  },
  {
    id: 'mantan',
    label: 'Dinamika Mantan',
    visualTone: 'calm',
    iconKey: 'chat',
    contextualOnly: true,
    desc: 'Batas sehat, penyelesaian masa lalu, hingga koordinasi pengasuhan anak bersama.'
  }
];

export const CORE_SOCIAL_INTERACTIONS = [
  // =========================================================================
  // 1. SANTAI (5 interaksi)
  // =========================================================================
  {
    id: 'santai_sapa_kabar',
    category: 'santai',
    label: 'Tanya Kabar',
    visualTone: 'calm',
    iconKey: 'chat',
    minAge: 5,
    maxAge: 100,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['santai', 'hangat'],
    habitSignals: ['peduli'],
    mode: 'instant',
    playerLine: 'Halo {name}, bagaimana kabarmu belakangan ini?',
    reactions: {
      sangat_suka: [
        'Baik sekali! Kebetulan aku ingin cerita banyak soal kegiatanku minggu ini.',
        'Senang sekali kamu menanyakan kabar. Sini duduk dulu, aku juga mau dengar kabarmu!'
      ],
      suka: [
        'Alhamdulillah lancar, lumayan sibuk tapi masih bisa dinikmati. Kamu sendiri bagaimana?',
        'Baik, terima kasih sudah sempat menanyakan kabar hari ini.'
      ],
      biasa: [
        'Ya seperti biasa saja, rutinitas jalan terus seperti kemarin.',
        'Lumayan, tidak ada yang terlalu spesial akhir-akhir ini.'
      ],
      kurang_suka: [
        'Lagi agak sibuk sih, nanti saja ya ngobrol panjangnya.',
        'Biasa saja. Maaf, aku sedang banyak urusan yang harus dibereskan.'
      ],
      benci: [
        'Tidak usah repot-repot menanyakan urusanku dulu ya.',
        'Aku sedang tidak ingin berbasa-basi sekarang.'
      ]
    }
  },
  {
    id: 'santai_ngobrol_receh',
    category: 'santai',
    label: 'Ngobrol Ringan',
    visualTone: 'calm',
    iconKey: 'chat',
    minAge: 6,
    maxAge: 100,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['santai', 'humoris'],
    habitSignals: [],
    mode: 'instant',
    playerLine: 'Eh {name}, tadi aku lihat kejadian lucu di jalan, sempat terpikir cerita ke kamu.',
    reactions: {
      sangat_suka: [
        'Serius begitu? Hahaha, aku juga kemarin mengalami hal yang hampir persis!',
        'Obrolan acak seperti ini justru yang paling bikin hilang penat. Lanjut ceritanya!'
      ],
      suka: [
        'Ada-ada saja kejadian di sekitar kita. Lumayan bikin senyum hari ini.',
        'Haha, enak juga ngobrol santai begini tanpa mikir hal berat.'
      ],
      biasa: [
        'Oh begitu ya, unik juga kedengarannya.',
        'Hehe, iya juga sih.'
      ],
      kurang_suka: [
        'Hmm, aku kurang menangkap bagian lucunya sih.',
        'Maaf, kepalaku sedang penuh jadi kurang fokus menyimak.'
      ],
      benci: [
        'Bisa langsung ke intinya tidak? Aku tidak punya waktu buat obrolan kosong.',
        'Tolong jangan ganggu dulu dengan cerita yang tidak penting.'
      ]
    }
  },
  {
    id: 'santai_kirim_pesan',
    category: 'santai',
    label: 'Kirim Pesan Singkat',
    visualTone: 'calm',
    iconKey: 'phone',
    minAge: 10,
    maxAge: 100,
    targetMinAge: 10,
    roles: ['any'],
    locationMode: 'any',
    requiresPhone: true,
    tasteTags: ['santai'],
    habitSignals: ['peduli'],
    mode: 'instant',
    playerLine: 'Hai {name}, cuma mau menyapa lewat pesan. Semoga harimu lancar ya.',
    reactions: {
      sangat_suka: [
        'Wah langsung kubalas nih! Terima kasih ya, kebetulan aku baru selesai aktivitas.',
        'Pesanmu pas sekali masuknya. Semangat juga buat harimu di sana!'
      ],
      suka: [
        'Terima kasih sudah menyapa. Harimu juga semoga lancar selalu ya.',
        'Hai juga! Senang dapat pesan singkat darimu.'
      ],
      biasa: [
        'Iya, terima kasih. Sama-sama ya.',
        'Oke, sehat-sehat selalu.'
      ],
      kurang_suka: [
        'Maaf baru baca, lagi padat sekali hari ini.',
        'Iya, makasih.'
      ],
      benci: [
        'Tolong kirim pesan kalau memang ada hal penting saja.',
        'Pesanmu hanya dibaca tanpa balasan berarti dari {name}.'
      ]
    }
  },
  {
    id: 'santai_video_call',
    category: 'santai',
    label: 'Panggilan Video',
    visualTone: 'calm',
    iconKey: 'phone',
    minAge: 10,
    maxAge: 100,
    targetMinAge: 10,
    roles: ['any'],
    locationMode: 'ldr',
    requiresPhone: true,
    tasteTags: ['hangat', 'santai'],
    habitSignals: ['peduli'],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Halo! Maaf ya mukaku kelihatan agak capek di layar, baru saja selesai urusan seharian di sini. Kamu lagi apa?',
      choices: [
        {
          id: 'vc_dengar',
          label: 'Cerita saja dulu, aku siap dengarkan dengan tenang.',
          tone: 'warm',
          deltaBonus: 3,
          trustBonus: 2,
          respectBonus: 1,
          statDelta: { kebahagiaan: 2 },
          habitSignal: 'peduli',
          reactions: {
            positive: 'Terima kasih ya sudah mau mendengarkan tanpa menyela. Rasanya jarak kita langsung terasa lebih dekat malam ini.',
            neutral: 'Lumayan lega setelah cerita sebentar. Terima kasih sudah menelepon.',
            negative: 'Sebenarnya aku lagi terlalu lelah untuk cerita panjang, kita lanjut besok saja ya.'
          }
        },
        {
          id: 'vc_tur_kamar',
          label: 'Sini aku tunjukkan suasana tempat tinggalku biar segar lagi.',
          tone: 'playful',
          deltaBonus: 2,
          trustBonus: 1,
          respectBonus: 0,
          statDelta: { kebahagiaan: 2 },
          habitSignal: null,
          reactions: {
            positive: 'Hahaha, sudut mejamu rapi juga! Nih, aku tunjukkan pemandangan dari jendelaku juga.',
            neutral: 'Lumayan nyaman kelihatannya tempatmu. Syukurlah kamu betah di sana.',
            negative: 'Sinyalnya agak putus-putus, gambarnya buram terus. Nanti lagi saja ya.'
          }
        },
        {
          id: 'vc_singkat',
          label: 'Aku cuma mau lihat kabarmu sebentar, habis ini langsung istirahat ya.',
          tone: 'calm',
          deltaBonus: 1,
          trustBonus: 1,
          respectBonus: 2,
          statDelta: { stres: -1 },
          habitSignal: 'disiplin',
          reactions: {
            positive: 'Peka sekali kamu tahu aku lagi capek. Terima kasih perhatiannya, aku istirahat sekarang ya.',
            neutral: 'Oke, terima kasih sudah mengingatkan. Selamat malam.',
            negative: 'Oh, kirain kamu sendiri yang buru-buru mau menutup telepon.'
          }
        }
      ]
    }
  },
  {
    id: 'santai_nongkrong_sore',
    category: 'santai',
    label: 'Nongkrong Sore',
    visualTone: 'calm',
    iconKey: 'chat',
    moneyCost: 25000,
    minAge: 12,
    maxAge: 90,
    targetMinAge: 13,
    roles: ['friend', 'sibling', 'partner', 'crush', 'colleague'],
    locationMode: 'in_person',
    tasteTags: ['santai', 'aktif'],
    habitSignals: [],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Enak juga angin sore di kedai ini. Kita sudah duduk santai begini, mau bahas apa sore ini?',
      choices: [
        {
          id: 'nongkrong_kopi',
          label: 'Pesan camilan favorit dulu, lalu cerita kabar terbaru.',
          tone: 'warm',
          deltaBonus: 3,
          trustBonus: 1,
          respectBonus: 1,
          statDelta: { kebahagiaan: 3, stres: -2 },
          habitSignal: 'peduli',
          reactions: {
            positive: 'Setuju! Camilan hangat dan obrolan santai begini bikin lupa kalau besok sudah padat lagi.',
            neutral: 'Boleh juga, lumayan buat mengisi sore yang santai.',
            negative: 'Tempatnya agak terlalu ramai sih, habis makan kita langsung pulang saja ya.'
          }
        },
        {
          id: 'nongkrong_ide',
          label: 'Yuk tukar ide soal rencana atau hobi baru.',
          tone: 'active',
          deltaBonus: 2,
          trustBonus: 1,
          respectBonus: 3,
          statDelta: { kecerdasan: 1 },
          habitSignal: 'mandiri',
          reactions: {
            positive: 'Menarik sekali idemu! Sebentar, aku catat beberapa poin biar tidak lupa.',
            neutral: 'Masuk akal juga rencanamu, tinggal diatur waktunya saja.',
            negative: 'Duh, kepalaku sudah penuh urusan harian, jangan bahas hal berat dulu deh.'
          }
        },
        {
          id: 'nongkrong_diam',
          label: 'Nikmati minuman sambil lihat suasana sore tanpa banyak bicara.',
          tone: 'calm',
          deltaBonus: 1,
          trustBonus: 2,
          respectBonus: 1,
          statDelta: { stres: -3 },
          habitSignal: null,
          reactions: {
            positive: 'Nyaman banget bisa duduk tenang begini tanpa merasa harus terus mengisi keheningan.',
            neutral: 'Lumayan menenangkan pikiran sebelum pulang ke rumah.',
            negative: 'Kok malah jadi sepi dan canggung begini ya? Padahal niatnya nongkrong.'
          }
        }
      ]
    }
  },

  // =========================================================================
  // 2. AKRAB (9 interaksi: 5 inti + 4 aksi pasangan terintegrasi)
  // =========================================================================
  {
    id: 'akrab_puji_tulus',
    category: 'akrab',
    label: 'Puji dengan Tulus',
    visualTone: 'warm',
    iconKey: 'heart',
    minAge: 5,
    maxAge: 100,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['hangat'],
    habitSignals: ['peduli'],
    mode: 'instant',
    playerLine: 'Aku salut melihat usaha dan ketekunanmu akhir-akhir ini, {name}. Kamu keren.',
    reactions: {
      sangat_suka: [
        'Terima kasih banyak! Jujur aku sempat ragu, tapi ucapanmu bikin semangatku balik lagi.',
        'Senang sekali ada yang benar-benar memperhatikan usahaku selama ini.'
      ],
      suka: [
        'Wah, terima kasih ya! Jadi malu sendiri mendengarnya.',
        'Ucapanmu langsung bikin suasana hatiku jauh lebih baik hari ini.'
      ],
      biasa: [
        'Ah biasa saja kok, memang sudah kewajibanku.',
        'Terima kasih ya, kamu juga semangat terus.'
      ],
      kurang_suka: [
        'Tumben memuji begini, sedang ada maunya ya?',
        'Tidak usah berlebihan lah, biasa saja.'
      ],
      benci: [
        'Berhenti memuji kalau niatnya cuma menyindir.',
        'Aku tidak butuh pujian basa-basi sekarang.'
      ]
    }
  },
  {
    id: 'akrab_dengar_keluhan',
    category: 'akrab',
    label: 'Dengarkan Keluhan',
    visualTone: 'warm',
    iconKey: 'heart',
    minAge: 8,
    maxAge: 100,
    targetMinAge: 8,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['hangat', 'mendalam'],
    habitSignals: ['peduli'],
    mode: 'instant',
    playerLine: 'Kalau ada yang sedang mengganjal pikiranmu, cerita saja ke aku ya, {name}.',
    reactions: {
      sangat_suka: [
        'Akhirnya ada yang mau mendengarkan tanpa langsung menghakimi. Bebanku terasa berkurang separuh.',
        'Terima kasih sudah hadir buatku. Aku jadi jauh lebih percaya bercerita padamu.'
      ],
      suka: [
        'Lumayan lega bisa berbagi sedikit unek-unek hari ini. Makasih ya.',
        'Senang rasanya punya tempat cerita yang tenang sepertimu.'
      ],
      biasa: [
        'Tidak banyak kok, cuma capek rutinitas biasa saja.',
        'Terima kasih sudah bertanya, nanti kalau perlu pasti aku cerita.'
      ],
      kurang_suka: [
        'Aku lebih suka menyelesaikan masalahku sendiri, aku baik-baik saja.',
        'Belum ingin dibahas sekarang, maaf ya.'
      ],
      benci: [
        'Tolong jangan ikut campur urusan pribadiku dulu.',
        'Aku tidak nyaman kalau terus-terusan ditanyai begini.'
      ]
    }
  },
  {
    id: 'akrab_bahas_kenangan',
    category: 'akrab',
    label: 'Bahas Kenangan Lama',
    visualTone: 'warm',
    iconKey: 'heart',
    minAge: 10,
    maxAge: 100,
    targetMinAge: 10,
    roles: ['parent', 'sibling', 'friend', 'partner', 'family'],
    locationMode: 'any',
    tasteTags: ['hangat', 'mendalam'],
    habitSignals: ['berbakti'],
    mode: 'instant',
    playerLine: 'Ingat tidak waktu kita dulu pernah melewati kejadian seru itu bareng, {name}?',
    reactions: {
      sangat_suka: [
        'Mana mungkin lupa! Bahkan aku masih ingat detail kecilnya yang bikin kita tertawa sampai sakit perut.',
        'Senang sekali mengenang masa itu. Ternyata kita sudah berjalan sejauh ini bersama ya.'
      ],
      suka: [
        'Hahaha iya, waktu cepat sekali berlalu ya. Hangat rasanya mengingat cerita lama.',
        'Kenangan yang manis. Syukurlah kita masih bisa duduk dan membahasnya hari ini.'
      ],
      biasa: [
        'Oh iya, aku ingat sekilas kejadian itu.',
        'Lumayan lama juga ya ternyata.'
      ],
      kurang_suka: [
        'Aku lebih suka fokus melihat ke depan daripada mengungkit masa lalu.',
        'Kalau ingat masa itu malah jadi sedikit melankolis.'
      ],
      benci: [
        'Tolong jangan ungkit kejadian lama itu lagi, aku tidak suka mengingatnya.',
        'Sudahlah, tidak ada gunanya membahas masa lalu terus.'
      ]
    }
  },
  {
    id: 'akrab_curhat_rencana',
    category: 'akrab',
    label: 'Curhat Rencana Hidup',
    visualTone: 'warm',
    iconKey: 'heart',
    minAge: 13,
    maxAge: 100,
    targetMinAge: 13,
    roles: ['parent', 'sibling', 'friend', 'partner', 'colleague', 'family'],
    locationMode: 'any',
    tasteTags: ['mendalam', 'hangat'],
    habitSignals: ['mandiri'],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Kelihatannya kamu lagi memikirkan langkah besar untuk beberapa tahun ke depan. Apa yang paling sedang kamu pertimbangkan?',
      choices: [
        {
          id: 'curhat_jujur',
          label: 'Jujur aku masih punya keraguan, tapi ini harapan terbesarku.',
          tone: 'warm',
          deltaBonus: 3,
          trustBonus: 4,
          respectBonus: 1,
          statDelta: { stres: -2 },
          habitSignal: 'jujur',
          reactions: {
            positive: 'Wajar kok merasa ragu. Yang penting kamu jujur pada dirimu sendiri, aku selalu mendukung langkah baikmu.',
            neutral: 'Pelan-pelan saja dijalani, semoga semua rencanamu dilancarkan.',
            negative: 'Kalau kamu sendiri masih terlalu bimbang, sulit juga memberi saran yang pas.'
          }
        },
        {
          id: 'curhat_target',
          label: 'Aku sudah susun target terukur, bagaimana pendapatmu?',
          tone: 'active',
          deltaBonus: 2,
          trustBonus: 2,
          respectBonus: 4,
          statDelta: { kecerdasan: 1 },
          habitSignal: 'disiplin',
          reactions: {
            positive: 'Kagum aku melihat keseriusanmu. Menurutku langkah pertamanya sudah sangat kuat.',
            neutral: 'Cukup realistis, pastikan saja kamu punya rencana cadangan.',
            negative: 'Menurutku rencanamu terlalu kaku, di lapangan biasanya tidak semulus kertas.'
          }
        },
        {
          id: 'curhat_tanya_balik',
          label: 'Sebelum bahas punyaku, aku ingin tahu dulu impian besarmu saat ini.',
          tone: 'calm',
          deltaBonus: 3,
          trustBonus: 3,
          respectBonus: 2,
          statDelta: { kebahagiaan: 2 },
          habitSignal: 'peduli',
          reactions: {
            positive: 'Senang sekali kamu menanyakan mimpiku juga! Ayo kita saling mengingatkan biar sama-sama tercapai.',
            neutral: 'Impianku sederhana saja, yang penting tenang dan cukup. Sekarang giliranmu cerita.',
            negative: 'Aku belum ingin membicarakan harapanku dulu, nanti saja.'
          }
        }
      ]
    }
  },
  {
    id: 'akrab_minta_nasihat',
    category: 'akrab',
    label: 'Minta Nasihat Hidup',
    visualTone: 'warm',
    iconKey: 'heart',
    minAge: 8,
    maxAge: 100,
    targetMinAge: 13,
    roles: ['parent', 'colleague', 'friend', 'partner', 'family'],
    locationMode: 'any',
    tasteTags: ['mendalam', 'religius'],
    habitSignals: ['berbakti'],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Menurut pengalamanku, setiap keputusan besar pasti ada risikonya. Jangan terburu-buru mengambil langkah. Bagaimana menurutmu?',
      choices: [
        {
          id: 'nasihat_catat',
          label: 'Terima kasih banyak, nasihatmu akan benar-benar aku pegang.',
          tone: 'warm',
          deltaBonus: 3,
          trustBonus: 2,
          respectBonus: 4,
          statDelta: { kebahagiaan: 1, stres: -1 },
          habitSignal: 'berbakti',
          reactions: {
            positive: 'Syukurlah kalau bermanfaat. Aku juga pernah belajar dari kesalahan dulu supaya kamu tidak mengulanginya.',
            neutral: 'Semoga bisa membantu menenangkan pikiranmu sebelum memutuskan.',
            negative: 'Baguslah, tapi tetap kamu sendiri yang harus menanggung keputusannya.'
          }
        },
        {
          id: 'nasihat_diskusi',
          label: 'Boleh kita bandingkan untung dan ruginya satu per satu?',
          tone: 'active',
          deltaBonus: 2,
          trustBonus: 2,
          respectBonus: 3,
          statDelta: { kecerdasan: 2 },
          habitSignal: 'mandiri',
          reactions: {
            positive: 'Cara berpikirmu makin matang. Diskusi begini justru membuat gambarannya jauh lebih jernih.',
            neutral: 'Ayo kita petakan risikonya pelan-pelan.',
            negative: 'Lho, tadi minta nasihat tapi sekarang malah terasa seperti mendebat.'
          }
        },
        {
          id: 'nasihat_teguh',
          label: 'Aku hargai masukanmu, tapi aku tetap perlu menjaga batas pilihanku.',
          tone: 'calm',
          deltaBonus: 1,
          trustBonus: 1,
          respectBonus: 3,
          statDelta: { stres: -1 },
          habitSignal: 'jujur',
          reactions: {
            positive: 'Aku justru hormat karena kamu berani tegas namun tetap menyampaikannya dengan sopan.',
            neutral: 'Tidak masalah, keputusan akhir memang ada di tanganmu.',
            negative: 'Kalau sudah punya keputusan sendiri, kenapa repot bertanya dari awal?'
          }
        }
      ]
    }
  },
  // Aksi lama yang dilebur ke Akrab
  {
    id: 'akrab_obrolan_mendalam',
    category: 'akrab',
    label: 'Obrolan Mendalam',
    visualTone: 'warm',
    iconKey: 'heart',
    minAge: 13,
    maxAge: 100,
    roles: ['partner'],
    locationMode: 'in_person',
    tasteTags: ['mendalam', 'hangat'],
    mode: 'delegate',
    delegate: { kind: 'partner_local', id: 'deep_talk', quotaKey: 'deep_talk' }
  },
  {
    id: 'akrab_konseling_pasangan',
    category: 'akrab',
    label: 'Konseling Pasangan',
    visualTone: 'warm',
    iconKey: 'heart',
    minAge: 18,
    maxAge: 100,
    roles: ['partner'],
    locationMode: 'in_person',
    requiresLowRel: true,
    tasteTags: ['mendalam', 'hangat'],
    mode: 'delegate',
    delegate: { kind: 'partner_local', id: 'counseling', quotaKey: 'counseling' }
  },
  {
    id: 'akrab_minta_maaf',
    category: 'akrab',
    label: 'Minta Maaf Tulus',
    visualTone: 'warm',
    iconKey: 'heart',
    minAge: 13,
    maxAge: 100,
    roles: ['partner'],
    locationMode: 'in_person',
    requiresLowRel: true,
    tasteTags: ['hangat', 'mendalam'],
    mode: 'delegate',
    delegate: { kind: 'partner_local', id: 'apologize', quotaKey: 'apologize' }
  },
  {
    id: 'akrab_rencana_anak',
    category: 'akrab',
    label: 'Bahas Rencana Anak',
    visualTone: 'warm',
    iconKey: 'heart',
    minAge: 18,
    maxAge: 100,
    roles: ['partner'],
    locationMode: 'in_person',
    marriedOnly: true,
    tasteTags: ['mendalam', 'hangat'],
    mode: 'delegate',
    delegate: { kind: 'partner_local', id: 'baby_talk', quotaKey: 'baby_talk' }
  },

  // =========================================================================
  // 3. CANDAAN (5 interaksi)
  // =========================================================================
  {
    id: 'candaan_tebak_tebakan',
    category: 'candaan',
    label: 'Lontar Tebak-Tebakan',
    visualTone: 'playful',
    iconKey: 'smile',
    minAge: 5,
    maxAge: 100,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['humoris', 'santai'],
    habitSignals: [],
    mode: 'instant',
    playerLine: 'Aku punya tebak-tebakan receh nih buat kamu, {name}. Siap dengar jawabannya?',
    reactions: {
      sangat_suka: [
        'Hahaha kok bisa kepikiran plesetan begitu! Gantian nih, aku punya satu yang lebih parah!',
        'Aduh receh banget tapi sukses bikin ketawa lepas. Lagi dong!'
      ],
      suka: [
        'Haha, lumayan juga tebak-tebakanmu, berhasil bikin senyum lebar.',
        'Bisa saja kamu memecah suasana dengan plesetan ringan.'
      ],
      biasa: [
        'Hehe, aku sudah pernah dengar itu sebelumnya sih.',
        'Lumayan, meski agak ketebak jawabannya.'
      ],
      kurang_suka: [
        'Duh, agak garing sih buat suasana sekarang.',
        'Serius itu jawabannya? Kurang masuk di aku.'
      ],
      benci: [
        'Berhenti bercanda receh ya, aku lagi tidak ada selera tertawa.',
        'Tolong simpan tebak-tebakanmu untuk lain waktu.'
      ]
    }
  },
  {
    id: 'candaan_kirim_meme',
    category: 'candaan',
    label: 'Kirim Meme Lucu',
    visualTone: 'playful',
    iconKey: 'phone',
    minAge: 10,
    maxAge: 100,
    targetMinAge: 10,
    roles: ['sibling', 'friend', 'crush', 'partner', 'colleague'],
    locationMode: 'any',
    requiresPhone: true,
    tasteTags: ['humoris', 'santai'],
    habitSignals: [],
    mode: 'instant',
    playerLine: 'Lihat gambar yang barusan kukirim, {name}. Persis sekali dengan harimu kan?',
    reactions: {
      sangat_suka: [
        'Hahaha persis seratus persen! Tunggu, aku kirim balik tiga gambar lain yang tidak kalah kocak.',
        'Selera humor kita memang selalu nyambung, sampai aku simpan gambarnya!'
      ],
      suka: [
        'Haha pas sekali menggambarkan minggu ini. Lumayan bikin ketawa.',
        'Ada-ada saja yang kamu temukan, makasih sudah kirim hiburan.'
      ],
      biasa: [
        'Hehe lumayan lucu.',
        'Oke juga sih gambarnya.'
      ],
      kurang_suka: [
        'Jujur aku kurang paham maksud leluconnya di mana.',
        'Maaf, lagi tidak sempat buka kiriman hiburan.'
      ],
      benci: [
        'Jangan kirim hal begitu saat aku lagi serius fokus.',
        'Menurutku lelucon ini kurang pantas dikirim.'
      ]
    }
  },
  {
    id: 'candaan_tirukan_gaya',
    category: 'candaan',
    label: 'Tirukan Gaya Lucu',
    visualTone: 'playful',
    iconKey: 'smile',
    minAge: 5,
    maxAge: 100,
    roles: ['sibling', 'friend', 'partner', 'child'],
    locationMode: 'in_person',
    tasteTags: ['humoris', 'kreatif'],
    habitSignals: [],
    mode: 'instant',
    playerLine: 'Coba lihat ekspresi dan gaya ini, {name}. Mirip tidak?',
    reactions: {
      sangat_suka: [
        'Hahaha persis sekali sampai perutku sakit ketawa! Ulangi sekali lagi dong!',
        'Bakat komedimu tidak main-main, suasana langsung ceria seketika.'
      ],
      suka: [
        'Haha ada-ada saja tingkahmu, sukses bikin ketawa geli.',
        'Spontan banget gayamu, bikin suasana langsung cair.'
      ],
      biasa: [
        'Hehe, lumayan mirip lah sedikit.',
        'Bisa saja kamu.'
      ],
      kurang_suka: [
        'Agak berlebihan kalau dilakukan di sini, malu dilihat orang.',
        'Sudah ah, jangan bertingkah aneh-aneh.'
      ],
      benci: [
        'Bisa bersikap sedikit lebih dewasa tidak? Memalukan sekali.',
        'Berhenti sekarang juga, tidak lucu sama sekali.'
      ]
    }
  },
  {
    id: 'candaan_cairkan_suasana',
    category: 'candaan',
    label: 'Cairkan Suasana Kaku',
    visualTone: 'playful',
    iconKey: 'smile',
    minAge: 10,
    maxAge: 100,
    roles: ['any'],
    locationMode: 'in_person',
    tasteTags: ['humoris', 'hangat'],
    habitSignals: ['peduli'],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Suasana di ruangan terasa agak kaku dan hening. Maaf ya, aku sendiri juga lagi agak tegang hari ini.',
      choices: [
        {
          id: 'cair_kisah_sendiri',
          label: 'Tenang, tadi pagi aku malah melakukan hal konyol sendiri...',
          tone: 'warm',
          deltaBonus: 3,
          trustBonus: 2,
          respectBonus: 1,
          statDelta: { kebahagiaan: 2, stres: -1 },
          habitSignal: 'peduli',
          reactions: {
            positive: 'Hahaha serius sampai begitu? Aduh, untung kamu cerita, tegangku langsung hilang!',
            neutral: 'Hehe, ada-ada saja. Suasana jadi lumayan lebih santai sekarang.',
            negative: 'Hmm, iya juga sih, tapi pikiranku masih belum bisa tenang.'
          }
        },
        {
          id: 'cair_komentar_ringan',
          label: 'Ngomong-ngomong, cuaca sore ini pas banget buat cari minuman hangat.',
          tone: 'calm',
          deltaBonus: 2,
          trustBonus: 1,
          respectBonus: 1,
          statDelta: { stres: -1 },
          habitSignal: null,
          reactions: {
            positive: 'Betul sekali! Kebetulan aku juga kepikiran hal yang sama, jadi enak ngobrolnya.',
            neutral: 'Iya, lumayan sejuk juga hari ini.',
            negative: 'Iya sih... maaf aku masih agak bingung mau bahas apa.'
          }
        },
        {
          id: 'cair_canda_berani',
          label: 'Kalau kita diam terus, nanti disangka lagi syuting film serius lho.',
          tone: 'playful',
          deltaBonus: 4,
          trustBonus: 0,
          respectBonus: -1,
          statDelta: { kebahagiaan: 2 },
          habitSignal: null,
          reactions: {
            positive: 'Hahaha kena banget celetukanmu! Oke deh, ayo kita ngobrol normal lagi.',
            neutral: 'Haha sempat kaget, tapi benar juga sih.',
            negative: 'Hmm, menurutku candaanmu kurang pas untuk suasana sekarang.'
          }
        }
      ]
    }
  },
  {
    id: 'candaan_ledek_akrab',
    category: 'candaan',
    label: 'Ledek Akrab',
    visualTone: 'playful',
    iconKey: 'smile',
    minAge: 12,
    maxAge: 90,
    targetMinAge: 10,
    roles: ['sibling', 'friend', 'partner', 'colleague'],
    locationMode: 'any',
    tasteTags: ['humoris', 'usil'],
    habitSignals: [],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Tunggu dulu, kenapa kamu senyum-senyum mencurigakan begitu? Mau meledek kebiasaanku lagi ya?',
      choices: [
        {
          id: 'ledek_halus',
          label: 'Sedikit saja kok, kebiasaan unikmu itu yang bikin kamu khas.',
          tone: 'playful',
          deltaBonus: 3,
          trustBonus: 1,
          respectBonus: 1,
          statDelta: { kebahagiaan: 2 },
          habitSignal: null,
          reactions: {
            positive: 'Haha dasar! Giliran kamu nanti kalau ketahuan kebiasaan anehmu ya!',
            neutral: 'Halah, bisa saja kamu cari alasan.',
            negative: 'Aku lagi agak sensitif hari ini, jangan diledek dulu ya.'
          }
        },
        {
          id: 'ledek_puji',
          label: 'Bercanda kok, aslinya justru aku kagum dengan ketelitianmu.',
          tone: 'warm',
          deltaBonus: 3,
          trustBonus: 2,
          respectBonus: 2,
          statDelta: { kebahagiaan: 2 },
          habitSignal: 'peduli',
          reactions: {
            positive: 'Tuh kan, habis diledek langsung dipuji biar tidak marah. Tapi makasih ya!',
            neutral: 'Untung diakhiri pujian, kalau tidak sudah kucubit tadi.',
            negative: 'Tidak usah banyak basa-basi habis menyindir begitu.'
          }
        },
        {
          id: 'ledek_tajam',
          label: 'Iya nih, soalnya kebiasaanmu itu paling gampang ditebak.',
          tone: 'mischief',
          deltaBonus: -2,
          trustBonus: -2,
          respectBonus: -2,
          statDelta: { kebahagiaan: 1 },
          habitSignal: 'cuek',
          reactions: {
            positive: 'Hahaha berani sekali ya kamu! Siap-siap aku balas dua kali lipat.',
            neutral: 'Ha ha... sudah ah, ganti topik lain saja.',
            negative: 'Menurutku candaanmu kali ini sudah melewati batas. Aku tidak suka.'
          }
        }
      ]
    }
  },

  // =========================================================================
  // 4. AKTIVITAS (7 interaksi: 5 inti + Masak Bareng di Rumah + Kunjungi Pasangan)
  // =========================================================================
  {
    id: 'aktivitas_jalan_santai',
    category: 'aktivitas',
    label: 'Jalan Santai Bersama',
    visualTone: 'active',
    iconKey: 'compass',
    minAge: 5,
    maxAge: 100,
    roles: ['any'],
    locationMode: 'in_person',
    tasteTags: ['aktif', 'luar_ruang'],
    habitSignals: ['peduli'],
    mode: 'instant',
    playerLine: 'Yuk jalan santai sebentar keliling taman, {name}. Biar cari udara segar.',
    reactions: {
      sangat_suka: [
        'Ayo! Udara sore dan jalan kaki bareng begini bikin pikiran langsung lega. Minggu depan lagi ya!',
        'Senang sekali diajak keluar sebentar, obrolan sambil jalan terasa lebih hangat.'
      ],
      suka: [
        'Boleh banget, lumayan melemaskan kaki sambil ngobrol santai.',
        'Enak juga jalan keliling lingkungan sore ini.'
      ],
      biasa: [
        'Sebentar saja ya, jangan terlalu jauh.',
        'Oke, aku temani keliling satu putaran.'
      ],
      kurang_suka: [
        'Aduh, lumayan panas dan cepat capek nih. Kita balik lebih awal saja ya.',
        'Sebenarnya aku lebih nyaman duduk santai di dalam ruangan.'
      ],
      benci: [
        'Kakiku sudah pegal dari pagi, jangan dipaksa jalan lagi.',
        'Aku putar balik duluan ya, tidak kuat jalan jauh.'
      ]
    }
  },
  {
    id: 'aktivitas_main_gim',
    category: 'aktivitas',
    label: 'Main Gim Bareng',
    visualTone: 'active',
    iconKey: 'compass',
    minAge: 6,
    maxAge: 75,
    roles: ['sibling', 'friend', 'crush', 'partner', 'child'],
    locationMode: 'any',
    requiresPhoneForLdr: true,
    tasteTags: ['santai', 'kreatif'],
    habitSignals: [],
    mode: 'instant',
    playerLine: 'Ayo satu tim main gim bareng, {name}! Kita incar kemenangan ronde ini.',
    reactions: {
      sangat_suka: [
        'Kompak banget kerja sama kita barusan! Menang telak, ayo tambah satu ronde lagi!',
        'Seru banget main bareng kamu, penat seharian langsung hilang.'
      ],
      suka: [
        'Asyik juga main santai beberapa ronde buat hiburan.',
        'Walau sempat kalah sekali tadi, tetap seru kok main bareng.'
      ],
      biasa: [
        'Oke, dua ronde singkat saja ya.',
        'Lumayan buat mengisi waktu luang.'
      ],
      kurang_suka: [
        'Permainan ini kurang cocok dengan seleraku sih.',
        'Aku agak bosan mainnya, nanti saja lagi ya.'
      ],
      benci: [
        'Kalah terus bikin tambah kesal saja! Aku berhenti main sekarang.',
        'Buang-buang waktu saja, lebih baik mengerjakan hal lain.'
      ]
    }
  },
  {
    id: 'aktivitas_masak_rumah',
    category: 'aktivitas',
    label: 'Masak Bareng di Rumah',
    visualTone: 'active',
    iconKey: 'compass',
    minAge: 10,
    maxAge: 100,
    targetMinAge: 10,
    roles: ['parent', 'sibling', 'partner', 'child', 'family'],
    locationMode: 'same_house_or_partner_in_person',
    tasteTags: ['hangat', 'kreatif'],
    habitSignals: ['berbakti', 'hemat'],
    mode: 'instant',
    playerLine: 'Yuk kita masak makanan favorit bareng di dapur, {name}. Lebih hemat dan hangat.',
    reactions: {
      sangat_suka: [
        'Harum banget masakan kita! Ternyata kita kompak sekali di dapur, hasilnya juga enak.',
        'Senang banget masak berdampingan begini, terasa jauh lebih akrab dan hemat.'
      ],
      suka: [
        'Masakan rumahan hasil kerja sama memang paling nikmat disantap hangat.',
        'Dapurnya juga cepat rapi karena kita bereskan bareng.'
      ],
      biasa: [
        'Lumayan lah rasanya untuk makan hari ini.',
        'Oke, aku bantu potong bahannya dulu.'
      ],
      kurang_suka: [
        'Lumayan repot juga ya membereskan dapur setelah masak besar.',
        'Agak gerah berdiri lama di dekat kompor.'
      ],
      benci: [
        'Bumbunya jadi keliru dan dapur malah berantakan! Lain kali pesan saja deh.',
        'Terlalu berisik di dapur, aku keluar dulu saja.'
      ]
    }
  },
  {
    id: 'aktivitas_olahraga',
    category: 'aktivitas',
    label: 'Olahraga Bareng',
    visualTone: 'active',
    iconKey: 'compass',
    minAge: 10,
    maxAge: 80,
    roles: ['friend', 'sibling', 'partner', 'colleague', 'child'],
    locationMode: 'in_person',
    tasteTags: ['aktif', 'luar_ruang'],
    habitSignals: ['disiplin'],
    mode: 'instant',
    playerLine: 'Siap berkeringat bareng hari ini, {name}? Ayo mulai pemanasan dulu.',
    reactions: {
      sangat_suka: [
        'Segar banget badanku! Staminamu oke juga, ayo jadwalkan latihan rutin bareng.',
        'Olahraga ada temannya begini jauh lebih semangat daripada sendirian!'
      ],
      suka: [
        'Lumayan capek tapi badan jadi jauh lebih enteng setelahnya.',
        'Sesi olahraga hari ini mantap, ayo minum air dingin dulu.'
      ],
      biasa: [
        'Kita ambil ritme santai saja ya.',
        'Cukup segini dulu buat hari ini.'
      ],
      kurang_suka: [
        'Napas langsung habis baru sepuluh menit. Olahraga begini agak terlalu berat buatku.',
        'Lain kali aku ikut jalan santai saja deh.'
      ],
      benci: [
        'Badanku pegal semua, jangan paksa aku olahraga berat seperti ini!',
        'Aku berhenti di sini saja, benar-benar tidak kuat.'
      ]
    }
  },
  {
    id: 'aktivitas_belajar_diskusi',
    category: 'aktivitas',
    label: 'Belajar dan Diskusi',
    visualTone: 'active',
    iconKey: 'compass',
    minAge: 7,
    maxAge: 90,
    roles: ['friend', 'sibling', 'crush', 'partner', 'child', 'colleague'],
    locationMode: 'in_person',
    tasteTags: ['mendalam', 'kreatif'],
    habitSignals: ['disiplin'],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Materinya ternyata lumayan padat nih. Menurutmu paling enak kita pakai gaya belajar yang bagaimana?',
      choices: [
        {
          id: 'belajar_saling_ajar',
          label: 'Kita saling jelaskan bagian yang paling kita kuasai.',
          tone: 'warm',
          deltaBonus: 3,
          trustBonus: 2,
          respectBonus: 3,
          statDelta: { kecerdasan: 2 },
          habitSignal: 'disiplin',
          reactions: {
            positive: 'Cara penjelasanmu gampang banget dicerna! Akhirnya aku paham bagian yang kemarin bikin pusing.',
            neutral: 'Bagus juga pembagiannya, catatan kita jadi cepat lengkap.',
            negative: 'Penjelasanmu agak terlalu cepat, aku malah tambah bingung.'
          }
        },
        {
          id: 'belajar_kuis_cepat',
          label: 'Ubah jadi sesi tanya jawab cepat biar tidak mengantuk.',
          tone: 'playful',
          deltaBonus: 3,
          trustBonus: 1,
          respectBonus: 2,
          statDelta: { kecerdasan: 1, kebahagiaan: 2 },
          habitSignal: null,
          reactions: {
            positive: 'Seru sekali! Belajar jadi terasa seperti permainan dan cepat nempel di kepala.',
            neutral: 'Beberapa soal sempat keliru, tapi lumayan menjaga fokus.',
            negative: 'Aku malah gugup kalau ditekan menjawab cepat seperti sedang ujian.'
          }
        },
        {
          id: 'belajar_tenang',
          label: 'Baca tenang masing-masing dulu, lalu rangkum di akhir.',
          tone: 'calm',
          deltaBonus: 2,
          trustBonus: 1,
          respectBonus: 3,
          statDelta: { kecerdasan: 2, stres: -1 },
          habitSignal: 'mandiri',
          reactions: {
            positive: 'Suka sekali suasana belajar tertib dan tenang seperti ini. Rangkumannya jadi rapi.',
            neutral: 'Sesi selesai tepat waktu dengan hasil yang cukup jelas.',
            negative: 'Suasananya terlalu hening, aku malah jadi mengantuk.'
          }
        }
      ]
    }
  },
  {
    id: 'aktivitas_akhir_pekan',
    category: 'aktivitas',
    label: 'Jalan Akhir Pekan',
    visualTone: 'active',
    iconKey: 'compass',
    moneyCost: 150000,
    minAge: 13,
    maxAge: 95,
    roles: ['parent', 'sibling', 'friend', 'partner', 'child', 'family'],
    locationMode: 'in_person',
    tasteTags: ['luar_ruang', 'aktif'],
    habitSignals: ['peduli'],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Akhir pekan ini akhirnya kita sama-sama luang! Kamu ada ide mau mengarahkan perjalanan ke mana?',
      choices: [
        {
          id: 'libur_alam',
          label: 'Cari udara sejuk ke perbukitan atau tepi pantai.',
          tone: 'active',
          deltaBonus: 4,
          trustBonus: 2,
          respectBonus: 1,
          statDelta: { kebahagiaan: 4, stres: -4 },
          habitSignal: null,
          reactions: {
            positive: 'Pemandangan alam begini benar-benar bikin pikiran segar kembali! Terima kasih sudah mengajak.',
            neutral: 'Perjalanannya cukup jauh, tapi suasana sorenya sepadan.',
            negative: 'Jalanan macet dan cuaca terlalu terik, jadi lebih terasa capek di jalan.'
          }
        },
        {
          id: 'libur_kuliner',
          label: 'Berburu kuliner khas di sudut kota.',
          tone: 'warm',
          deltaBonus: 4,
          trustBonus: 2,
          respectBonus: 1,
          statDelta: { kebahagiaan: 4, stres: -2 },
          habitSignal: null,
          reactions: {
            positive: 'Pilihan tempat makanmu tidak pernah gagal! Perut kenyang, hati ikut senang.',
            neutral: 'Lumayan enak makanannya buat melepas penat akhir pekan.',
            negative: 'Antreannya kepanjangan, suasana hatiku sempat turun karena kelaparan.'
          }
        },
        {
          id: 'libur_pameran',
          label: 'Kunjungi museum atau pameran seni lokal.',
          tone: 'calm',
          deltaBonus: 3,
          trustBonus: 2,
          respectBonus: 3,
          statDelta: { kecerdasan: 2, kebahagiaan: 2 },
          habitSignal: 'mandiri',
          reactions: {
            positive: 'Karya-karyanya memukau banget! Senang bisa bertukar pandangan panjang bersamamu di sini.',
            neutral: 'Kunjungan yang tenang dan menambah wawasan baru.',
            negative: 'Tempatnya agak terlalu sepi dan kurang sesuai ekspektasiku.'
          }
        }
      ]
    }
  },
  // Aksi LDR lama dilebur ke Aktivitas
  {
    id: 'aktivitas_kunjungi_pasangan',
    category: 'aktivitas',
    label: 'Kunjungi Pasangan',
    visualTone: 'active',
    iconKey: 'compass',
    minAge: 15,
    maxAge: 100,
    roles: ['partner'],
    locationMode: 'ldr',
    tasteTags: ['romantis', 'aktif'],
    mode: 'delegate',
    delegate: { kind: 'picker', picker: 'partner_reunion_modal', quotaKey: 'ldr_visit' }
  },

  // =========================================================================
  // 5. BERBAGI (9 interaksi: 5 inti + Beri Uang + Minta Uang Saku + Nabung + Paket Perhatian)
  // =========================================================================
  {
    id: 'berbagi_traktir_jajan',
    category: 'berbagi',
    label: 'Traktir Jajan',
    visualTone: 'gift',
    iconKey: 'gift',
    moneyCost: 35000,
    minAge: 8,
    maxAge: 100,
    roles: ['any'],
    locationMode: 'in_person',
    tasteTags: ['materi', 'santai'],
    habitSignals: ['peduli'],
    mode: 'instant',
    playerLine: 'Biar aku yang bayar jajan dan minuman kita hari ini ya, {name}.',
    reactions: {
      sangat_suka: [
        'Wah serius? Terima kasih banyak, ini memang jajanan favoritku sejak lama!',
        'Baik banget kamu! Lain kali gantian aku yang traktir ya.'
      ],
      suka: [
        'Terima kasih traktirannya, perhatian kecil begini selalu bikin senang.',
        'Asyik, makasih banyak ya sudah mentraktir.'
      ],
      biasa: [
        'Wah tidak usah repot-repot sebenarnya, tapi terima kasih ya.',
        'Makasih, lain kali kita bayar masing-masing saja.'
      ],
      kurang_suka: [
        'Sungkan ah ditraktir terus, simpan saja uangmu.',
        'Aku lagi mengurangi jajan, jadi cuma cicip sedikit ya.'
      ],
      benci: [
        'Tidak perlu, aku tidak suka merasa berutang budi pada siapa pun.',
        'Tolong jangan paksa aku menerima traktiranmu.'
      ]
    }
  },
  {
    id: 'berbagi_bantu_urusan',
    category: 'berbagi',
    label: 'Bantu Urusan Harian',
    visualTone: 'gift',
    iconKey: 'gift',
    minAge: 8,
    maxAge: 100,
    roles: ['parent', 'sibling', 'partner', 'colleague', 'friend', 'family'],
    locationMode: 'in_person',
    tasteTags: ['hangat', 'aktif'],
    habitSignals: ['peduli', 'berbakti'],
    mode: 'instant',
    playerLine: 'Sini biar aku bantu membereskan sebagian urusanmu hari ini, {name}.',
    reactions: {
      sangat_suka: [
        'Terbantu banget! Pekerjaan berat ini jadi selesai dua kali lebih cepat berkat kamu.',
        'Terima kasih inisiatifnya tanpa perlu kuminta dulu. Aku benar-benar menghargainya.'
      ],
      suka: [
        'Makasih ya sudah turun tangan membantu, lega rasanya.',
        'Kerja bareng memang jauh lebih ringan.'
      ],
      biasa: [
        'Terima kasih ya, sudah beres sekarang.',
        'Oke, makasih bantuannya.'
      ],
      kurang_suka: [
        'Sebenarnya aku punya cara susunan sendiri, tapi terima kasih sudah berniat baik.',
        'Tidak usah repot, aku bisa mengerjakannya sendiri kok.'
      ],
      benci: [
        'Aduh malah jadi berantakan susunannya! Biar aku kerjakan sendiri saja lain kali.',
        'Tolong jangan sentuh pekerjaanku tanpa tanya dulu.'
      ]
    }
  },
  {
    id: 'berbagi_kirim_paket',
    category: 'berbagi',
    label: 'Kirim Paket Kejutan',
    visualTone: 'gift',
    iconKey: 'gift',
    moneyCost: 120000,
    minAge: 15,
    maxAge: 100,
    targetMinAge: 13,
    roles: ['parent', 'sibling', 'friend', 'colleague', 'child', 'family'],
    locationMode: 'ldr',
    tasteTags: ['materi', 'hangat'],
    habitSignals: ['peduli'],
    mode: 'instant',
    playerLine: 'Aku kirim paket kejutan kecil ke alamatmu ya, {name}. Semoga suka isinya.',
    reactions: {
      sangat_suka: [
        'Barusan paketnya sampai! Terharu banget masih selalu diingat walaupun kita jauh.',
        'Kejutan paling manis minggu ini! Terima kasih banyak ya!'
      ],
      suka: [
        'Paketnya sudah kuterima dengan aman. Makasih banyak perhatiannya!',
        'Senang sekali dapat kiriman kejutan dari jauh.'
      ],
      biasa: [
        'Paket sudah sampai, terima kasih ya.',
        'Sudah kuterima dan kusimpan rapi.'
      ],
      kurang_suka: [
        'Tidak usah boros-boros kirim paket segala, ongkirnya kan lumayan.',
        'Terima kasih, meski isinya belum terlalu terpakai sekarang.'
      ],
      benci: [
        'Tolong jangan kirim barang lagi, aku malah merasa terbebani.',
        'Tidak perlu mengirim apa-apa dari jauh.'
      ]
    }
  },
  {
    id: 'berbagi_hadiah_pilihan',
    category: 'berbagi',
    label: 'Beri Hadiah Pilihan',
    visualTone: 'gift',
    iconKey: 'gift',
    moneyCost: 100000,
    minAge: 12,
    maxAge: 100,
    roles: ['any'],
    locationMode: 'in_person',
    tasteTags: ['materi', 'kreatif'],
    habitSignals: ['peduli'],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Eh, kamu bawa bingkisan kecil di tanganmu? Itu buat aku? Hadiah apa yang kamu siapkan?',
      choices: [
        {
          id: 'hadiah_berguna',
          label: 'Barang praktis yang memang kamu butuhkan setiap hari.',
          tone: 'calm',
          deltaBonus: 3,
          trustBonus: 2,
          respectBonus: 3,
          statDelta: { kebahagiaan: 1 },
          habitSignal: 'hemat',
          reactions: {
            positive: 'Kok kamu tahu aku sedang butuh barang ini! Tepat sasaran sekali, makasih ya.',
            neutral: 'Berguna sekali, pasti akan langsung kupakai.',
            negative: 'Sebenarnya aku sudah punya yang serupa di rumah, tapi makasih ya.'
          }
        },
        {
          id: 'hadiah_personal',
          label: 'Sesuatu yang personal disertai catatan tulisan tanganku.',
          tone: 'warm',
          deltaBonus: 4,
          trustBonus: 3,
          respectBonus: 1,
          statDelta: { kebahagiaan: 2 },
          habitSignal: 'peduli',
          reactions: {
            positive: 'Catatannya menyentuh sekali. Akan kusimpan baik-baik di tempat paling spesial.',
            neutral: 'Manis sekali niatmu menulis langsung begini, terima kasih.',
            negative: 'Agak canggung rasanya menerima hadiah yang terlalu emosional.'
          }
        },
        {
          id: 'hadiah_mewah',
          label: 'Barang bermerek yang kelihatan berkelas.',
          tone: 'gift',
          deltaBonus: 2,
          trustBonus: 0,
          respectBonus: 1,
          statDelta: { kebahagiaan: 1 },
          habitSignal: 'boros',
          reactions: {
            positive: 'Wah kemasannya saja sudah mewah sekali! Seleramu berkelas banget.',
            neutral: 'Terima kasih banyak, kamu pasti keluar uang lumayan buat ini.',
            negative: 'Lain kali jangan menghamburkan uang demi barang bermerek ya.'
          }
        }
      ]
    }
  },
  {
    id: 'berbagi_doa_bersama',
    category: 'berbagi',
    label: 'Ajak Doa Bersama',
    visualTone: 'gift',
    iconKey: 'heart',
    minAge: 6,
    maxAge: 100,
    roles: ['parent', 'sibling', 'partner', 'child', 'friend', 'family'],
    locationMode: 'any',
    tasteTags: ['religius', 'hangat'],
    habitSignals: ['berbakti'],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Suasana lagi tenang begini, bagus juga kalau kita sejenak bersyukur dan saling mendoakan. Apa yang ingin kamu sampaikan?',
      choices: [
        {
          id: 'doa_keluarga',
          label: 'Semoga kita selalu diberi kesehatan dan ketenangan hati.',
          tone: 'warm',
          deltaBonus: 3,
          trustBonus: 3,
          respectBonus: 3,
          statDelta: { kebahagiaan: 2, stres: -3 },
          habitSignal: 'berbakti',
          reactions: {
            positive: 'Amin, terima kasih doanya yang tulus. Hati rasanya langsung adem sekali.',
            neutral: 'Amin, semoga doa baik itu kembali juga kepadamu.',
            negative: 'Terima kasih, meski aku lagi kurang terbiasa dengan momen formal begini.'
          }
        },
        {
          id: 'doa_syukur',
          label: 'Aku bersyukur sekali punya kehadiranmu di hidupku.',
          tone: 'calm',
          deltaBonus: 4,
          trustBonus: 2,
          respectBonus: 2,
          statDelta: { kebahagiaan: 3, stres: -2 },
          habitSignal: 'peduli',
          reactions: {
            positive: 'Ucapanmu bikin mataku berkaca-kaca. Aku juga sangat bersyukur mengenalmu.',
            neutral: 'Terima kasih ya, aku juga mendoakan yang terbaik buatmu.',
            negative: 'Hehe makasih ya, ayo bahas hal lain saja.'
          }
        },
        {
          id: 'doa_singkat',
          label: 'Cukup doa singkat dalam hati agar semua urusanmu dimudahkan.',
          tone: 'calm',
          deltaBonus: 2,
          trustBonus: 1,
          respectBonus: 2,
          statDelta: { stres: -2 },
          habitSignal: null,
          reactions: {
            positive: 'Sederhana, tulus, dan tidak menggurui. Terima kasih banyak ya.',
            neutral: 'Terima kasih atas doanya.',
            negative: 'Oke, terima kasih.'
          }
        }
      ]
    }
  },
  // Aksi lama dilebur ke Berbagi
  {
    id: 'berbagi_beri_uang',
    category: 'berbagi',
    label: 'Beri Uang',
    visualTone: 'gift',
    iconKey: 'gift',
    minAge: 12,
    maxAge: 100,
    targetMinAge: 6,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['materi', 'hangat'],
    mode: 'delegate',
    delegate: { kind: 'picker', picker: 'give_money_picker' }
  },
  {
    id: 'berbagi_minta_uang_saku',
    category: 'berbagi',
    label: 'Minta Uang Saku',
    visualTone: 'gift',
    iconKey: 'gift',
    minAge: 7,
    maxAge: 100,
    roles: ['parent'],
    locationMode: 'any',
    tasteTags: ['hangat'],
    mode: 'delegate',
    delegate: { kind: 'role', id: 'ask_money' }
  },
  {
    id: 'berbagi_nabung_bersama',
    category: 'berbagi',
    label: 'Nabung Target Bersama',
    visualTone: 'gift',
    iconKey: 'gift',
    minAge: 15,
    maxAge: 100,
    roles: ['partner'],
    locationMode: 'any',
    tasteTags: ['materi', 'mendalam'],
    mode: 'delegate',
    delegate: { kind: 'picker', picker: 'partner_joint_save_modal', quotaKey: 'joint_save' }
  },
  {
    id: 'berbagi_paket_perhatian_ldr',
    category: 'berbagi',
    label: 'Kirim Paket Perhatian',
    visualTone: 'gift',
    iconKey: 'gift',
    minAge: 15,
    maxAge: 100,
    roles: ['partner'],
    locationMode: 'ldr',
    tasteTags: ['materi', 'romantis'],
    mode: 'delegate',
    delegate: { kind: 'picker', picker: 'partner_care_picker', quotaKey: 'care_package' }
  },

  // =========================================================================
  // 6. ROMANTIS (11 interaksi: 4 lama + 4 baru + Kencan Spesial + Hari Jadi + Ulang Tahun)
  // =========================================================================
  {
    id: 'romantis_rayuan_manis',
    category: 'romantis',
    label: 'Kirim Rayuan Manis',
    visualTone: 'romantic',
    iconKey: 'spark',
    minAge: 13,
    maxAge: 100,
    roles: ['crush', 'partner'],
    locationMode: 'any',
    tasteTags: ['romantis', 'humoris'],
    habitSignals: [],
    mode: 'instant',
    playerLine: 'Kalau disuruh pilih hal terbaik minggu ini, tetap saja ngobrol sama kamu, {name}.',
    reactions: {
      sangat_suka: [
        'Bisa saja bikin aku senyum-senyum sendiri begini! Kamu juga selalu jadi bagian terbaik hariku.',
        'Aduh pipiku langsung hangat mendengarnya. Jangan berhenti manis begini ya.'
      ],
      suka: [
        'Haha gombal banget, tapi jujur aku senang dengarnya.',
        'Lumayan berhasil bikin hariku jauh lebih berwarna.'
      ],
      biasa: [
        'Kalimatmu klasik banget deh, tapi makasih ya.',
        'Hehe bisa saja kamu.'
      ],
      kurang_suka: [
        'Agak terdengar dibuat-buat sih kalimatnya.',
        'Hmm, aku lebih suka obrolan biasa saja.'
      ],
      benci: [
        'Tolong bicara normal saja tanpa rayuan murahan begini.',
        'Aduh, suasana hatiku malah turun mendengarnya.'
      ]
    }
  },
  {
    id: 'romantis_gandeng_tangan',
    category: 'romantis',
    label: 'Gandeng Tangan Hangat',
    visualTone: 'romantic',
    iconKey: 'spark',
    minAge: 13,
    maxAge: 100,
    roles: ['crush', 'partner'],
    locationMode: 'in_person',
    tasteTags: ['romantis', 'hangat'],
    habitSignals: ['peduli'],
    mode: 'instant',
    playerLine: 'Sini tanganmu, {name}. Biar kita jalan beriringan lebih pelan.',
    reactions: {
      sangat_suka: [
        'Hangat banget genggamanmu. Rasanya tenang sekali berjalan di sebelahmu begini.',
        'Aku juga dari tadi ingin menggandeng tanganmu duluan.'
      ],
      suka: [
        'Nyaman sekali jalan pelan-pelan begini bersamamu.',
        'Tanganmu hangat, bikin langkah kita makin santai.'
      ],
      biasa: [
        'Sebentar saja ya, di depan agak ramai orang.',
        'Iya, jalan pelan-pelan saja.'
      ],
      kurang_suka: [
        'Agak malu dilihat orang sekitar, kita jalan biasa saja dulu ya.',
        'Maaf, aku belum terlalu nyaman gandengan sekarang.'
      ],
      benci: [
        'Tolong jaga jarak dulu ya, aku tidak nyaman.',
        'Jangan langsung pegang begitu tanpa izin.'
      ]
    }
  },
  {
    id: 'romantis_kejutan_manis',
    category: 'romantis',
    label: 'Beri Kejutan Manis',
    visualTone: 'romantic',
    iconKey: 'spark',
    moneyCost: 60000,
    minAge: 13,
    maxAge: 100,
    roles: ['crush', 'partner'],
    locationMode: 'in_person',
    tasteTags: ['romantis', 'materi', 'hangat'],
    habitSignals: ['peduli'],
    mode: 'instant',
    playerLine: 'Tutup mata sebentar ya, {name}. Aku bawa kejutan kecil kesukaanmu.',
    reactions: {
      sangat_suka: [
        'Astaga, kamu masih ingat aku pernah bilang suka ini! Manis banget sih kamu!',
        'Kejutan kecil begini justru yang paling bikin hatiku meleleh.'
      ],
      suka: [
        'Wah terima kasih banyak! Senang banget dikasih kejutan tak terduga.',
        'Manis sekali perhatianmu hari ini.'
      ],
      biasa: [
        'Wah makasih ya, repot-repot segala.',
        'Lucu juga kejutannya, terima kasih.'
      ],
      kurang_suka: [
        'Tidak usah sering-sering keluar uang buat kejutan begini ya.',
        'Aku agak kurang suka diberi kejutan mendadak.'
      ],
      benci: [
        'Tolong jangan lakukan ini lagi, aku malah merasa tidak enak.',
        'Seleranya kurang cocok, lain kali tidak usah ya.'
      ]
    }
  },
  {
    id: 'romantis_foto_estetik',
    category: 'romantis',
    label: 'Foto Berdua Estetik',
    visualTone: 'romantic',
    iconKey: 'phone',
    minAge: 13,
    maxAge: 100,
    roles: ['crush', 'partner'],
    locationMode: 'in_person',
    requiresPhone: true,
    tasteTags: ['romantis', 'kreatif'],
    habitSignals: [],
    mode: 'instant',
    playerLine: 'Cahayanya lagi bagus banget di sini, {name}. Ayo foto berdua buat kenangan!',
    reactions: {
      sangat_suka: [
        'Hasil fotonya keren banget! Langsung kirim ke aku ya, mau kujadikan foto utama!',
        'Suka banget momen ini terabadikan rapi. Ayo ambil satu pose candid lagi!'
      ],
      suka: [
        'Bagus juga hasilnya, ekspresi kita kelihatan natural banget.',
        'Lumayan buat tambahan koleksi kenangan kita berdua.'
      ],
      biasa: [
        'Oke, satu kali jepret saja ya.',
        'Lumayan lah hasilnya.'
      ],
      kurang_suka: [
        'Aku lagi kurang percaya diri difoto hari ini, jangan banyak-banyak ya.',
        'Agak canggung pose di depan kamera.'
      ],
      benci: [
        'Aku paling tidak suka difoto dadakan. Tolong hapus saja ya.',
        'Tidak mau ah, simpan ponselmu dulu.'
      ]
    }
  },
  {
    id: 'romantis_jalan_malam',
    category: 'romantis',
    label: 'Jalan Malam Berdua',
    visualTone: 'romantic',
    iconKey: 'spark',
    minAge: 14,
    maxAge: 100,
    roles: ['crush', 'partner'],
    locationMode: 'in_person',
    tasteTags: ['romantis', 'luar_ruang', 'santai'],
    habitSignals: [],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Lampu kota malam ini kelihatan tenang sekali. Kita sudah di luar berdua, paling enak menghabiskan malam ke mana?',
      choices: [
        {
          id: 'malam_jajan',
          label: 'Jalan kaki santai sambil cari jajanan hangat pinggir jalan.',
          tone: 'warm',
          deltaBonus: 4,
          trustBonus: 2,
          respectBonus: 1,
          statDelta: { kebahagiaan: 4, stres: -3 },
          habitSignal: 'hemat',
          reactions: {
            positive: 'Sederhana tapi paling berkesan! Jajanan hangat dan obrolan malam sama kamu tidak ada lawannya.',
            neutral: 'Asyik juga jajan malam begini, udaranya pas.',
            negative: 'Lumayan berangin di luar, habis jajan kita cepat pulang saja ya.'
          }
        },
        {
          id: 'malam_taman',
          label: 'Duduk tenang di bangku taman sambil melihat langit malam.',
          tone: 'romantic',
          deltaBonus: 4,
          trustBonus: 3,
          respectBonus: 1,
          statDelta: { kebahagiaan: 3, stres: -4 },
          habitSignal: 'peduli',
          reactions: {
            positive: 'Tenang banget suasananya. Rasanya waktu berjalan lebih pelan kalau duduk di sebelahmu.',
            neutral: 'Nyaman juga duduk sebentar menikmati angin malam.',
            negative: 'Agak terlalu sepi di sini, aku kurang nyaman duduk lama-lama.'
          }
        },
        {
          id: 'malam_keliling',
          label: 'Keliling jalan utama kota sambil putar lagu favorit kita.',
          tone: 'playful',
          deltaBonus: 3,
          trustBonus: 1,
          respectBonus: 1,
          statDelta: { kebahagiaan: 4, stres: -2 },
          habitSignal: null,
          reactions: {
            positive: 'Lagu kesukaan kita dan lampu jalanan malam ini bikin suasana terasa seperti adegan film!',
            neutral: 'Seru juga keliling kota sebentar malam ini.',
            negative: 'Jalanannya agak macet, jadi kurang terasa santainya.'
          }
        }
      ]
    }
  },
  {
    id: 'romantis_makan_malam',
    category: 'romantis',
    label: 'Kencan Makan Malam',
    visualTone: 'romantic',
    iconKey: 'spark',
    moneyCost: 200000,
    minAge: 15,
    maxAge: 100,
    roles: ['crush', 'partner'],
    locationMode: 'in_person',
    tasteTags: ['romantis', 'materi'],
    habitSignals: [],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Suasana meja makan malam ini hangat sekali. Terima kasih sudah menyiapkan waktu khusus buat kita berdua. Malam ini kita nikmati bagaimana?',
      choices: [
        {
          id: 'kencan_mendalam',
          label: 'Matikan ponsel dan fokus bicara dari hati ke hati.',
          tone: 'warm',
          deltaBonus: 5,
          trustBonus: 4,
          respectBonus: 3,
          statDelta: { kebahagiaan: 4, stres: -3 },
          habitSignal: 'peduli',
          reactions: {
            positive: 'Malam ini terasa sangat berarti. Aku benar-benar merasa jadi prioritasmu tanpa gangguan apa pun.',
            neutral: 'Obrolannya hangat sekali sampai hidangan penutup habis.',
            negative: 'Beberapa topik sempat agak terlalu berat untuk suasana makan malam.'
          }
        },
        {
          id: 'kencan_ringan',
          label: 'Coba menu unik dan nikmati tawa bersama.',
          tone: 'playful',
          deltaBonus: 4,
          trustBonus: 2,
          respectBonus: 1,
          statDelta: { kebahagiaan: 5, stres: -2 },
          habitSignal: null,
          reactions: {
            positive: 'Makanannya enak dan kita tidak berhenti tertawa! Salah satu malam terbaikku.',
            neutral: 'Menunya menarik dan suasana kencannya berjalan mulus.',
            negative: 'Rasa menunya kurang cocok di lidahku, jadi cuma makan sedikit.'
          }
        },
        {
          id: 'kencan_masa_depan',
          label: 'Bahas harapan kita untuk langkah hubungan selanjutnya.',
          tone: 'romantic',
          deltaBonus: 4,
          trustBonus: 3,
          respectBonus: 3,
          statDelta: { kebahagiaan: 3 },
          habitSignal: 'jujur',
          reactions: {
            positive: 'Melihat keseriusanmu membuat hatiku semakin yakin menjalani hubungan ini.',
            neutral: 'Bagus juga kita menyamakan harapan pelan-pelan.',
            negative: 'Pembahasannya terasa sedikit terlalu cepat, aku butuh waktu memikirkannya.'
          }
        }
      ]
    }
  },
  {
    id: 'romantis_ungkap_rindu',
    category: 'romantis',
    label: 'Ungkapkan Rasa Rindu',
    visualTone: 'romantic',
    iconKey: 'spark',
    minAge: 13,
    maxAge: 100,
    roles: ['crush', 'partner'],
    locationMode: 'any',
    tasteTags: ['romantis', 'mendalam'],
    habitSignals: ['jujur'],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Tumben suaramu terdengar agak lembut sekali hari ini. Lagi ada sesuatu yang ingin kamu katakan ke aku?',
      choices: [
        {
          id: 'rindu_tulus',
          label: 'Aku benar-benar rindu caramu bikin hariku terasa tenang.',
          tone: 'warm',
          deltaBonus: 4,
          trustBonus: 3,
          respectBonus: 2,
          statDelta: { kebahagiaan: 3 },
          habitSignal: 'jujur',
          reactions: {
            positive: 'Jujur, aku juga merasakan hal yang persis sama dari kemarin. Terima kasih sudah jujur.',
            neutral: 'Manis sekali ucapanmu, aku senang mendengarnya.',
            negative: 'Terima kasih ya... maaf aku sedang agak sulit menanggapi secara emosional.'
          }
        },
        {
          id: 'rindu_rencana',
          label: 'Aku kangen, ayo tentukan jadwal pasti kapan kita ketemu lagi.',
          tone: 'active',
          deltaBonus: 4,
          trustBonus: 4,
          respectBonus: 3,
          statDelta: { kebahagiaan: 2, stres: -2 },
          habitSignal: 'disiplin',
          reactions: {
            positive: 'Kepastian jadwal darimu langsung bikin tenang! Aku sudah mulai menghitung hari nih.',
            neutral: 'Ayo, nanti aku sesuaikan jadwalku dengan waktumu.',
            negative: 'Jadwalku masih terlalu padat untuk janji pasti sekarang.'
          }
        },
        {
          id: 'rindu_puisi',
          label: 'Aku tulis beberapa baris kalimat singkat tentang rinduku padamu.',
          tone: 'romantic',
          deltaBonus: 3,
          trustBonus: 2,
          respectBonus: 1,
          statDelta: { kebahagiaan: 2 },
          habitSignal: null,
          reactions: {
            positive: 'Indah sekali rangkaian katamu! Aku simpan baik-baik biar bisa kubaca ulang.',
            neutral: 'Romantis juga ternyata sisi puitismu.',
            negative: 'Bahasanya agak terlalu berbelit sih, aku lebih suka ucapan langsung.'
          }
        }
      ]
    }
  },
  {
    id: 'romantis_rencana_masa_depan',
    category: 'romantis',
    label: 'Rencana Masa Depan',
    visualTone: 'romantic',
    iconKey: 'spark',
    minAge: 16,
    maxAge: 100,
    roles: ['partner'],
    locationMode: 'any',
    tasteTags: ['romantis', 'mendalam'],
    habitSignals: ['disiplin'],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Kita sudah cukup lama bersama. Kalau kamu membayangkan tiga sampai lima tahun lagi, seperti apa gambaran kita menurutmu?',
      choices: [
        {
          id: 'masa_depan_stabil',
          label: 'Kita bangun karier dan tabungan stabil dulu, lalu melangkah lebih serius.',
          tone: 'calm',
          deltaBonus: 4,
          trustBonus: 4,
          respectBonus: 4,
          statDelta: { stres: -2 },
          habitSignal: 'disiplin',
          reactions: {
            positive: 'Pemikiranmu dewasa sekali. Aku merasa aman karena kita punya fondasi yang jelas.',
            neutral: 'Langkah yang masuk akal, ayo kita saling dukung mengejar target masing-masing.',
            negative: 'Terdengar agak kaku sih, semoga kita tidak lupa menikmati prosesnya.'
          }
        },
        {
          id: 'masa_depan_rumah',
          label: 'Aku membayangkan rumah sederhana yang hangat tempat kita pulang setiap hari.',
          tone: 'warm',
          deltaBonus: 5,
          trustBonus: 3,
          respectBonus: 2,
          statDelta: { kebahagiaan: 4, stres: -2 },
          habitSignal: 'peduli',
          reactions: {
            positive: 'Gambaran yang hangat banget. Aku juga tidak butuh yang berlebihan, asal bersama kamu.',
            neutral: 'Manis sekali impianmu, semoga pelan-pelan bisa terwujud.',
            negative: 'Semoga saja nanti kondisi kita benar-benar memungkinkan ya.'
          }
        },
        {
          id: 'masa_depan_petualangan',
          label: 'Kita jelajahi banyak kota baru dan tumbuh tanpa takut perubahan.',
          tone: 'active',
          deltaBonus: 3,
          trustBonus: 2,
          respectBonus: 2,
          statDelta: { kebahagiaan: 3 },
          habitSignal: 'mandiri',
          reactions: {
            positive: 'Semangatmu menular banget! Seru sekali membayangkan bertumbuh dan bertualang bersamamu.',
            neutral: 'Menarik juga idenya, selama kita tetap saling menjaga komitmen.',
            negative: 'Aku sebenarnya lebih suka hidup menetap yang stabil daripada sering berpindah.'
          }
        }
      ]
    }
  },
  {
    id: 'romantis_ulang_tahun',
    category: 'romantis',
    label: 'Rayakan Ulang Tahun',
    visualTone: 'romantic',
    iconKey: 'spark',
    moneyCost: 120000,
    minAge: 13,
    maxAge: 100,
    roles: ['partner'],
    locationMode: 'in_person',
    tasteTags: ['romantis', 'hangat', 'materi'],
    habitSignals: ['peduli'],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Kamu benar-benar menyiapkan perayaan ulang tahun khusus buat kita! Kejutan apa yang kamu siapkan?',
      choices: [
        {
          id: 'ultah_kue',
          label: 'Bawa kue kecil dengan lilin dan ucapan doa tulus.',
          tone: 'warm',
          deltaBonus: 5,
          trustBonus: 3,
          respectBonus: 2,
          statDelta: { kebahagiaan: 5, stres: -2 },
          habitSignal: 'peduli',
          reactions: {
            positive: 'Sederhana tapi paling menyentuh! Terima kasih sudah selalu mengingat hari spesialku.',
            neutral: 'Kuenya enak dan ucapannya manis sekali. Makasih ya.',
            negative: 'Terima kasih ya, meski aku sebenarnya kurang suka perayaan meriah.'
          }
        },
        {
          id: 'ultah_album',
          label: 'Buat kolase kenangan perjalanan kita berdua.',
          tone: 'romantic',
          deltaBonus: 5,
          trustBonus: 4,
          respectBonus: 2,
          statDelta: { kebahagiaan: 5 },
          habitSignal: 'peduli',
          reactions: {
            positive: 'Mataku langsung berkaca-kaca melihat semua kenangan kita tersusun rapi begini!',
            neutral: 'Kreatif sekali usahamu mengumpulkan foto-foto lama kita.',
            negative: 'Usahamu manis, cuma aku agak malu lihat foto lamaku sendiri.'
          }
        },
        {
          id: 'ultah_makan',
          label: 'Ajak makan menu favorit sepuasnya malam ini.',
          tone: 'playful',
          deltaBonus: 4,
          trustBonus: 2,
          respectBonus: 1,
          statDelta: { kebahagiaan: 4, stres: -2 },
          habitSignal: null,
          reactions: {
            positive: 'Ini baru perayaan terbaik! Kamu hafal betul semua makanan kesukaanku.',
            neutral: 'Senang sekali bisa makan enak bareng di hari spesial.',
            negative: 'Makanannya lumayan banyak, agak kekenyangan jadinya.'
          }
        }
      ]
    }
  },
  // Aksi pasangan lama dilebur ke Romantis
  {
    id: 'romantis_kencan_spesial',
    category: 'romantis',
    label: 'Kencan Spesial',
    visualTone: 'romantic',
    iconKey: 'spark',
    minAge: 13,
    maxAge: 100,
    roles: ['partner'],
    locationMode: 'in_person',
    tasteTags: ['romantis', 'materi'],
    mode: 'delegate',
    delegate: { kind: 'picker', picker: 'partner_date_picker', quotaKey: 'date_night' }
  },
  {
    id: 'romantis_hari_jadi',
    category: 'romantis',
    label: 'Rayakan Hari Jadi',
    visualTone: 'romantic',
    iconKey: 'spark',
    minAge: 13,
    maxAge: 100,
    roles: ['partner'],
    locationMode: 'in_person',
    tasteTags: ['romantis', 'hangat'],
    mode: 'delegate',
    delegate: { kind: 'partner_local', id: 'anniversary', quotaKey: 'anniversary' }
  },

  // =========================================================================
  // 7. INTIM — KHUSUS DEWASA 18+ (9 aksi: Pacar, Tunangan, Menikah, Selingkuhan)
  // =========================================================================
  {
    id: 'intim_goda_chat',
    category: 'intim',
    label: 'Goda Lewat Chat',
    visualTone: 'intimate',
    iconKey: 'flame',
    minAge: 18,
    maxAge: 100,
    roles: ['intimate_partner'],
    locationMode: 'any',
    requiresPhone: true,
    tasteTags: ['intim', 'romantis', 'humoris'],
    habitSignals: [],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Baru saja rebahan sambil buka ponsel, eh pesanmu muncul duluan. Malam-malam begini lagi kepikiran apa nih?',
      choices: [
        {
          id: 'goda_halus',
          label: 'Kirim godaan halus bahwa kamu tidak bisa berhenti memikirkannya malam ini.',
          tone: 'romantic',
          deltaBonus: 4,
          trustBonus: 2,
          respectBonus: 1,
          statDelta: { kebahagiaan: 4, stres: -4 },
          habitSignal: null,
          reactions: {
            positive: 'Duh, langsung bikin jantungku berdebar padahal cuma lewat layar. Kamu selalu tahu cara bikin rindu makin jadi.',
            neutral: 'Bisa saja kamu menggoda malam-malam begini. Jadi makin kangen nih.',
            negative: 'Haha agak canggung membacanya, kita ngobrol santai dulu saja ya.'
          }
        },
        {
          id: 'goda_berani',
          label: 'Lontarkan pujian berani soal daya tariknya yang paling bikin kamu lemah.',
          tone: 'intimate',
          deltaBonus: 5,
          trustBonus: 1,
          respectBonus: 0,
          statDelta: { kebahagiaan: 5, stres: -5 },
          habitSignal: null,
          reactions: {
            positive: 'Berani sekali malam ini! Kalau kamu ada di sini sekarang, mungkin aku tidak akan melepasmu.',
            neutral: 'Whoa, lumayan bikin tersipu juga bacanya. Tunggu nanti pas kita ketemu ya.',
            negative: 'Waduh, kalimatmu agak terlalu vulgar buatku. Pelan-pelan saja ya.'
          }
        },
        {
          id: 'goda_kode',
          label: 'Beri kode nakal tentang apa yang ingin kamu lakukan saat bertemu nanti.',
          tone: 'playful',
          deltaBonus: 4,
          trustBonus: 1,
          respectBonus: 0,
          statDelta: { kebahagiaan: 4, stres: -4 },
          habitSignal: null,
          reactions: {
            positive: 'Kodenya jelas banget! Sekarang aku jadi tidak sabar menunggu pertemuan kita berikutnya.',
            neutral: 'Ada-ada saja rencanamu, lihat nanti ya pas kita ketemu.',
            negative: 'Aku belum terlalu nyaman membahas hal seperti itu lewat pesan.'
          }
        }
      ]
    }
  },
  {
    id: 'intim_ciuman_panas',
    category: 'intim',
    label: 'Ciuman Panas',
    visualTone: 'intimate',
    iconKey: 'flame',
    minAge: 18,
    maxAge: 100,
    roles: ['intimate_partner'],
    locationMode: 'in_person',
    tasteTags: ['intim', 'romantis'],
    specialMechanic: 'hot_kiss',
    habitSignals: [],
    mode: 'instant',
    playerLine: 'Kamu mendekat perlahan, menatap mata {name}, lalu menariknya ke dalam ciuman hangat.',
    reactions: {
      sangat_suka: [
        '{name} langsung membalas ciumanmu dengan penuh gairah sampai napas kalian sama-sama memburu.',
        'Sentuhanmu disambut hangat tanpa ragu; {name} memeluk lehermu lebih erat sambil tersenyum puas.'
      ],
      suka: [
        '{name} membalas lembut dengan pipi merona dan bersandar hangat di bahumu.',
        'Ciuman singkat yang intens itu langsung meruntuhkan semua penat kalian hari ini.'
      ],
      biasa: [
        '{name} membalas sejenak lalu menarik napas pelan sambil tersenyum tipis.',
        'Suasana hangat terasa meski {name} masih agak menahan diri.'
      ],
      kurang_suka: [
        '{name} mundur pelan dengan raut agak canggung dan berbisik bahwa suasananya kurang pas.',
        'Niat romantismu sedikit terhenti karena {name} sedang tidak terlalu bergairah.'
      ],
      benci: [
        '{name} langsung memalingkan wajah dengan tegas dan meminta kamu tidak memaksa.',
        'Suasana mendadak kaku karena {name} menolak pendekatanmu saat ini.'
      ]
    }
  },
  {
    id: 'intim_obrolan_tidur',
    category: 'intim',
    label: 'Obrolan Sebelum Tidur',
    visualTone: 'intimate',
    iconKey: 'flame',
    minAge: 18,
    maxAge: 100,
    roles: ['intimate_partner'],
    locationMode: 'any',
    tasteTags: ['intim', 'mendalam', 'hangat'],
    habitSignals: ['peduli'],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Lampu sudah redup dan malam mulai larut. Sebelum benar-benar terlelap, enaknya kita bisikkan obrolan seperti apa?',
      choices: [
        {
          id: 'tidur_menggoda',
          label: 'Bisikkan rayuan pelan yang bikin suasana makin hangat.',
          tone: 'intimate',
          deltaBonus: 4,
          trustBonus: 2,
          respectBonus: 1,
          statDelta: { kebahagiaan: 5, stres: -6 },
          habitSignal: null,
          reactions: {
            positive: 'Suaramu yang pelan begini justru bikin aku susah tidur karena terlalu deg-degan.',
            neutral: 'Dasar kamu, malam-malam masih saja sempat menggoda.',
            negative: 'Aku sudah benar-benar mengantuk nih, kita tidur saja dulu ya.'
          }
        },
        {
          id: 'tidur_romantis',
          label: 'Ungkapkan betapa berartinya kehadirannya di setiap harimu.',
          tone: 'warm',
          deltaBonus: 5,
          trustBonus: 4,
          respectBonus: 2,
          statDelta: { kebahagiaan: 5, stres: -6 },
          habitSignal: 'peduli',
          reactions: {
            positive: 'Kalimat paling menenangkan untuk menutup hari. Rasanya aman sekali dicintai sehangat ini.',
            neutral: 'Terima kasih sudah selalu membuatku merasa dihargai. Selamat malam ya.',
            negative: 'Terima kasih, semoga besok kita sama-sama punya hari yang lebih baik.'
          }
        },
        {
          id: 'tidur_curhat',
          label: 'Buka rahasia kecil atau sisi rapuh yang jarang kamu tunjukkan.',
          tone: 'calm',
          deltaBonus: 4,
          trustBonus: 5,
          respectBonus: 3,
          statDelta: { kebahagiaan: 3, stres: -7 },
          habitSignal: 'jujur',
          reactions: {
            positive: 'Terima kasih sudah memercayai aku sejauh ini. Kamu tidak perlu selalu berpura-pura kuat di depanku.',
            neutral: 'Aku menghargai keterbukaanmu malam ini. Istirahatlah dengan tenang.',
            negative: 'Obrolannya jadi agak berat malam-malam begini, kita bahas besok pagi saja ya.'
          }
        }
      ]
    }
  },
  {
    id: 'intim_staycation',
    category: 'intim',
    label: 'Staycation Berdua',
    visualTone: 'intimate',
    iconKey: 'flame',
    moneyCost: 450000,
    minAge: 18,
    maxAge: 100,
    roles: ['intimate_partner'],
    locationMode: 'in_person',
    tasteTags: ['intim', 'romantis', 'materi'],
    specialMechanic: 'staycation',
    habitSignals: [],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Akhirnya kita check-in di kamar hotel yang tenang dan jauh dari kebisingan! Bagaimana kita menikmati waktu privat ini?',
      choices: [
        {
          id: 'stay_santai',
          label: 'Matikan notifikasi, rebahan berdua, dan nikmati ketenangan kamar.',
          tone: 'warm',
          deltaBonus: 5,
          trustBonus: 3,
          respectBonus: 2,
          statDelta: { kebahagiaan: 8, stres: -14 },
          habitSignal: null,
          reactions: {
            positive: 'Rasanya seperti dunia berhenti sebentar cuma buat kita berdua. Semua penat kerja langsung lenyap.',
            neutral: 'Nyaman banget kamarnya, benar-benar istirahat yang berkualitas.',
            negative: 'Kamarnya oke sih, cuma aku masih kepikiran urusan rumah sebentar.'
          }
        },
        {
          id: 'stay_privat',
          label: 'Pesan makan malam ke kamar dengan pencahayaan temaram.',
          tone: 'romantic',
          deltaBonus: 6,
          trustBonus: 3,
          respectBonus: 2,
          statDelta: { kebahagiaan: 9, stres: -12 },
          habitSignal: null,
          reactions: {
            positive: 'Suasananya intim dan berkelas banget! Malam ini bakal jadi kenangan yang tidak terlupakan.',
            neutral: 'Makanannya hangat dan privasinya bikin kita jauh lebih santai.',
            negative: 'Harganya agak lumayan ya untuk layanan kamar, tapi ya sudahlah dinikmati saja.'
          }
        },
        {
          id: 'stay_relaksasi',
          label: 'Berendam air hangat dan saling memijat untuk melepas lelah.',
          tone: 'intimate',
          deltaBonus: 6,
          trustBonus: 3,
          respectBonus: 1,
          statDelta: { kebahagiaan: 9, stres: -16 },
          habitSignal: null,
          reactions: {
            positive: 'Pijatanmu pas banget dan air hangatnya bikin badan enteng total! Aku benar-benar dimanjakan hari ini.',
            neutral: 'Rileks sekali rasanya, bahuku yang tegang akhirnya kendur juga.',
            negative: 'Aku agak geli dipijat, tapi tetap senang kok bisa rehat bareng.'
          }
        }
      ]
    }
  },
  {
    id: 'intim_bercinta',
    category: 'intim',
    label: 'Bercinta',
    visualTone: 'intimate',
    iconKey: 'flame',
    minAge: 18,
    maxAge: 100,
    roles: ['intimate_partner'],
    locationMode: 'in_person',
    tasteTags: ['intim', 'romantis'],
    specialMechanic: 'bercinta',
    habitSignals: [],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Suasana kamar begitu tenang dan hangat. Tatapan kita saling mengunci penuh rasa percaya. Malam ini kita jalani dengan cara seperti apa?',
      choices: [
        {
          id: 'bercinta_hangat_aman',
          label: 'Penuh Kehangatan (Pakai Pengaman)',
          tone: 'warm',
          protected: true,
          deltaBonus: 5,
          trustBonus: 4,
          respectBonus: 3,
          statDelta: { kebahagiaan: 8, stres: -12 },
          habitSignal: 'disiplin',
          reactions: {
            positive: 'Lembut, aman, dan penuh kasih sayang. Aku merasa benar-benar dijaga dan dicintai olehmu.',
            neutral: 'Malam yang hangat dan menenangkan. Rasanya nyaman bisa saling menjaga.',
            negative: 'Terima kasih sudah tetap berhati-hati, meski tadi suasana sempat agak kaku.'
          }
        },
        {
          id: 'bercinta_spontan_tanpa_pengaman',
          label: 'Spontan dan Bergairah (Tanpa Pengaman)',
          tone: 'intimate',
          protected: false,
          deltaBonus: 7,
          trustBonus: 2,
          respectBonus: 0,
          statDelta: { kebahagiaan: 10, stres: -16 },
          habitSignal: null,
          reactions: {
            positive: 'Gairah malam ini luar biasa intens tanpa jarak sedikit pun. Rasanya semua beban pikiran langsung hilang.',
            neutral: 'Sangat bergairah, meski setelahnya kita sempat saling berpandangan memikirkan risikonya.',
            negative: 'Tadi terlalu terburu-buru tanpa persiapan, aku jadi agak cemas memikirkan dampaknya.'
          }
        },
        {
          id: 'bercinta_manjakan_aman',
          label: 'Saling Memanjakan (Pakai Pengaman)',
          tone: 'romantic',
          protected: true,
          deltaBonus: 6,
          trustBonus: 4,
          respectBonus: 2,
          statDelta: { kebahagiaan: 9, stres: -10 },
          habitSignal: 'peduli',
          reactions: {
            positive: 'Kamu selalu memperhatikan kenyamananku dulu. Malam ini terasa begitu sempurna dan memuaskan.',
            neutral: 'Santai, aman, dan terasa sangat dekat satu sama lain.',
            negative: 'Lumayan menyenangkan, meski aku sedang agak kelelahan malam ini.'
          }
        }
      ]
    }
  },
  {
    id: 'intim_main_peran',
    category: 'intim',
    label: 'Main Peran',
    visualTone: 'intimate',
    iconKey: 'flame',
    minAge: 18,
    maxAge: 100,
    roles: ['intimate_partner'],
    locationMode: 'in_person',
    tasteTags: ['intim', 'kreatif', 'humoris'],
    habitSignals: [],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Hahaha serius nih kita mau coba permainan peran berdua biar tidak monoton? Skenario apa yang mau kamu mulai?',
      choices: [
        {
          id: 'rp_asing',
          label: 'Dua orang asing yang kebetulan bertemu dan saling tertarik di kafe.',
          tone: 'playful',
          deltaBonus: 4,
          trustBonus: 2,
          respectBonus: 1,
          statDelta: { kebahagiaan: 6, stres: -7 },
          habitSignal: null,
          reactions: {
            positive: 'Permisi, kursi di sebelah sini kosong? Hahaha seru banget, rasanya seperti jatuh cinta pertama kali lagi!',
            neutral: 'Lucu juga akting kita, lumayan bikin cair dan hangat.',
            negative: 'Aduh aku malah tidak bisa menahan canggung, berhenti dulu deh.'
          }
        },
        {
          id: 'rp_bos',
          label: 'Atasan tegas dan asisten pribadi yang diam-diam saling menggoda.',
          tone: 'intimate',
          deltaBonus: 5,
          trustBonus: 1,
          respectBonus: 0,
          statDelta: { kebahagiaan: 6, stres: -8 },
          habitSignal: null,
          reactions: {
            positive: 'Wah akting tegasmu malah bikin suasana mendadak panas! Skenario ini sukses berat!',
            neutral: 'Agak nakal tapi kocak juga kalau dijalani berdua.',
            negative: 'Malah keingat tekanan kantor beneran! Ganti skenario lain saja deh.'
          }
        },
        {
          id: 'rp_bangsawan',
          label: 'Pasangan bangsawan klasik dari drama romantis era lama.',
          tone: 'romantic',
          deltaBonus: 4,
          trustBonus: 2,
          respectBonus: 1,
          statDelta: { kebahagiaan: 5, stres: -6 },
          habitSignal: null,
          reactions: {
            positive: 'Gaya bahasamu yang sok puitis malah bikin kita tertawa lalu berpelukan erat. Kreatif banget!',
            neutral: 'Kocak juga pakai bahasa baku mendayu begitu.',
            negative: 'Menurutku ini agak terlalu aneh, aku kurang masuk ke perannya.'
          }
        }
      ]
    }
  },
  {
    id: 'intim_mandi_bareng',
    category: 'intim',
    label: 'Mandi Bareng',
    visualTone: 'intimate',
    iconKey: 'flame',
    minAge: 18,
    maxAge: 100,
    roles: ['intimate_partner'],
    locationMode: 'in_person',
    requiresHighIntimacyOrMarried: true,
    tasteTags: ['intim', 'hangat'],
    specialMechanic: 'shower_together',
    habitSignals: [],
    mode: 'instant',
    playerLine: 'Air hangatnya sudah siap, {name}. Yuk rileks sebentar bareng di kamar mandi.',
    reactions: {
      sangat_suka: [
        'Uap air hangat dan pelukanmu bikin semua capek seharian langsung luruh. Romantis banget.',
        'Momen sederhana yang begitu intim; {name} tersenyum puas sambil menyandarkan kepala di bahumu.'
      ],
      suka: [
        'Rileks sekali rasanya, badan jadi segar dan hubungan terasa makin dekat.',
        'Hangat dan menenangkan. Enak sekali bisa santai begini berdua.'
      ],
      biasa: [
        'Lumayan segar juga mandi air hangat bareng.',
        'Cepat ya, nanti airnya keburu dingin.'
      ],
      kurang_suka: [
        'Ruangannya agak sempit, aku sedikit kurang nyaman.',
        'Lain kali gantian saja ya, aku lebih suka mandi santai sendiri.'
      ],
      benci: [
        'Aku sedang tidak ingin diganggu saat mandi, tolong keluar dulu.',
        'Maaf, aku benar-benar tidak nyaman dengan ini.'
      ]
    }
  },
  {
    id: 'intim_godaan_berisiko',
    category: 'intim',
    label: 'Godaan Berisiko',
    visualTone: 'intimate',
    iconKey: 'flame',
    minAge: 18,
    maxAge: 100,
    roles: ['intimate_partner'],
    locationMode: 'in_person',
    tasteTags: ['intim', 'usil', 'aktif'],
    specialMechanic: 'risky_tease',
    habitSignals: [],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Di sekitar sini masih ada beberapa orang lalu-lalang, tapi tatapanmu kelihatan nakal sekali. Kamu mau berbuat nekat apa?',
      choices: [
        {
          id: 'risiko_bisik',
          label: 'Dekatkan bibir ke telinganya dan bisikkan kalimat menggoda di sudut sepi.',
          tone: 'intimate',
          deltaBonus: 5,
          trustBonus: 1,
          respectBonus: 0,
          statDelta: { kebahagiaan: 5, stres: -5 },
          habitSignal: null,
          reactions: {
            positive: 'Astaga, bulu kudukku langsung merinding! Jantungku berdebar kencang, ayo cepat pulang sekarang.',
            neutral: 'Nakal sekali bisikanmu! Untung tidak ada yang dengar.',
            negative: 'Ssst! Jangan di sini dong, aku panik kalau ada yang melihat kita!'
          }
        },
        {
          id: 'risiko_sentuh',
          label: 'Sentuh tangannya diam-diam di bawah meja sambil pura-pura bersikap biasa.',
          tone: 'playful',
          deltaBonus: 4,
          trustBonus: 1,
          respectBonus: 0,
          statDelta: { kebahagiaan: 5, stres: -4 },
          habitSignal: null,
          reactions: {
            positive: 'Bisa-bisanya wajahmu tetap tenang sementara tanganku langsung berkeringat dingin! Seru banget!',
            neutral: 'Hihi, untung kamu pintar menyembunyikannya.',
            negative: 'Aduh aku jadi salah tingkah di depan orang lain, berhenti dulu ya.'
          }
        },
        {
          id: 'risiko_kabur',
          label: 'Tarik tangannya untuk menyelinap sebentar ke ruang atau lorong yang sepi.',
          tone: 'intimate',
          deltaBonus: 6,
          trustBonus: 0,
          respectBonus: -1,
          statDelta: { kebahagiaan: 6, stres: -6 },
          habitSignal: null,
          reactions: {
            positive: 'Adrenalinnya gila banget! Momen curi-curi lima menit ini bikin gairah langsung melonjak!',
            neutral: 'Lumayan mendebarkan, ayo cepat kembali sebelum ada yang curiga.',
            negative: 'Terlalu berisiko! Hampir saja tadi ada yang lewat, aku benar-benar malu dan panik.'
          }
        }
      ]
    }
  },
  {
    id: 'intim_kencan_rahasia',
    category: 'intim',
    label: 'Kencan Rahasia',
    visualTone: 'intimate',
    iconKey: 'flame',
    moneyCost: 180000,
    minAge: 18,
    maxAge: 100,
    roles: ['intimate_partner'],
    locationMode: 'in_person',
    requiresSecretOrAffair: true,
    tasteTags: ['intim', 'usil', 'romantis'],
    specialMechanic: 'secret_date',
    habitSignals: ['licik'],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Kita harus ekstra hati-hati supaya tidak ada kenalan yang melihat kita bersama hari ini. Mau bertemu di mana?',
      choices: [
        {
          id: 'rahasia_kafe',
          label: 'Kafe kecil terpencil di pinggir kota yang jarang didatangi kenalan.',
          tone: 'calm',
          deltaBonus: 5,
          trustBonus: 2,
          respectBonus: 0,
          statDelta: { kebahagiaan: 5, stres: -3 },
          habitSignal: null,
          reactions: {
            positive: 'Tempatnya aman dan tenang. Ketegangan sembunyi-sembunyi ini malah bikin kita terasa makin dekat.',
            neutral: 'Lumayan tenang di sini, setidaknya kita bisa mengobrol tanpa was-was.',
            negative: 'Tadi aku sempat melihat orang mirip kenalan kita lewat di depan, jantungku hampir copot.'
          }
        },
        {
          id: 'rahasia_taman',
          label: 'Bertemu larut malam di sudut taman yang minim cahaya.',
          tone: 'intimate',
          deltaBonus: 6,
          trustBonus: 1,
          respectBonus: -1,
          statDelta: { kebahagiaan: 6, stres: -4 },
          habitSignal: null,
          reactions: {
            positive: 'Deg-degan luar biasa, tapi pelukan diam-diam di malam sepi ini terasa memabukkan.',
            neutral: 'Cukup aman malam ini, tapi kita jangan terlalu lama di sini.',
            negative: 'Terlalu menegangkan, aku terus melirik ke sekitar dan tidak bisa tenang.'
          }
        },
        {
          id: 'rahasia_privat',
          label: 'Pesan ruang privat tertutup agar bebas tanpa mata orang lain.',
          tone: 'romantic',
          deltaBonus: 6,
          trustBonus: 2,
          respectBonus: 0,
          statDelta: { kebahagiaan: 7, stres: -6 },
          habitSignal: null,
          reactions: {
            positive: 'Pilihan cerdas! Di balik pintu tertutup ini akhirnya kita bisa benar-benar bebas berdua.',
            neutral: 'Lebih tenang di ruang tertutup begini, tidak perlu sembunyi-sembunyi lagi.',
            negative: 'Tetap saja aku masih merasa sedikit gelisah soal risiko ketahuan.'
          }
        }
      ]
    }
  },

  // =========================================================================
  // 8. USIL (4 interaksi)
  // =========================================================================
  {
    id: 'usil_jahil_ringan',
    category: 'usil',
    label: 'Jahil Ringan',
    visualTone: 'mischief',
    iconKey: 'dice',
    minAge: 5,
    maxAge: 90,
    roles: ['sibling', 'friend', 'partner'],
    locationMode: 'in_person',
    tasteTags: ['usil', 'humoris'],
    habitSignals: [],
    mode: 'instant',
    playerLine: 'Kamu mengagetkan {name} pelan dari samping sambil menahan tawa.',
    reactions: {
      sangat_suka: [
        'Eh copot! Hahaha sialan kamu, sini kubalas sekarang juga!',
        'Kaget setengah mati tapi malah jadi bahan tawa bareng!'
      ],
      suka: [
        'Haha dasar usil! Untung tidak sedang pegang gelas tadi.',
        'Ada-ada saja kelakuanmu biar suasana tidak sepi.'
      ],
      biasa: [
        'Hadeh, sudah hafal banget dengan kelakuan isengmu.',
        'Tidak kaget kok, sudah kuduga dari tadi.'
      ],
      kurang_suka: [
        'Jangan ganggu dulu deh, aku lagi tidak ingin diisengi.',
        'Agak menyebalkan kalau dilakukan saat aku sedang fokus.'
      ],
      benci: [
        'Berhenti! Kamu benar-benar tidak tahu batas bercanda!',
        'Menyebalkan sekali, menjauh sana!'
      ]
    }
  },
  {
    id: 'usil_sembunyi_barang',
    category: 'usil',
    label: 'Sembunyikan Barang',
    visualTone: 'mischief',
    iconKey: 'dice',
    minAge: 6,
    maxAge: 28,
    roles: ['sibling', 'friend'],
    locationMode: 'in_person',
    tasteTags: ['usil'],
    habitSignals: ['licik'],
    mode: 'instant',
    playerLine: 'Coba tebak di mana barangmu yang barusan ada di meja, {name}?',
    reactions: {
      sangat_suka: [
        'Hahaha ketahuan ada di balik tasmu! Tunggu pembalasanku besok ya!',
        'Pantas saja kucari tidak ketemu, ada-ada saja ulah isengmu!'
      ],
      suka: [
        'Hadeh sempat bingung sebentar, sini kembalikan cepat sambil tertawa!',
        'Dasar usil, untung langsung kamu kembalikan.'
      ],
      biasa: [
        'Sudah kelihatan di tanganmu dari tadi. Sini.',
        'Ya sudah, kembalikan saja sekarang.'
      ],
      kurang_suka: [
        'Jangan bercanda soal barang begitu dong, aku tadi sempat panik!',
        'Tidak lucu kalau sampai beneran hilang.'
      ],
      benci: [
        'Aku sedang sangat butuh barang itu! Keterlaluan sekali keisenganmu!',
        'Jangan pernah sentuh barang pribadiku lagi!'
      ]
    }
  },
  {
    id: 'usil_stiker_bertubi',
    category: 'usil',
    label: 'Kirim Stiker Bertubi',
    visualTone: 'mischief',
    iconKey: 'phone',
    minAge: 10,
    maxAge: 85,
    targetMinAge: 10,
    roles: ['sibling', 'friend', 'crush', 'partner'],
    locationMode: 'any',
    requiresPhone: true,
    tasteTags: ['usil', 'santai'],
    habitSignals: [],
    mode: 'instant',
    playerLine: 'Kamu mengirim deretan stiker kocak bertubi-tubi ke obrolan {name}.',
    reactions: {
      sangat_suka: [
        'Oh mengajak perang stiker ya? Terima balasan dua kali lipat dariku!',
        'Hahaha ponselku langsung ramai, seru banget!'
      ],
      suka: [
        'Haha sudah cukup, ponselku bergetar terus nih!',
        'Berhasil mencuri perhatianku, ada apa sih?'
      ],
      biasa: [
        'Iya, aku sudah baca.',
        'Ramai sekali stikermu.'
      ],
      kurang_suka: [
        'Berisik notifikasinya, aku lagi fokus mengerjakan sesuatu.',
        'Aku bisukan obrolan dulu sebentar ya.'
      ],
      benci: [
        'Tolong hormati waktuku, berhenti memenuhi obrolan dengan hal tidak penting.',
        'Menyebalkan sekali, jangan ulangi lagi.'
      ]
    }
  },
  {
    id: 'usil_taruhan_iseng',
    category: 'usil',
    label: 'Tantang Taruhan Iseng',
    visualTone: 'mischief',
    iconKey: 'dice',
    minAge: 10,
    maxAge: 90,
    targetMinAge: 10,
    roles: ['sibling', 'friend', 'colleague'],
    locationMode: 'in_person',
    tasteTags: ['usil', 'aktif'],
    habitSignals: [],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Oh, berani juga kamu menantangku adu cepat hal sepele begini! Memangnya apa hukuman buat yang kalah?',
      choices: [
        {
          id: 'taruhan_traktir',
          label: 'Yang kalah wajib mentraktir es teh di warung depan.',
          tone: 'playful',
          deltaBonus: 3,
          trustBonus: 1,
          respectBonus: 1,
          statDelta: { kebahagiaan: 2 },
          habitSignal: null,
          reactions: {
            positive: 'Deal! Siapkan dompetmu ya, aku tidak bakal mengalah!',
            neutral: 'Boleh juga, seru-seruan ringan.',
            negative: 'Malas ah, tidak ada gunanya taruhan begini.'
          }
        },
        {
          id: 'taruhan_puji',
          label: 'Yang kalah harus memberi tiga pujian jujur.',
          tone: 'warm',
          deltaBonus: 3,
          trustBonus: 2,
          respectBonus: 1,
          statDelta: { kebahagiaan: 3 },
          habitSignal: 'peduli',
          reactions: {
            positive: 'Unik sekali hukumannya! Haha ayo mulai, siap-siap kamu memujiku nanti.',
            neutral: 'Lucu juga aturannya, oke aku ikut.',
            negative: 'Agak canggung ah hukumannya, lewati saja.'
          }
        },
        {
          id: 'taruhan_nekat',
          label: 'Yang kalah menuruti satu permintaan aneh dari pemenang.',
          tone: 'mischief',
          deltaBonus: -1,
          trustBonus: -1,
          respectBonus: -1,
          statDelta: { kebahagiaan: 1 },
          habitSignal: 'licik',
          reactions: {
            positive: 'Tantangan diterima! Jangan menyesal kalau nanti kamu yang kalah ya!',
            neutral: 'Oke, dengan syarat permintaannya tetap batas wajar.',
            negative: 'Tidak mau, aku curiga kamu bakal minta hal yang aneh-aneh.'
          }
        }
      ]
    }
  },

  // =========================================================================
  // 9. KONFLIK (6 interaksi: 4 inti + Drama Cemburu Remaja + Serang Fisik)
  // =========================================================================
  {
    id: 'konflik_sindir_halus',
    category: 'konflik',
    label: 'Sindir Halus',
    visualTone: 'conflict',
    iconKey: 'bolt',
    minAge: 8,
    maxAge: 100,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['konfrontatif'],
    habitSignals: ['cuek'],
    mode: 'instant',
    playerLine: 'Enak juga ya kalau bisa santai terus tanpa memikirkan dampaknya ke orang lain, {name}.',
    reactions: {
      sangat_suka: [
        'Haha kena juga sindiranmu. Oke, aku akui kemarin aku kurang peka, ayo kita luruskan.',
        'Tangkap pesannya. Terima kasih sudah mengingatkan walau lewat sindiran.'
      ],
      suka: [
        'Oke, aku paham maksud ucapanmu. Nanti aku perbaiki sikapku.',
        'Baiklah, aku terima sindiran halusmu dengan kepala dingin.'
      ],
      biasa: [
        'Hmm, aku anggap saja angin lalu ya.',
        'Tidak perlu menyindir begitu, biasa saja.'
      ],
      kurang_suka: [
        'Kalau ada masalah langsung bicara terang-terangan saja, jangan menyindir.',
        'Ucapanmu barusan meninggalkan rasa tidak enak.'
      ],
      benci: [
        'Maksudmu apa berkata setajam itu? Kalau mau ribut, katakan langsung!',
        'Menyakitkan sekali ucapanmu, aku pergi dulu!'
      ]
    }
  },
  {
    id: 'konflik_debat_pendapat',
    category: 'konflik',
    label: 'Debat Pendapat',
    visualTone: 'conflict',
    iconKey: 'bolt',
    minAge: 10,
    maxAge: 100,
    targetMinAge: 13,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['konfrontatif', 'mendalam'],
    habitSignals: ['mandiri'],
    mode: 'instant',
    playerLine: 'Maaf {name}, kali ini aku benar-benar tidak sependapat dengan caramu melihat masalah ini.',
    reactions: {
      sangat_suka: [
        'Argumenmu tajam dan masuk akal! Aku justru senang punya lawan diskusi yang jujur dan setara.',
        'Perdebatan sehat begini yang bikin wawasan kita sama-sama terbuka.'
      ],
      suka: [
        'Kita beda sudut pandang, tapi aku hargai caramu mempertahankan alasanmu.',
        'Menarik juga melihat sisi lain dari argumenmu.'
      ],
      biasa: [
        'Ya sudah, kita sepakat untuk berbeda pendapat saja.',
        'Sulit cari titik temu, kita hentikan dulu diskusinya.'
      ],
      kurang_suka: [
        'Kamu terlalu keras kepala mempertahankan pendapatmu sendiri.',
        'Suasananya malah jadi tegang dan tidak nyaman.'
      ],
      benci: [
        'Kamu sama sekali tidak mau mendengarkan orang lain! Percuma bicara denganmu!',
        'Debat ini sudah tidak sehat, aku tidak mau melanjutkannya!'
      ]
    }
  },
  {
    id: 'konflik_sikap_dingin',
    category: 'konflik',
    label: 'Bersikap Dingin',
    visualTone: 'conflict',
    iconKey: 'bolt',
    minAge: 7,
    maxAge: 100,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['konfrontatif'],
    habitSignals: ['cuek'],
    mode: 'instant',
    playerLine: 'Kamu menjawab singkat tanpa menatap {name} dan menjaga jarak dingin.',
    reactions: {
      sangat_suka: [
        'Kelihatannya kamu lagi butuh ruang sendiri. Aku hargai, bicara lagi nanti kalau sudah tenang ya.',
        'Oke, aku mundur sebentar supaya pikiran kita sama-sama dingin.'
      ],
      suka: [
        'Baiklah, mungkin jeda sebentar memang lebih baik buat kita.',
        'Aku beri kamu waktu tenang dulu ya.'
      ],
      biasa: [
        'Oke, kalau kamu mau diam saja, aku juga tidak memaksa.',
        'Terserah kamu saja.'
      ],
      kurang_suka: [
        'Kenapa tiba-tiba dingin begini tanpa penjelasan? Bingung aku jadinya.',
        'Sikapmu terasa melukai dan bikin hubungan makin canggung.'
      ],
      benci: [
        'Jangan bersikap meremehkan dengan mendiamkanku begini! Aku muak!',
        'Kalau memang tidak menghargai kehadiranku, tidak usah bertemu lagi!'
      ]
    }
  },
  {
    id: 'konflik_tegur_tegas',
    category: 'konflik',
    label: 'Tegur Secara Tegas',
    visualTone: 'conflict',
    iconKey: 'bolt',
    minAge: 12,
    maxAge: 100,
    targetMinAge: 13,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['konfrontatif', 'mendalam'],
    habitSignals: ['jujur'],
    mode: 'mini_dialog',
    dialog: {
      prompt: 'Wajahmu kelihatan serius sekali. Ada sikapku yang menurutmu perlu diluruskan hari ini?',
      choices: [
        {
          id: 'tegur_empati',
          label: 'Aku hargai kita dekat, tapi sikapmu kemarin melewati batasku.',
          tone: 'calm',
          deltaBonus: 3,
          trustBonus: 2,
          respectBonus: 4,
          statDelta: { stres: -2 },
          habitSignal: 'jujur',
          reactions: {
            positive: 'Terima kasih sudah mengatakannya dengan tenang dan jelas. Aku minta maaf, tidak akan kuulangi.',
            neutral: 'Aku mengerti catatanmu, meski agak canggung mendengarnya.',
            negative: 'Menurutku kamu agak terlalu membesar-besarkan hal kecil sih.'
          }
        },
        {
          id: 'tegur_fakta',
          label: 'Ini dampak nyata dari perbuatanmu kemarin supaya kita sama-sama sadar.',
          tone: 'active',
          deltaBonus: 1,
          trustBonus: 1,
          respectBonus: 3,
          statDelta: { stres: -1 },
          habitSignal: 'disiplin',
          reactions: {
            positive: 'Penjelasanmu objektif dan masuk akal. Aku sadar salahku dan akan memperbaikinya.',
            neutral: 'Baik, aku catat masukanmu.',
            negative: 'Aku merasa seperti sedang dihakimi di pengadilan saja.'
          }
        },
        {
          id: 'tegur_keras',
          label: 'Sudah cukup! Aku benar-benar muak dengan sikapmu selama ini!',
          tone: 'conflict',
          deltaBonus: -5,
          trustBonus: -4,
          respectBonus: -3,
          statDelta: { stres: 3, kebahagiaan: -2 },
          habitSignal: 'cuek',
          reactions: {
            positive: 'Oke, oke! Tenang dulu, aku mengaku salah dan mengalah supaya tidak tambah ribut.',
            neutral: 'Jangan berteriak begitu, kita sama-sama emosi sekarang.',
            negative: 'Kamu kira kamu sempurna? Pertengkaran ini sudah keterlaluan, aku pergi!'
          }
        }
      ]
    }
  },
  // Aksi lama dilebur ke Konflik
  {
    id: 'konflik_drama_cemburu',
    category: 'konflik',
    label: 'Drama Cemburu Remaja',
    visualTone: 'conflict',
    iconKey: 'bolt',
    minAge: 13,
    maxAge: 17,
    roles: ['partner'],
    locationMode: 'any',
    tasteTags: ['konfrontatif'],
    mode: 'delegate',
    delegate: { kind: 'teen_jealousy', quotaKey: 'teen_jealousy' }
  },
  {
    id: 'konflik_serang_fisik',
    category: 'konflik',
    label: 'Serang Fisik',
    visualTone: 'conflict',
    iconKey: 'bolt',
    minAge: 8,
    maxAge: 100,
    targetMinAge: 13,
    roles: ['any'],
    locationMode: 'in_person',
    blockInPrison: true,
    tasteTags: ['konfrontatif'],
    mode: 'delegate',
    delegate: { kind: 'picker', picker: 'assault_picker' }
  }
];

// =========================================================================
// PAKET KONTEKSTUAL RELASI-3: BAYI (0-2), BALITA (3-5), ANAK SD (6-12), MANTAN
// =========================================================================
export const CONTEXTUAL_SOCIAL_INTERACTIONS = [
  // ----- A. RAWAT & AJAK MAIN BAYI (npc.age <= 2) -----
  {
    id: 'bayi_gendong',
    category: 'asuh_bayi',
    label: 'Gendong & Timang-Timang',
    visualTone: 'warm',
    iconKey: 'heart',
    minAge: 4,
    maxAge: 100,
    targetMinAge: 0,
    targetMaxAge: 2,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['hangat'],
    habitSignals: ['peduli'],
    mode: 'instant',
    specialMechanic: 'care_bayi',
    careProfile: {
      closeness: 6,
      trust: 2,
      statDelta: { kebahagiaan: 4 }
    },
    playerLine: 'Sini sayang, {name} digendong sambil ditimang pelan-pelan ya...',
    reactions: {
      sangat_suka: [
        '{name} langsung berhenti rewel dan tertawa kecil sambil menggenggam jarimu erat.',
        'Begitu ditimang lembut, {name} tersenyum lebar dan menyender nyaman di bahumu.'
      ],
      suka: [
        '{name} tampak tenang dalam gendonganmu dan menatap wajahmu dengan mata berbinar.',
        'Timanganmu membuat {name} mengoceh pelan dengan raut gembira.'
      ],
      biasa: [
        '{name} tenang sejenak di pelukanmu sambil mengisap jari kecilnya.',
        'Gendonganmu cukup menenangkan {name} untuk sementara waktu.'
      ],
      kurang_suka: [
        '{name} sempat menggeliat kecil sebelum akhirnya tenang lagi di gendonganmu.',
        '{name} tampak sedikit mengantuk saat ditimang.'
      ],
      benci: [
        '{name} merengek sebentar karena belum nyaman posisinya, lalu tenang setelah diperbaiki.',
        '{name} tampak rewel sejenak sebelum akhirnya kembali tenang di pelukanmu.'
      ]
    }
  },
  {
    id: 'bayi_susu',
    category: 'asuh_bayi',
    label: 'Beri Susu / MPASI',
    visualTone: 'warm',
    iconKey: 'heart',
    minAge: 6,
    maxAge: 100,
    targetMinAge: 0,
    targetMaxAge: 2,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['hangat'],
    habitSignals: ['peduli'],
    mode: 'instant',
    specialMechanic: 'care_bayi',
    careProfile: {
      closeness: 6,
      trust: 2,
      statDelta: { kesehatan: 2, kebahagiaan: 2 },
      warmLog: 'Aku menyuapi susu/MPASI untuk {name} dengan telaten. Ia makan dengan lahap dan tampak sehat ceria.'
    },
    playerLine: 'Ayo buka mulutnya, {name}. Waktunya minum susu dan makan MPASI hangat.',
    reactions: {
      sangat_suka: [
        '{name} makan dengan sangat lahap sampai pipinya belepotan tipis dan tertawa puas!',
        'Susu dan MPASI habis tak bersisa! {name} langsung tampak segar dan bersemangat.'
      ],
      suka: [
        '{name} menyantap suapanmu pelan-pelan hingga kenyang dan tenang.',
        'Suapan hangatmu diterima dengan baik oleh {name}.'
      ],
      biasa: [
        '{name} menghabiskan sebagian porsinya lalu bersendawa kecil.',
        'Makan berlangsung tenang meski {name} sempat terdistraksi mainan.'
      ],
      kurang_suka: [
        '{name} sempat mengemut sebentar, tapi akhirnya mau menelan setelah dibujuk lembut.',
        'Butuh sedikit kesabaran sampai {name} mau menghabiskan makanannya.'
      ],
      benci: [
        '{name} sempat menoleh menghindari sendok, namun akhirnya mau minum susu hangat.',
        '{name} agak rewel saat disuapi, tapi tetap mendapat asupan gizi hari ini.'
      ]
    }
  },
  {
    id: 'bayi_popok',
    category: 'asuh_bayi',
    label: 'Ganti Popok & Mandikan',
    visualTone: 'warm',
    iconKey: 'heart',
    minAge: 10,
    maxAge: 100,
    targetMinAge: 0,
    targetMaxAge: 2,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['hangat'],
    habitSignals: ['disiplin', 'peduli'],
    mode: 'instant',
    specialMechanic: 'care_bayi',
    careProfile: {
      closeness: 5,
      trust: 2,
      statDelta: { disiplin: 3, stres: 2 }
    },
    playerLine: 'Biar bersih dan wangi, ayo kita ganti popok lalu mandi air hangat dulu ya, {name}.',
    reactions: {
      sangat_suka: [
        'Setelah dimandikan air hangat dan diberi bedak, {name} wangi sekali dan menendang-nendang riang!',
        'Walau sempat sibuk, {name} kini bersih, segar, dan tersenyum cerah.'
      ],
      suka: [
        '{name} terasa nyaman setelah popoknya diganti dan tubuhnya diseka air hangat.',
        'Agak melelahkan sebentar, tapi melihat {name} bersih dan harum terasa sangat melegakan.'
      ],
      biasa: [
        'Proses ganti popok dan mandi selesai rapi meski sempat agak heboh.',
        '{name} kini bersih dan lebih tenang.'
      ],
      kurang_suka: [
        '{name} sempat menangis sebentar saat terkena air, tapi langsung tenang begitu dibungkus handuk.',
        'Lumayan menguras tenaga, untung semuanya selesai bersih.'
      ],
      benci: [
        '{name} cukup rewel saat diganti popok, tapi akhirnya lega setelah bersih dan kering.',
        'Cukup bikin keringatan, namun {name} sekarang merasa jauh lebih nyaman.'
      ]
    }
  },
  {
    id: 'bayi_cilukba',
    category: 'asuh_bayi',
    label: 'Main Cilukba & Berceloteh',
    visualTone: 'playful',
    iconKey: 'smile',
    minAge: 3,
    maxAge: 100,
    targetMinAge: 0,
    targetMaxAge: 2,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['humoris', 'hangat'],
    habitSignals: ['peduli'],
    mode: 'instant',
    specialMechanic: 'care_bayi',
    careProfile: {
      closeness: 7,
      trust: 1,
      statDelta: { kebahagiaan: 5 }
    },
    playerLine: 'Mana ya kakinya... Ciluk... BA! Halo {name}!',
    reactions: {
      sangat_suka: [
        '{name} langsung tertawa terbahak-bahak sambil menepuk-nepuk tangan mungilnya!',
        'Tawa renyah {name} memenuhi ruangan setiap kali kamu membuka wajahmu!'
      ],
      suka: [
        '{name} terkikik geli dan berceloteh riang membalas suaramu.',
        'Mata {name} berbinar setiap kali permainan cilukba diulang.'
      ],
      biasa: [
        '{name} tersenyum tipis sambil memperhatikan gerak tanganmu.',
        '{name} mengoceh pelan dengan ekspresi penasaran.'
      ],
      kurang_suka: [
        '{name} sempat kaget sebentar lalu tersenyum kecil.',
        '{name} tampak lebih tertarik meraih jarimu daripada cilukba.'
      ],
      benci: [
        '{name} tampak mengantuk sehingga hanya melirik pelan ke arahmu.',
        '{name} sedikit bingung, lalu kembali tenang sambil menatapmu.'
      ]
    }
  },
  {
    id: 'bayi_jemur',
    category: 'asuh_bayi',
    label: 'Ajak Berjemur / Jalan Pagi',
    visualTone: 'active',
    iconKey: 'compass',
    minAge: 6,
    maxAge: 100,
    targetMinAge: 0,
    targetMaxAge: 2,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['luar_ruang', 'hangat'],
    habitSignals: ['peduli'],
    mode: 'instant',
    specialMechanic: 'care_bayi',
    careProfile: {
      closeness: 6,
      trust: 2,
      statDelta: { kesehatan: 4, kebahagiaan: 2 }
    },
    playerLine: 'Matahari pagi lagi hangat nih, {name}. Yuk berjemur sebentar di teras dan jalan pagi.',
    reactions: {
      sangat_suka: [
        '{name} tampak segar terkena sinar matahari pagi dan antusias melihat daun-daun bergoyang!',
        'Udara pagi yang sejuk membuat {name} ceria dan menyapa tetangga dengan senyuman polos.'
      ],
      suka: [
        'Berjemur pagi membuat tubuh kalian berdua terasa lebih hangat dan bugar.',
        '{name} menikmati pemandangan sekitar dengan tenang dari gendonganmu.'
      ],
      biasa: [
        '{name} memicingkan mata sebentar terkena cahaya lalu tenang menikmati udara pagi.',
        'Jalan pagi singkat selesai dengan nyaman.'
      ],
      kurang_suka: [
        'Angin pagi agak kencang sehingga kalian kembali masuk lebih cepat.',
        '{name} mulai menguap di tengah jalan pagi.'
      ],
      benci: [
        'Cahaya sedikit terlalu silau untuk {name}, jadi kalian berteduh di teras.',
        'Kalian hanya berjemur sebentar sebelum kembali masuk ke rumah.'
      ]
    }
  },
  {
    id: 'bayi_posyandu',
    category: 'asuh_bayi',
    label: 'Bawa Imunisasi / Posyandu',
    visualTone: 'warm',
    iconKey: 'heart',
    minAge: 12,
    maxAge: 100,
    targetMinAge: 0,
    targetMaxAge: 2,
    roles: ['any'],
    locationMode: 'any',
    oncePerYear: true,
    quotaKey: 'bayi_posyandu',
    tasteTags: ['hangat'],
    habitSignals: ['disiplin', 'peduli'],
    mode: 'instant',
    specialMechanic: 'bayi_posyandu',
    careProfile: {
      closeness: 6,
      trust: 3,
      statDelta: { kesehatan: 5, disiplin: 2 },
      memoryText: 'Dibawa rutin imunisasi dan timbang badan di Posyandu'
    },
    playerLine: 'Yuk ke Posyandu dulu ya {name}, biar timbang badan, dapat vitamin, dan tumbuh sehat kuat!',
    reactions: {
      sangat_suka: [
        'Bidan memuji tumbuh kembang {name} yang sangat sehat dan aktif! Sempat menangis sebentar saat imunisasi lalu langsung tenang di pelukanmu.',
        'Catatan KMS {name} berada di garis hijau! Kamu pulang membawa bubur kacang hijau hangat dari Posyandu.'
      ],
      suka: [
        'Imunisasi dan penimbangan {name} di Posyandu berjalan lancar. Berat badannya naik stabil!',
        'Petugas Posyandu memberi vitamin dan memuji perawatanmu pada {name}.'
      ],
      biasa: [
        'Kunjungan Posyandu selesai lancar. {name} sempat rewel sebentar sebelum tertidur pulas.',
        'Jadwal imunisasi tahun ini untuk {name} sudah tercatat lengkap.'
      ],
      kurang_suka: [
        '{name} menangis cukup kencang saat disuntik, namun segera tenang setelah kamu peluk erat.',
        'Antrean Posyandu lumayan panjang, tapi syukurlah {name} sudah mendapat imunisasi.'
      ],
      benci: [
        '{name} rewel sepulang imunisasi, namun kondisi kesehatannya kini lebih terlindungi.',
        'Walau sempat menangis, imunisasi penting untuk kesehatan {name} sudah selesai.'
      ]
    }
  },
  {
    id: 'bayi_ninabobo',
    category: 'asuh_bayi',
    label: 'Bacakan Doa / Nina Bobo',
    visualTone: 'calm',
    iconKey: 'heart',
    minAge: 5,
    maxAge: 100,
    targetMinAge: 0,
    targetMaxAge: 2,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['hangat', 'religius'],
    habitSignals: ['peduli'],
    mode: 'instant',
    specialMechanic: 'care_bayi',
    careProfile: {
      closeness: 6,
      trust: 2,
      statDelta: { stres: -4, kebahagiaan: 2 }
    },
    playerLine: 'Nina bobo, oh nina bobo... Tidur yang nyenyak ya sayang, semoga {name} selalu sehat.',
    reactions: {
      sangat_suka: [
        'Mendengar senandung lembut dan doamu, kelopak mata {name} pelan-pelan menutup hingga terlelap pulas.',
        'Suasana kamar terasa begitu damai saat {name} tertidur tenang di dekatmu.'
      ],
      suka: [
        '{name} menguap lebar lalu tertidur nyenyak ditemani lantunan doa dan nina bobo.',
        'Hati ikut terasa adem melihat {name} tidur pulas.'
      ],
      biasa: [
        'Setelah beberapa menit disenandungkan, {name} akhirnya mulai terlelap.',
        '{name} tampak rileks mendengarkan suaramu.'
      ],
      kurang_suka: [
        '{name} masih ingin bermain sebentar sebelum akhirnya mengantuk.',
        'Butuh dua kali lagu nina bobo hingga {name} tenang.'
      ],
      benci: [
        '{name} sempat menggeliat kecil, lalu perlahan tenang mendengarkan doamu.',
        'Suasana kamar tetap terasa lebih tenang setelah kamu membacakan doa.'
      ]
    }
  },

  // ----- B. DUNIA BALITA (npc.age >= 3 && npc.age <= 5) -----
  {
    id: 'balita_dongeng',
    category: 'asuh_balita',
    label: 'Bacakan Buku Dongeng',
    visualTone: 'warm',
    iconKey: 'book',
    minAge: 6,
    maxAge: 100,
    targetMinAge: 3,
    targetMaxAge: 5,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['hangat', 'kreatif'],
    habitSignals: ['peduli'],
    mode: 'instant',
    specialMechanic: 'care_balita',
    careProfile: {
      closeness: 7,
      trust: 2,
      statDelta: { kebahagiaan: 4, stres: -2 },
      memoryText: 'Dibacakan buku dongeng penuh cerita hangat sebelum tidur'
    },
    playerLine: 'Sini duduk dekat aku, {name}. Hari ini kita baca dongeng Kancil dan petualangan seru ya!',
    reactions: {
      sangat_suka: [
        '{name} menyimak dengan mata berbinar dan berkali-kali menirukan suara hewan di buku dongeng!',
        '"Lagi dong, baca satu halaman lagi!" {name} memelukmu erat saking sukanya.'
      ],
      suka: [
        '{name} duduk manis mendengarkan dongengmu sampai selesai dengan senyum lebar.',
        'Cerita bergambar itu membuat {name} antusias bertanya banyak hal lucu.'
      ],
      biasa: [
        '{name} menunjuk-nunjuk gambar warna-warni di buku sambil mendengarkan.',
        'Sesi dongeng berjalan hangat dan tenang.'
      ],
      kurang_suka: [
        '{name} sempat penasaran membalik halaman sendiri, tapi tetap senang ditemani.',
        '{name} agak cepat mengantuk di pertengahan cerita.'
      ],
      benci: [
        '{name} lebih ingin berlarian dulu, lalu kembali duduk sebentar melihat gambar buku.',
        'Dongengnya selesai singkat, namun {name} tetap senang mendengar suaramu.'
      ]
    }
  },
  {
    id: 'balita_gambar',
    category: 'asuh_balita',
    label: 'Main Balok / Menggambar Bareng',
    visualTone: 'playful',
    iconKey: 'smile',
    minAge: 4,
    maxAge: 100,
    targetMinAge: 3,
    targetMaxAge: 5,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['kreatif', 'humoris'],
    habitSignals: ['peduli'],
    mode: 'instant',
    specialMechanic: 'care_balita',
    careProfile: {
      closeness: 6,
      trust: 2,
      statDelta: { kebahagiaan: 4, kecerdasan: 2 }
    },
    playerLine: 'Ayo {name}, kita susun menara balok tinggi atau gambar rumah warna-warni bareng!',
    reactions: {
      sangat_suka: [
        '{name} dengan bangga memamerkan gambar keluarga warna-warni buatannya dan tertawa saat menara balok roboh!',
        'Kreativitas {name} luar biasa! Kalian asyik bermain sampai lupa waktu.'
      ],
      suka: [
        '{name} fokus mewarnai dan menyusun balok dengan rapi ditemani olehmu.',
        'Permainan kreatif ini bikin {name} ceria dan makin dekat denganmu.'
      ],
      biasa: [
        '{name} mencoret-coret kertas dengan penuh semangat.',
        'Menara balok berhasil berdiri setinggi lutut.'
      ],
      kurang_suka: [
        '{name} sempat cemberut saat baloknya jatuh, tapi tersenyum lagi setelah kamu bantu susun ulang.',
        'Krayonnya sempat berantakan, tapi tetap seru dimainkan.'
      ],
      benci: [
        '{name} cepat bosan dengan balok, namun senang kamu tetap menemaninya bermain.',
        'Kalian membereskan mainan bareng setelah bermain sebentar.'
      ]
    }
  },
  {
    id: 'balita_taman',
    category: 'asuh_balita',
    label: 'Ajak Main di Taman / Ayunan',
    visualTone: 'active',
    iconKey: 'compass',
    minAge: 6,
    maxAge: 100,
    targetMinAge: 3,
    targetMaxAge: 5,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['aktif', 'luar_ruang'],
    habitSignals: ['peduli'],
    mode: 'instant',
    specialMechanic: 'care_balita',
    careProfile: {
      closeness: 7,
      trust: 2,
      statDelta: { kesehatan: 3, kebahagiaan: 4 }
    },
    playerLine: 'Ayo pakai sandalmu, {name}! Kita main ayunan dan perosotan di taman dekat rumah!',
    reactions: {
      sangat_suka: [
        '"Lebih tinggi lagi!" {name} tertawa lepas di atas ayunan dan berlarian riang di rumput taman.',
        'Taman bermain sore ini benar-benar bikin {name} bahagia dan bertenaga!'
      ],
      suka: [
        '{name} bolak-balik naik perosotan dengan wajah gembira sementara kamu mengawasi di dekatnya.',
        'Udara segar di taman membuat kalian berdua sama-sama ceria.'
      ],
      biasa: [
        '{name} bermain ayunan sebentar lalu melihat kupu-kupu di taman.',
        'Jalan sore ke taman berjalan aman dan menyenangkan.'
      ],
      kurang_suka: [
        'Taman agak ramai sehingga {name} sempat malu-malu di awal.',
        'Matahari cukup terik, jadi kalian bermain sebentar lalu berteduh.'
      ],
      benci: [
        '{name} agak capek berlarian dan langsung minta digendong pulang.',
        'Walau singkat, {name} tetap senang diajak keluar rumah.'
      ]
    }
  },
  {
    id: 'balita_jajan',
    category: 'asuh_balita',
    label: 'Belikan Es Krim / Jajan',
    visualTone: 'gift',
    iconKey: 'gift',
    moneyCost: 20000,
    useLiquidMoney: true,
    minAge: 8,
    maxAge: 100,
    targetMinAge: 3,
    targetMaxAge: 5,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['materi', 'hangat'],
    habitSignals: ['peduli'],
    mode: 'instant',
    specialMechanic: 'care_balita',
    careProfile: {
      closeness: 9,
      trust: 2,
      statDelta: { kebahagiaan: 3 }
    },
    playerLine: 'Pilih rasa es krim atau jajanan sehat favoritmu ya, {name}!',
    reactions: {
      sangat_suka: [
        'Mata {name} langsung berbinar lebar melihat es krim cokelat! "Makasih banyak!" serunya riang.',
        '{name} melompat kegirangan menerima es krim dan langsung memeluk kakimu erat!'
      ],
      suka: [
        '{name} menikmati es krim pelan-pelan sambil tersenyum puas.',
        'Jajanan kecil ini langsung bikin suasana hati {name} cerah seharian!'
      ],
      biasa: [
        '{name} memakan jajannya dengan tenang.',
        '{name} senang mendapat camilan sore ini.'
      ],
      kurang_suka: [
        'Es krimnya sempat menetes sedikit, tapi {name} tetap menyukainya.',
        '{name} makan separuh dulu karena sudah kenyang.'
      ],
      benci: [
        '{name} hanya mencicipi sedikit, lalu menyerahkan sisanya padamu sambil tersenyum.',
        'Jajanannya disimpan sebagian untuk dimakan di rumah.'
      ]
    }
  },
  {
    id: 'balita_calistung',
    category: 'asuh_balita',
    label: 'Ajari Huruf & Angka Ringan',
    visualTone: 'calm',
    iconKey: 'book',
    minAge: 8,
    maxAge: 100,
    targetMinAge: 3,
    targetMaxAge: 5,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['mendalam', 'kreatif'],
    habitSignals: ['disiplin'],
    mode: 'instant',
    specialMechanic: 'care_balita',
    careProfile: {
      closeness: 5,
      trust: 2,
      statDelta: { disiplin: 3, kecerdasan: 1 }
    },
    playerLine: 'Ayo kita nyanyi A-B-C dan hitung jari tangan bareng ya, {name}!',
    reactions: {
      sangat_suka: [
        'Hebat! {name} sudah bisa menyebut huruf vokal dan berhitung satu sampai sepuluh dengan lantang!',
        '{name} bangga sekali saat berhasil menebak angka di kartu bergambar!'
      ],
      suka: [
        'Belajar sambil bernyanyi membuat {name} cepat menangkap huruf dan angka baru.',
        '{name} antusias mengikuti setiap kata yang kamu ucapkan.'
      ],
      biasa: [
        '{name} berhasil menirukan beberapa huruf sambil bermain kartu.',
        'Sesi belajar ringan berlangsung santai tanpa tekanan.'
      ],
      kurang_suka: [
        'Fokus {name} sempat teralihkan mainan, namun masih mau berhitung sampai lima.',
        'Pelan-pelan saja, {name} masih dalam tahap mengenal huruf.'
      ],
      benci: [
        '{name} tampak belum ingin belajar lama-lama, jadi kamu akhiri dengan tepuk tangan penyemangat.',
        'Kamu menutup sesi belajar dengan pujian lembut agar {name} tetap percaya diri.'
      ]
    }
  },
  {
    id: 'balita_doa',
    category: 'asuh_balita',
    label: 'Ajari Sopan Santun & Berdoa',
    visualTone: 'warm',
    iconKey: 'heart',
    minAge: 8,
    maxAge: 100,
    targetMinAge: 3,
    targetMaxAge: 5,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['religius', 'hangat'],
    habitSignals: ['berbakti', 'peduli'],
    mode: 'instant',
    specialMechanic: 'care_balita',
    careProfile: {
      closeness: 6,
      trust: 2,
      statDelta: { repKeluarga: 3, keimanan: 2 }
    },
    playerLine: 'Kalau dibantu bilang terima kasih ya {name}, dan yuk kita baca doa pendek sebelum makan.',
    reactions: {
      sangat_suka: [
        '{name} menirukan doa pendek dengan suara cadel yang menggemaskan dan langsung mengucap "terima kasih"!',
        'Keluarga sekitar tersenyum hangat melihat {name} belajar salim dan berbicara santun.'
      ],
      suka: [
        '{name} menangkupkan tangan kecilnya dan mengikuti bacaan doa dengan khusyuk.',
        'Kebiasaan sopan santun mulai tertanam lembut pada diri {name}.'
      ],
      biasa: [
        '{name} mengangguk patuh saat diingatkan mengucapkan tolong dan maaf.',
        'Latihan singkat hari ini berjalan dengan baik.'
      ],
      kurang_suka: [
        '{name} masih agak malu-malu mengucapkan salam, tapi tetap berusaha meniru.',
        'Butuh pengulangan lembut agar {name} ingat kata terima kasih.'
      ],
      benci: [
        '{name} sempat lupa kata doanya lalu tersenyum polos, kamu memeluknya dengan sabar.',
        'Kamu memberi contoh dengan sabar tanpa memaksa.'
      ]
    }
  },
  {
    id: 'balita_tantrum',
    category: 'asuh_balita',
    label: 'Tenangkan Saat Merajuk / Tantrum',
    visualTone: 'calm',
    iconKey: 'heart',
    minAge: 8,
    maxAge: 100,
    targetMinAge: 3,
    targetMaxAge: 5,
    roles: ['any'],
    locationMode: 'any',
    tasteTags: ['hangat', 'santai'],
    habitSignals: ['disiplin', 'peduli'],
    mode: 'instant',
    specialMechanic: 'care_balita',
    careProfile: {
      closeness: 5,
      trust: 5,
      statDelta: { disiplin: 3, stres: -1 }
    },
    playerLine: 'Tarik napas pelan dulu ya {name}... Aku di sini kok, pelan-pelan cerita kenapa sedih.',
    reactions: {
      sangat_suka: [
        'Kesabaranmu berhasil! Tangis {name} mereda, lalu ia memelukmu erat dan merasa aman.',
        '{name} akhirnya berhenti merajuk dan percaya penuh bahwa kamu selalu melindunginya.'
      ],
      suka: [
        'Dengan nada tenang dan pelukan hangat, emosi {name} perlahan reda.',
        '{name} menyeka air matanya dan mengangguk tenang.'
      ],
      biasa: [
        'Butuh beberapa menit menemani di sampingnya sampai {name} mau berbicara lagi.',
        'Suasana kembali kondusif berkat ketenanganmu.'
      ],
      kurang_suka: [
        '{name} masih sedikit cemberut, tapi sudah tidak menangis lagi.',
        'Lumayan menguji kesabaran, untung kamu tidak ikut terpancing emosi.'
      ],
      benci: [
        '{name} butuh waktu agak lama untuk tenang, namun akhirnya mau memelukmu.',
        'Keteguhan dan kelembutanmu tetap membangun rasa aman di hatinya.'
      ]
    }
  },

  // ----- C. TAMBAHAN AKSI KONTEKSTUAL ANAK SEKOLAH (6-12 th) -----
  {
    id: 'aktivitas_bantu_pr',
    category: 'aktivitas',
    label: 'Bantu PR & Belajar',
    visualTone: 'active',
    iconKey: 'book',
    minAge: 10,
    maxAge: 100,
    targetMinAge: 6,
    targetMaxAge: 12,
    roles: ['child', 'sibling', 'family'],
    locationMode: 'any',
    tasteTags: ['hangat', 'mendalam'],
    habitSignals: ['peduli', 'disiplin'],
    mode: 'instant',
    specialMechanic: 'care_balita',
    careProfile: {
      closeness: 6,
      trust: 3,
      statDelta: { disiplin: 2, kecerdasan: 1, kebahagiaan: 2 }
    },
    playerLine: 'Mana buku PR sekolahmu, {name}? Sini kita kerjakan bareng pelan-pelan.',
    reactions: {
      sangat_suka: [
        '"Oh jadi caranya begini! Gampang banget ternyata!" {name} tersenyum lega melihat semua PR-nya selesai rapi.',
        '{name} jadi makin semangat berangkat sekolah besok setelah belajar bareng kamu!'
      ],
      suka: [
        'PR matematika dan membaca {name} tuntas lebih cepat berkat bimbingan sabarmu.',
        '{name} berterima kasih dan merapikan tas sekolahnya dengan ceria.'
      ],
      biasa: [
        'Semua tugas sekolah {name} selesai tepat waktu.',
        'Kalian berhasil membereskan soal-soal latihan malam ini.'
      ],
      kurang_suka: [
        '{name} sempat mengantuk di tengah latihan, tapi akhirnya tuntas juga.',
        'Beberapa soal agak menantang, namun kalian selesaikan bersama.'
      ],
      benci: [
        '{name} sempat mengeluh PR-nya banyak, tapi lega setelah kamu bantu sampai selesai.',
        'Sesi belajar selesai meski sempat sedikit merengut.'
      ]
    }
  },

  // ----- D. DINAMIKA MANTAN & CO-PARENTING (npc.group === 'exes') -----
  {
    id: 'ex_sapa',
    category: 'mantan',
    label: 'Sapa Canggung / Tanya Kabar',
    visualTone: 'calm',
    iconKey: 'chat',
    minAge: 13,
    maxAge: 100,
    exOnly: true,
    roles: ['ex'],
    locationMode: 'any',
    tasteTags: ['santai'],
    habitSignals: [],
    mode: 'instant',
    specialMechanic: 'ex_sapa',
    playerLine: 'Hai {name}... lama nggak ngobrol. Apa kabar kamu sekarang?',
    reactions: {
      sangat_suka: ['Hai, kabarku baik banget! Senang juga masih bisa saling sapa baik-baik.', 'Alhamdulillah baik, kamu sendiri gimana kabarnya sekarang?'],
      suka: ['Baik kok, terima kasih sudah tanya kabar.', 'Lumayan baik, sibuk kegiatan harian saja.'],
      biasa: ['Baik.', 'Oke, sehat.'],
      kurang_suka: ['Pesanmu hanya terbaca (centang biru) tanpa balasan.', 'Singkat saja: baik, aku lagi sibuk.'],
      benci: ['Pesanmu hanya di-read tanpa balasan sedikit pun.', 'Aku rasa kita tidak perlu saling menyapa lagi.']
    }
  },
  {
    id: 'ex_stalk',
    category: 'mantan',
    label: 'Intip Medsos Mantan',
    visualTone: 'calm',
    iconKey: 'phone',
    minAge: 13,
    maxAge: 100,
    exOnly: true,
    roles: ['ex'],
    locationMode: 'any',
    tasteTags: ['santai'],
    habitSignals: [],
    mode: 'instant',
    specialMechanic: 'ex_stalk',
    playerLine: 'Kamu membuka profil media sosial {name} diam-diam tanpa meninggalkan jejak...',
    reactions: {
      sangat_suka: ['Kamu melihat unggahan terbarunya dengan tenang dan merasa sudah benar-benar move on.', 'Tidak ada lagi rasa sesak di dada; kamu tersenyum lega.'],
      suka: ['Profilnya tampak biasa saja, hatimu tetap tenang.', 'Kamu menutup aplikasinya dengan perasaan cukup lega.'],
      biasa: ['Tidak banyak pembaruan di berandanya.', 'Akunnya tampak jarang mengunggah sesuatu.'],
      kurang_suka: ['Melihatnya tampak sangat bahagia membuat pikiranmu sedikit galau.', 'Sekilas kenangan lama melintas dan membuat hatimu sedikit goyah.'],
      benci: ['Melihat foto bahagianya bikin dadamu terasa sesak dan suasana hati merosot.', 'Kamu menyesal sempat mengintip profilnya malam ini.']
    }
  },
  {
    id: 'ex_closure',
    category: 'mantan',
    label: 'Minta Maaf & Berdamai (Closure)',
    visualTone: 'warm',
    iconKey: 'heart',
    minAge: 13,
    maxAge: 100,
    exOnly: true,
    roles: ['ex'],
    locationMode: 'any',
    tasteTags: ['hangat', 'mendalam'],
    habitSignals: ['jujur'],
    mode: 'instant',
    specialMechanic: 'ex_closure',
    playerLine: '{name}, aku mau minta maaf soal kesalahan masa lalu. Aku harap kita bisa saling memaafkan dan melangkah tenang.',
    reactions: {
      sangat_suka: ['Terima kasih sudah mau jujur. Aku juga minta maaf, semoga kita sama-sama bahagia di jalan masing-masing.', 'Beban lama terasa terangkat. Aku sudah memaafkanmu sepenuh hati.'],
      suka: ['Terima kasih, aku hargai itikad baikmu. Mari kita tutup lembaran lama dengan damai.', 'Lega rasanya mendengar itu. Semoga hidupmu juga makin tenang.'],
      biasa: ['Oke, aku terima permintaan maafmu. Yang lalu biarlah berlalu.', 'Terima kasih sudah menyampaikan itu.'],
      kurang_suka: ['Aku masih butuh waktu, tapi aku hargai keberanianmu minta maaf.', 'Tidak mudah melupakan semuanya, tapi terima kasih sudah jujur.'],
      benci: ['Baiklah, aku dengar permintaan maafmu meski lukanya belum sepenuhnya hilang.', 'Cukup sampai di sini saja ya, semoga masing-masing bisa tenang.']
    }
  },
  {
    id: 'ex_balikan',
    category: 'mantan',
    label: 'Ajak Balikan',
    visualTone: 'warm',
    iconKey: 'spark',
    minAge: 13,
    maxAge: 100,
    exOnly: true,
    blockInPrison: true,
    roles: ['ex'],
    locationMode: 'any',
    tasteTags: ['romantis', 'mendalam'],
    habitSignals: [],
    mode: 'instant',
    specialMechanic: 'ex_balikan',
    playerLine: '{name}, jujur aku masih menyimpan rasa. Maukah kita memberi kesempatan kedua dan mulai dari awal?',
    reactions: {
      sangat_suka: ['Oke, kita coba mulai dari awal lagi ya dengan lebih dewasa.', 'Aku juga masih sering memikirkanmu. Ayo kita perbaiki bersama.'],
      suka: ['Boleh, tapi kali ini kita harus saling menjaga kepercayaan.', 'Aku mau mencoba lagi bersamamu.'],
      biasa: ['Maaf, kayaknya kita lebih baik tetap jadi masa lalu saja.', 'Aku belum yakin bisa mengulang hubungan kita lagi.'],
      kurang_suka: ['Maaf, aku sudah melangkah maju dan tidak ingin kembali.', 'Lebih baik kita cukup jadi kenalan baik saja.'],
      benci: ['Tidak. Aku sudah benar-benar menutup pintu itu.', 'Jangan berharap kita bisa kembali seperti dulu.']
    }
  },
  {
    id: 'ex_ungkit',
    category: 'mantan',
    label: 'Ungkit Masa Lalu / Sindir',
    visualTone: 'conflict',
    iconKey: 'bolt',
    minAge: 13,
    maxAge: 100,
    exOnly: true,
    roles: ['ex'],
    locationMode: 'any',
    tasteTags: ['konfrontatif'],
    habitSignals: ['cuek'],
    mode: 'instant',
    specialMechanic: 'ex_ungkit',
    playerLine: 'Lucu juga ya kalau ingat janji-janjimu dulu yang ujung-ujungnya berantakan, {name}.',
    reactions: {
      sangat_suka: ['Sudah lah, tidak ada gunanya terus saling menyalahkan sekarang.', 'Kalau cuma mau menyindir, lebih baik berhenti menghubungi aku.'],
      suka: ['Kamu masih saja membahas luka lama. Melelahkan sekali.', 'Jangan bersikap seolah cuma aku yang salah waktu itu!'],
      biasa: ['Terserah kamu mau bilang apa, aku malas berdebat lagi.', 'Topik ini cuma buang-buang energi.'],
      kurang_suka: ['Cukup! Kamu selalu memutarbalikkan cerita lama!', 'Menyebalkan sekali, ini alasan kita tidak cocok!'],
      benci: ['Jangan pernah hubungi aku lagi kalau cuma mau cari ribut!', 'Percakapan ini benar-benar beracun, aku muak!']
    }
  },
  {
    id: 'ex_blokir',
    category: 'mantan',
    label: 'Blokir / Buka Blokir Kontak',
    visualTone: 'conflict',
    iconKey: 'bolt',
    minAge: 13,
    maxAge: 100,
    exOnly: true,
    allowWhenBlocked: true,
    roles: ['ex'],
    locationMode: 'any',
    tasteTags: ['santai'],
    habitSignals: [],
    mode: 'instant',
    specialMechanic: 'ex_blokir',
    playerLine: 'Kamu mengubah pengaturan akses komunikasi untuk kontak {name}.',
    reactions: {
      sangat_suka: ['Status blokir kontak diperbarui.', 'Akses komunikasi berhasil diubah.'],
      suka: ['Status blokir kontak diperbarui.', 'Akses komunikasi berhasil diubah.'],
      biasa: ['Status blokir kontak diperbarui.', 'Akses komunikasi berhasil diubah.'],
      kurang_suka: ['Status blokir kontak diperbarui.', 'Akses komunikasi berhasil diubah.'],
      benci: ['Status blokir kontak diperbarui.', 'Akses komunikasi berhasil diubah.']
    }
  },
  // --- Sub-bagian Co-Parenting (HANYA jika punya anak bersama) ---
  {
    id: 'ex_bahas_anak',
    category: 'mantan',
    subSection: 'coparenting',
    label: 'Bahas Sekolah & Perkembangan Anak',
    visualTone: 'warm',
    iconKey: 'book',
    minAge: 15,
    maxAge: 100,
    exOnly: true,
    coParentingOnly: true,
    roles: ['ex'],
    locationMode: 'any',
    tasteTags: ['hangat', 'mendalam'],
    habitSignals: ['peduli', 'disiplin'],
    mode: 'instant',
    specialMechanic: 'ex_bahas_anak',
    playerLine: '{name}, aku mau koordinasi soal jadwal sekolah, kesehatan, dan perkembangan anak kita.',
    reactions: {
      sangat_suka: ['Terima kasih selalu peduli pada anak kita. Diskusi seperti ini bikin aku jauh lebih tenang.', 'Anak kita pasti senang tahu ayah dan ibunya tetap kompak memikirkan pendidikannya.'],
      suka: ['Bagus, ayo kita bagi jadwal antar dan pantau nilai sekolahnya bareng.', 'Makasih sudah menghubungi soal anak, ini sangat membantu.'],
      biasa: ['Oke, nanti kukirim kabar perkembangan sekolahnya minggu ini.', 'Baik, yang penting kebutuhan anak tetap prioritas.'],
      kurang_suka: ['Terima kasih sudah tanya, meski kita masih agak canggung ngobrol.', 'Baik, aku catat masukanmu untuk jadwal anak.'],
      benci: ['Demi anak, oke kita bahas seperlunya soal sekolahnya.', 'Aku hargai perhatianmu ke anak walau hubungan kita sudah usai.']
    }
  },
  {
    id: 'ex_nafkah',
    category: 'mantan',
    subSection: 'coparenting',
    label: 'Kirim Tambahan Biaya / Nafkah Anak',
    visualTone: 'gift',
    iconKey: 'gift',
    moneyCost: 1200000,
    useLiquidMoney: true,
    minAge: 15,
    maxAge: 100,
    exOnly: true,
    coParentingOnly: true,
    roles: ['ex'],
    locationMode: 'any',
    tasteTags: ['materi', 'hangat'],
    habitSignals: ['peduli', 'disiplin'],
    mode: 'instant',
    specialMechanic: 'ex_nafkah',
    playerLine: '{name}, ini aku kirim tambahan biaya kebutuhan dan tabungan sekolah anak kita.',
    reactions: {
      sangat_suka: ['Terima kasih banyak atas tanggung jawabmu. Biaya ini sangat membantu kebutuhan sekolah anak kita.', 'Aku sangat menghargai komitmenmu untuk masa depan anak kita.'],
      suka: ['Sudah kuterima dengan baik, terima kasih sudah selalu menafkahi anak kita.', 'Alhamdulillah, sangat meringankan biaya bulanan anak.'],
      biasa: ['Sudah masuk, terima kasih.', 'Oke, akan kupakai penuh untuk keperluan anak.'],
      kurang_suka: ['Terima kasih sudah memenuhi tanggung jawabmu untuk anak.', 'Sudah kuterima, semoga lancar terus rezekimu demi anak.'],
      benci: ['Sudah masuk. Terima kasih tetap bertanggung jawab sebagai orang tua.', 'Akan langsung kupakai untuk kebutuhan sekolah anak kita.']
    }
  },
  {
    id: 'ex_damai_anak',
    category: 'mantan',
    subSection: 'coparenting',
    label: 'Berdamai Demi Anak',
    visualTone: 'warm',
    iconKey: 'heart',
    minAge: 15,
    maxAge: 100,
    exOnly: true,
    coParentingOnly: true,
    roles: ['ex'],
    locationMode: 'any',
    tasteTags: ['hangat', 'mendalam'],
    habitSignals: ['peduli', 'jujur'],
    mode: 'instant',
    specialMechanic: 'ex_damai_anak',
    playerLine: '{name}, hubungan kita memang sudah selesai, tapi demi ketenangan anak kita, ayo kita saling menghormati tanpa drama.',
    reactions: {
      sangat_suka: ['Setuju sekali. Anak kita berhak tumbuh melihat orang tuanya tetap rukun dan saling menghargai.', 'Terima kasih sudah berbesar hati. Aku juga ingin suasana co-parenting kita jauh lebih damai.'],
      suka: ['Aku hargai sikap dewasamu. Mari kita utamakan kebahagiaan anak kita.', 'Pikiran yang sangat bijak. Ayo kita jaga komunikasi tetap sehat demi anak.'],
      biasa: ['Baiklah, aku setuju kita tidak perlu bertengkar lagi di depan anak.', 'Demi anak, aku siap menjaga hubungan tetap profesional dan tenang.'],
      kurang_suka: ['Butuh waktu, tapi aku setuju demi psikologis anak kita.', 'Oke, mari kita coba kurangi ketegangan demi anak.'],
      benci: ['Meski masih ada sisa kecewa, aku setuju anak tidak boleh jadi korban konflik kita.', 'Baik, kita jaga batas sopan demi anak.']
    }
  }
];

// ===== Registry Paket Modular (siap untuk Batch 2 & Batch 3) =====
const REGISTERED_PACKS = new Map([
  ['core_batch1', CORE_SOCIAL_INTERACTIONS],
  ['relasi_3_contextual', CONTEXTUAL_SOCIAL_INTERACTIONS]
]);

export function registerSocialInteractionPack(packId, interactions) {
  if (!packId || !Array.isArray(interactions)) return false;
  REGISTERED_PACKS.set(String(packId), interactions);
  return true;
}

export function getAllSocialInteractions() {
  const out = [];
  const seen = new Set();
  for (const list of REGISTERED_PACKS.values()) {
    for (const item of list) {
      if (!item?.id || seen.has(item.id)) continue;
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

export function getSocialInteractionById(id) {
  if (!id) return null;
  for (const list of REGISTERED_PACKS.values()) {
    const found = list.find((it) => it.id === id);
    if (found) return found;
  }
  return null;
}

export function getSocialCategoryMeta(categoryId) {
  return SOCIAL_CATEGORIES.find((c) => c.id === categoryId)
    || CONTEXTUAL_SOCIAL_CATEGORIES.find((c) => c.id === categoryId)
    || SOCIAL_CATEGORIES[0];
}
