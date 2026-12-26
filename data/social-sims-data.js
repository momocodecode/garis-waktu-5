// Katalog modular lapisan sosial ala The Sims: Mood, Sentiment, Compatibility & Nada Balasan ChatAja

export const NPC_MOODS = {
  tenang: { id: 'tenang', label: 'Tenang', tone: 'cyan' },
  senang: { id: 'senang', label: 'Senang', tone: 'mint' },
  lelah: { id: 'lelah', label: 'Lelah', tone: 'amber' },
  sensitif: { id: 'sensitif', label: 'Sensitif', tone: 'red' },
  bangga: { id: 'bangga', label: 'Bangga', tone: 'mint' },
  cemas: { id: 'cemas', label: 'Cemas', tone: 'amber' }
};

export const NPC_SENTIMENTS = {
  masih_kesal: { id: 'masih_kesal', label: 'Masih Kesal', tone: 'red', negative: true, defaultYears: 1 },
  canggung: { id: 'canggung', label: 'Canggung', tone: 'amber', negative: true, defaultYears: 1 },
  merasa_dihargai: { id: 'merasa_dihargai', label: 'Merasa Dihargai', tone: 'mint', negative: false, defaultYears: 2 },
  bangga: { id: 'bangga', label: 'Bangga Padamu', tone: 'mint', negative: false, defaultYears: 2 },
  terluka: { id: 'terluka', label: 'Tersinggung', tone: 'red', negative: true, defaultYears: 2 }
};

// Matriks kecocokan sifat pemain (state.char.traits) vs npc.trait
export const TRAIT_COMPATIBILITY = {
  hemat: {
    good: ['suportif', 'hangat', 'setia'],
    clash: ['gengsian', 'sombong', 'pengaruh buruk']
  },
  boros: {
    good: ['humoris', 'pengaruh buruk', 'sombong'],
    clash: ['pelit', 'keras kepala']
  },
  jujur: {
    good: ['setia', 'suportif', 'hangat'],
    clash: ['penjilat', 'pengaruh buruk', 'sombong']
  },
  berbakti: {
    good: ['hangat', 'suportif', 'setia'],
    clash: ['cuek', 'keras kepala']
  },
  peduli: {
    good: ['hangat', 'suportif', 'humoris', 'setia'],
    clash: ['cuek', 'emosional']
  },
  disiplin: {
    good: ['suportif', 'setia'],
    clash: ['pemalas', 'pengaruh buruk']
  },
  ambisius: {
    good: ['suportif', 'gengsian'],
    clash: ['pemalas', 'cuek']
  },
  ramah: {
    good: ['humoris', 'hangat', 'suportif'],
    clash: ['keras kepala', 'cuek', 'sombong']
  },
  cuek: {
    good: ['cuek', 'pemalas'],
    clash: ['emosional', 'posesif', 'hangat']
  }
};

export const CHAT_REPLY_TONES = {
  parents: [
    { id: 'warm', label: 'Hangat', replyText: 'Iya, makasih ya sudah ingatkan. Jaga kesehatan juga di rumah.', habit: 'berbakti', closeDelta: 5, trustDelta: 2, mood: 'senang', sentiment: 'merasa_dihargai' },
    { id: 'joke', label: 'Bercanda', replyText: 'Siap komandan! Lapor aman terkendali, jangan lupa sisakan yang enak.', habit: 'peduli', closeDelta: 4, trustDelta: 1, mood: 'senang', sentiment: null },
    { id: 'short', label: 'Singkat', replyText: 'Ok, nanti.', habit: 'cuek', closeDelta: -2, trustDelta: -1, mood: 'sensitif', sentiment: null }
  ],
  partner: [
    { id: 'warm', label: 'Hangat', replyText: 'Makasih ya sudah perhatian. Kamu juga jangan terlalu capek.', habit: 'peduli', closeDelta: 5, trustDelta: 3, mood: 'senang', sentiment: 'merasa_dihargai' },
    { id: 'joke', label: 'Bercanda', replyText: 'Haha boleh banget, asal traktiran pertamanya tetap jadi ya!', habit: 'peduli', closeDelta: 4, trustDelta: 1, mood: 'senang', sentiment: null },
    { id: 'short', label: 'Singkat', replyText: 'Iya, lagi sibuk.', habit: 'cuek', closeDelta: -3, trustDelta: -2, mood: 'sensitif', sentiment: 'canggung' }
  ],
  friends: [
    { id: 'warm', label: 'Hangat', replyText: 'Senang banget dapat kabar darimu! Kabari kalau ada waktu senggang.', habit: 'peduli', closeDelta: 4, trustDelta: 2, mood: 'senang', sentiment: 'merasa_dihargai' },
    { id: 'joke', label: 'Bercanda', replyText: 'Gas terus! Asal jangan wacana doang kayak biasa ya.', habit: null, closeDelta: 5, trustDelta: 1, mood: 'senang', sentiment: null },
    { id: 'short', label: 'Singkat', replyText: 'Sip, kabari aja.', habit: 'cuek', closeDelta: -2, trustDelta: 0, mood: 'tenang', sentiment: null }
  ],
  boss: [
    { id: 'warm', label: 'Sopan', replyText: 'Baik, terima kasih atas arahannya. Akan segera saya tindak lanjuti.', habit: 'disiplin', closeDelta: 3, trustDelta: 2, mood: 'bangga', sentiment: null },
    { id: 'joke', label: 'Santai', replyText: 'Siap! Tim aman, kopi juga aman untuk ngejar target.', habit: null, closeDelta: 1, trustDelta: -1, mood: 'tenang', sentiment: null },
    { id: 'short', label: 'Singkat', replyText: 'Baik, diproses.', habit: 'cuek', closeDelta: -1, trustDelta: 0, mood: 'tenang', sentiment: null }
  ]
};

export const SOCIAL_SIM_NARRATIVES = {
  help_task_tired: [
    'membuatkan secangkir teh hangat dan membantu merapikan meja. Wajahnya langsung tampak jauh lebih lega.',
    'mengambil alih pekerjaan rumah kecil yang menumpuk. Ia tersenyum lelah penuh terima kasih.'
  ],
  help_task_normal: [
    'membantu membereskan urusan kecil hari ini. Suasana jadi terasa lebih akrab dan ringan.',
    'ikut membantu tanpa diminta. Ia mengapresiasi perhatianmu.'
  ],
  ask_advice_good: [
    'memberi saran yang tenang dan masuk akal dari pengalamannya.',
    'mendengarkan masalahmu dengan sabar lalu berbagi sudut pandang baru yang menenangkan.'
  ],
  ask_advice_grumpy: [
    'menjawab singkat karena sedang banyak pikiran sendiri.',
    'tampak kurang fokus memberi saran karena suasana hatinya sedang kurang baik.'
  ],
  joke_hit: [
    'langsung tertawa lepas mendengar candaan recehmu.',
    'terkekeh sampai geleng-geleng kepala karena celotehanmu yang tepat sasaran.'
  ],
  joke_awkward: [
    'hanya tersenyum tipis dan suasana sempat terasa canggung beberapa detik.',
    'kurang masuk dengan candaanmu karena sedang tidak enak hati.'
  ],
  deep_talk_hit: [
    'berbagi cerita jujur tentang kekhawatiran dan harapannya. Kalian merasa jauh lebih saling memahami.',
    'membuka isi hatinya tanpa ragu. Obrolan panjang itu membuat beban di pundak sama-sama terasa ringan.'
  ],
  deep_talk_miss: [
    'masih ragu untuk bercerita terlalu dalam saat ini dan mengalihkan topik perlahan.',
    'menjawab seperlunya karena merasa belum siap membuka perasaan pribadi.'
  ],
  tease_hit: [
    'membalas ledekanmu dengan tawa dan dorongan pelan di bahu. Suasana jadi makin cair!',
    'ikutan tertawa menyadari candaan jahilmu dan tidak mengambil hati.'
  ],
  tease_backfire: [
    'terlihat tersinggung dengan ledekanmu dan raut wajahnya langsung berubah dingin.',
    'tidak menganggap candaan itu lucu dan langsung terdiam kesal.'
  ],
  apologize_ok: [
    'menghela napas pelan lalu menerima permintaan maafmu. Suasana canggung akhirnya mencair.',
    'mengangguk tenang dan berkata, "Iya, nggak apa-apa. Kita lupakan saja ya."'
  ],
  apologize_fail: [
    'masih butuh waktu sendiri dan belum sepenuhnya luluh oleh permintaan maafmu.',
    'menjawab datar bahwa ia masih sedikit kesal, meski sudah mau mendengarkanmu.'
  ]
};
