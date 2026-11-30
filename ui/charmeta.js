/* ===================================================================
   FIGHTER 2D — CHARACTER METADATA FOR UI (READ-ONLY)
   ui/charmeta.js
   =================================================================== */

'use strict';

const CHAR_META = {
  sawit: {
    id: 'sawit',
    tier: 'S',
    difficulty: 2, // ★★☆
    tagline: 'The King Of Sawit😎👑',
    desc: 'Petarung kelas berat dengan hyper armor, insting dodge otomatis, proyektil sawit beruntun, dan ledakan sawit raksasa.',
    skill: { key: 'U', name: 'Sawit 3 Jalur', text: 'Melempar proyektil bibit sawit menyebar di 3 jalur ketinggian.', cost: 20 },
    ult: { key: 'I', name: 'Buah Sawit Raksasa', text: 'Menggelindingkan buah kelapa sawit raksasa yang meledak beruntun (homing & bisa menabrak ULT lawan di tengah jalan).', cost: 50 },
    tags: ['Heavy', 'Zoning', 'Dodge']
  },
  madura: {
    id: 'madura',
    tier: 'S',
    difficulty: 3, // ★★★
    tagline: 'Pendekar Sarung Sakti',
    desc: 'Pendekar carok lincah bersenjatakan celurit tajam dan sarung sakti penarik lawan, penangkis proyektil, serta dodge otomatis.',
    skill: { key: 'U', name: 'Cambuk Sarung', text: 'Menjerat dan menarik musuh ke hadapan celurit dengan cambukan sarung.', cost: 20 },
    ult: { key: 'I', name: 'ULTI CAROK', text: 'Ular sarung meluncur membelit lawan (bisa menyergap ULT lawan di udara), dilanjutkan sabetan celurit brutal beruntun.', cost: 50 },
    tags: ['Rushdown', 'Pull', 'Dodge']
  },
  bro: {
    id: 'bro',
    tier: 'S',
    difficulty: 2, // ★★☆
    tagline: 'Penguasa Gravitasi Gelap',
    desc: 'Petarung mistis dengan tembakan bilah energi gelap dan manipulasi lubang hitam singularitas, plus dodge otomatis.',
    skill: { key: 'U', name: 'Dark Slash Wave', text: 'Meluncurkan tebasan energi gelap berputar horizontal.', cost: 20 },
    ult: { key: 'I', name: 'BLACK HOLE', text: 'Meluncurkan lubang hitam berjalan yang menyedot lawan & membelokkan/menabrak ULT musuh sebelum meledak supernova.', cost: 50 },
    tags: ['Zoning', 'Gravity', 'Dodge']
  },
  hashim: {
    id: 'hashim',
    tier: 'A',
    difficulty: 3, // ★★★
    tagline: 'Pemanggil Binatang Rimba',
    desc: 'Ahli pemanggil yang menumbuhkan pohon sawit tajam serta serudukan Badak Jawa penghantam tembok.',
    skill: { key: 'U', name: 'ATM Sawit & Badak', text: 'Menumbuhkan pohon sawit tajam (U), dilanjutkan badak seruduk (L).', cost: 20 },
    ult: { key: 'I', name: 'Jawa Beast Rampage', text: 'Kombinasi badak anti-udara dan letusan pohon sawit raksasa.', cost: 50 },
    tags: ['Summon', 'Anti-Air', 'Heavy']
  },
  default: {
    id: 'default',
    tier: 'C',
    difficulty: 1, // ★☆☆
    tagline: 'Petarung Jalanan Klasik',
    desc: 'Petarung seimbang dengan kombinasi pukulan dan tendangan lincah serta tembakan plasma.',
    skill: { key: 'U', name: 'Plasma Blast', text: 'Menembakkan proyektil bola plasma cepat ke depan.', cost: 20 },
    ult: { key: 'I', name: 'Mega Beam', text: 'Semburan laser beam plasma berdaya hancur tinggi.', cost: 50 },
    tags: ['All-Round', 'Beam']
  },
  patrick: {
    id: 'patrick',
    tier: 'C',
    difficulty: 1, // ★☆☆
    tagline: 'Bintang Laut Petir',
    desc: 'Petarung cepat berelemen listrik dengan pukulan tajam dan pancaran petir biru.',
    skill: { key: 'U', name: 'Spark Shot', text: 'Tembakan kilatan listrik berdaya kejut tinggi.', cost: 20 },
    ult: { key: 'I', name: 'Thunder Storm', text: 'Pancaran sinar laser listrik biru beruntun.', cost: 50 },
    tags: ['Speed', 'Energy']
  }
};

function getCharMeta(id, def) {
  if (CHAR_META[id]) return CHAR_META[id];
  // Generic fallback for any future characters
  return {
    id,
    tier: 'B',
    difficulty: 2,
    tagline: 'Petarung Tangguh',
    desc: 'Petarung handal dengan teknik serangan khas arena.',
    skill: { key: 'U', name: 'Skill Khusus', text: 'Melancarkan serangan skill khusus (20 energi).', cost: 20 },
    ult: { key: 'I', name: 'Jurus Pamungkas', text: 'Serangan pamungkas berkekuatan penuh (50 energi).', cost: 50 },
    tags: ['Fighter']
  };
}

function getCharStats(def) {
  const atk = (def && def.atk) || 1.0;
  const spd = (def && def.spd) || 1.0;
  // def is damage taken multiplier; smaller def = tougher defense
  const defVal = (def && def.def) ? (1.0 / def.def) : 1.0;

  // Normalization range: 0.85 -> 1.55 maps to 0.1 -> 1.0
  const norm = v => Math.max(0.1, Math.min(1.0, (v - 0.75) / 0.8));

  return {
    atkRaw: atk,
    spdRaw: spd,
    defRaw: defVal,
    atkNorm: norm(atk),
    spdNorm: norm(spd),
    defNorm: norm(defVal)
  };
}

if (typeof window !== 'undefined') {
  window.CHAR_META = CHAR_META;
  window.getCharMeta = getCharMeta;
  window.getCharStats = getCharStats;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CHAR_META, getCharMeta, getCharStats };
}

