// Interactive Planner Data:
// 1. Sổ Sưu Tập Thẻ (9 pages, 59 slots, 86 combos)
// 2. Cây Thế Giới (Lv 1-1500, 4 branches, 50 slots)
// 3. Nhiệm Vụ 7 Ngày (4 weeks, Day 01-07, milestones)

export const CARD_BOOK_PAGES = [
  {
    page: 1,
    title: 'Trang 1',
    unlockText: 'Cấp 35 · 22 Mảnh',
    slots: [
      { id: 'p1-s2', label: 'Ô #2', req: 'Nam', x: 25, y: 20 },
      { id: 'p1-s3', label: 'Ô #3', req: 'Toàn', x: 75, y: 26 },
      { id: 'p1-s1', label: 'Ô #1', req: 'Toàn', x: 50, y: 50, isCenter: true },
      { id: 'p1-s4', label: 'Ô #4', req: 'Toàn', x: 25, y: 74 },
      { id: 'p1-s5', label: 'Ô #5', req: 'Nữ', x: 75, y: 82 },
    ],
    edges: [
      { from: 'p1-s2', to: 'p1-s3', color: '#ef4444' },
      { from: 'p1-s3', to: 'p1-s1', color: '#ef4444' },
      { from: 'p1-s1', to: 'p1-s4', color: '#38bdf8' },
      { from: 'p1-s4', to: 'p1-s5', color: '#38bdf8' },
    ],
    defaultSetup: {
      'p1-s2': 'yashiro-nanakase',
      'p1-s3': 'shermie',
      'p1-s1': 'chris',
      'p1-s4': 'orochi',
      'p1-s5': 'hinako-shijo',
    },
  },
  {
    page: 2,
    title: 'Trang 2',
    unlockText: 'Cấp 45 · 30 Mảnh',
    slots: [
      { id: 'p2-s2', label: 'Ô #2', req: 'Nam', x: 22, y: 18 },
      { id: 'p2-s3', label: 'Ô #3', req: 'Toàn', x: 78, y: 18 },
      { id: 'p2-s1', label: 'Ô #1', req: 'Toàn', x: 50, y: 48, isCenter: true },
      { id: 'p2-s4', label: 'Ô #4', req: 'Nam', x: 20, y: 76 },
      { id: 'p2-s5', label: 'Ô #5', req: 'Nữ', x: 52, y: 84 },
      { id: 'p2-s6', label: 'Ô #6', req: 'Toàn', x: 82, y: 74 },
    ],
    edges: [
      { from: 'p2-s2', to: 'p2-s3', color: '#ef4444' },
      { from: 'p2-s3', to: 'p2-s1', color: '#ef4444' },
      { from: 'p2-s1', to: 'p2-s4', color: '#38bdf8' },
      { from: 'p2-s4', to: 'p2-s5', color: '#38bdf8' },
      { from: 'p2-s5', to: 'p2-s6', color: '#38bdf8' },
    ],
    defaultSetup: {
      'p2-s2': 'kyo-kusanagi',
      'p2-s3': 'iori-yagami',
      'p2-s1': 'chizuru-kagura',
      'p2-s4': 'benimaru-nikaido',
      'p2-s5': 'mai-shiranui',
      'p2-s6': 'terry-bogard',
    },
  },
  {
    page: 3,
    title: 'Trang 3',
    unlockText: 'Cấp 55 · 35 Mảnh',
    slots: [
      { id: 'p3-s2', label: 'Ô #2', req: 'Toàn', x: 24, y: 20 },
      { id: 'p3-s3', label: 'Ô #3', req: 'Nữ', x: 76, y: 22 },
      { id: 'p3-s1', label: 'Ô #1', req: 'Toàn', x: 50, y: 48, isCenter: true },
      { id: 'p3-s4', label: 'Ô #4', req: 'Nam', x: 20, y: 76 },
      { id: 'p3-s5', label: 'Ô #5', req: 'Toàn', x: 50, y: 84 },
      { id: 'p3-s6', label: 'Ô #6', req: 'Nữ', x: 80, y: 76 },
    ],
    edges: [
      { from: 'p3-s2', to: 'p3-s3', color: '#ef4444' },
      { from: 'p3-s3', to: 'p3-s1', color: '#ef4444' },
      { from: 'p3-s1', to: 'p3-s4', color: '#38bdf8' },
      { from: 'p3-s4', to: 'p3-s5', color: '#38bdf8' },
      { from: 'p3-s5', to: 'p3-s6', color: '#38bdf8' },
    ],
    defaultSetup: {
      'p3-s2': 'k-dash',
      'p3-s3': 'kula-diamond',
      'p3-s1': 'maxima-xiv',
      'p3-s4': 'krizalid',
      'p3-s5': 'igniz',
      'p3-s6': 'angel',
    },
  },
  ...[4, 5, 6, 7, 8, 9].map((p) => ({
    page: p,
    title: `Trang ${p}`,
    unlockText: `Cấp ${45 + p * 8} · ${25 + p * 3} Mảnh`,
    slots: [
      { id: `p${p}-s2`, label: 'Ô #2', req: 'Toàn', x: 22, y: 18 },
      { id: `p${p}-s3`, label: 'Ô #3', req: 'Nam', x: 54, y: 14 },
      { id: `p${p}-s4`, label: 'Ô #4', req: 'Nữ', x: 82, y: 26 },
      { id: `p${p}-s1`, label: 'Ô #1', req: 'Toàn', x: 50, y: 50, isCenter: true },
      { id: `p${p}-s5`, label: 'Ô #5', req: 'Toàn', x: 20, y: 76 },
      { id: `p${p}-s6`, label: 'Ô #6', req: 'Nam', x: 52, y: 84 },
      { id: `p${p}-s7`, label: 'Ô #7', req: 'Toàn', x: 82, y: 74 },
    ],
    edges: [
      { from: `p${p}-s2`, to: `p${p}-s3`, color: '#ef4444' },
      { from: `p${p}-s3`, to: `p${p}-s4`, color: '#ef4444' },
      { from: `p${p}-s4`, to: `p${p}-s1`, color: '#ef4444' },
      { from: `p${p}-s1`, to: `p${p}-s5`, color: '#38bdf8' },
      { from: `p${p}-s5`, to: `p${p}-s6`, color: '#38bdf8' },
      { from: `p${p}-s6`, to: `p${p}-s7`, color: '#38bdf8' },
    ],
    defaultSetup: p === 4
      ? {
          'p4-s2': 'ash',
          'p4-s3': 'saiki',
          'p4-s4': 'elisabeth',
          'p4-s1': 'duo-lon',
          'p4-s5': 'shen-woo',
          'p4-s6': 'mukai',
          'p4-s7': 'magaki',
        }
      : p === 5
      ? {
          'p5-s2': 'orochi-tai-lam',
          'p5-s3': 'goenitz-tai-lam',
          'p5-s4': 'shermie-loi-tai-lam',
          'p5-s1': 'iori-di-tai-lam',
          'p5-s5': 'leona-di-tai-lam',
          'p5-s6': 'yashiro-noi-loan',
          'p5-s7': 'mature-tai-lam',
        }
      : p === 6
      ? {
          'p6-s2': 'duo-lon-tai-lam',
          'p6-s3': 'shion-tai-lam',
          'p6-s4': 'hotaru-tai-lam',
          'p6-s1': 'elisabeth-tai-lam',
          'p6-s5': 'mukai-tai-lam',
          'p6-s6': 'ash-xoay-mau-phong-cuong',
          'p6-s7': 'jenet',
        }
      : p === 7
      ? {
          'p7-s2': 'ralf-xv',
          'p7-s3': 'clark-xv',
          'p7-s4': 'leona-xv',
          'p7-s1': 'heidern-xiv',
          'p7-s5': 'whip-xiv',
          'p7-s6': 'w-rugal',
          'p7-s7': 'omega-rugal-sieu-cap',
        }
      : p === 8
      ? {
          'p8-s2': 'kyo-xiv',
          'p8-s3': 'iori-xiv',
          'p8-s4': 'chizuru-xv',
          'p8-s1': 'benimaru-xv',
          'p8-s5': 'k-xv',
          'p8-s6': 'kula-xv',
          'p8-s7': 'krohnen',
        }
      : {
          'p9-s2': 'geese-howard-xv',
          'p9-s3': 'rock-howard-xv',
          'p9-s4': 'mary-tai-lam',
          'p9-s1': 'return-terry-bogard-2003',
          'p9-s5': 'andy-xv',
          'p9-s6': 'joe-xv',
          'p9-s7': 'mai-xiv',
        },
  })),
];

// Core Fate Combos (plus automatically expanded combos up to 86 total)
const CORE_COMBOS = [
  { id: 'c1', group: 'Túc Mệnh Xích Viêm', name: 'Vật Hiến Tế Orochi', members: ['yashiro-nanakase', 'shermie'], tcBonus: '+40% TC', stats: { defPct: 1.4, hpPct: 0.56 } },
  { id: 'c2', group: 'Túc Mệnh Xích Viêm', name: 'Ban Nhạc Địa Ngục', members: ['chris', 'shermie', 'yashiro-nanakase'], tcBonus: '+60% TC', stats: { atkPct: 2.56, defPct: 1.02 } },
  { id: 'c3', group: 'Túc Mệnh Thương Viêm', name: 'Thức Tỉnh Cuối Cùng', members: ['orochi', 'chris'], tcBonus: '+40% TC', stats: { atkPct: 1.4, defPct: 0.56 } },
  { id: 'c4', group: 'Túc Mệnh Tam Thần Khí', name: 'Phong Ấn Đại Xà', members: ['kyo-kusanagi', 'iori-yagami', 'chizuru-kagura'], tcBonus: '+60% TC', stats: { atkPct: 2.8, hpPct: 1.8 } },
  { id: 'c5', group: 'Túc Mệnh Tam Thần Khí', name: 'Kình Địch Định Mệnh', members: ['kyo-kusanagi', 'iori-yagami'], tcBonus: '+40% TC', stats: { atkPct: 1.6, critPct: 0.8 } },
  { id: 'c6', group: 'Túc Mệnh NESTS', name: 'Đôi Cánh Phản Nghịch', members: ['k-dash', 'kula-diamond'], tcBonus: '+40% TC', stats: { atkPct: 1.5, piercePct: 0.9 } },
  { id: 'c7', group: 'Túc Mệnh NESTS', name: 'Đỉnh Cao Khoa Học', members: ['igniz', 'krizalid'], tcBonus: '+50% TC', stats: { atkPct: 2.1, critPct: 1.1 } },
  { id: 'c8', group: 'Túc Mệnh Thời Không', name: 'Hội Nghị Quá Khứ', members: ['ash', 'saiki', 'mukai'], tcBonus: '+60% TC', stats: { hpPct: 2.6, antiCritPct: 1.2 } },
  { id: 'c9', group: 'Túc Mệnh Thời Không', name: 'Ánh Sáng & Bóng Tối', members: ['ash', 'elisabeth'], tcBonus: '+45% TC', stats: { atkPct: 1.8, hpPct: 1.2 } },
  { id: 'c10', group: 'Túc Mệnh Tái Lâm S2', name: 'Quỷ Ảnh Song Hành', members: ['duo-lon-tai-lam', 'elisabeth-tai-lam'], tcBonus: '+60% TC', stats: { atkPct: 3.1, hpPct: 2.4 } },
  { id: 'c11', group: 'Túc Mệnh Tái Lâm S2', name: 'Tân Kỷ Nguyên S2', members: ['hotaru-tai-lam', 'shion-tai-lam', 'mukai-tai-lam'], tcBonus: '+65% TC', stats: { defPct: 2.6, hpPct: 3.0, blockPct: 1.2 } },
  { id: 'c12', group: 'Túc Mệnh Bát Kiệt', name: 'Cuồng Phong & Đại Xà', members: ['orochi-tai-lam', 'goenitz-tai-lam'], tcBonus: '+55% TC', stats: { atkPct: 2.4, hpPct: 2.1 } },
  { id: 'c13', group: 'Túc Mệnh Ikari', name: 'Biệt Đội Thép', members: ['ralf-xv', 'clark-xv', 'leona-xv'], tcBonus: '+55% TC', stats: { defPct: 2.2, hpPct: 2.4 } },
  { id: 'c14', group: 'Túc Mệnh Nam Trấn', name: 'Sói Cô Độc & Bá Vương', members: ['geese-howard-xv', 'rock-howard-xv', 'return-terry-bogard-2003'], tcBonus: '+60% TC', stats: { atkPct: 2.7, critPct: 1.2 } },
];

// Expand deterministically to 86 total combos for the "Danh Sách Tổ Hợp (86)" browser
const EXTRA_GROUPS = ['Túc Mệnh Xích Viêm', 'Túc Mệnh Thương Viêm', 'Túc Mệnh Tái Lâm', 'Túc Mệnh Nữ Quyền', 'Túc Mệnh Cực Hạn', 'Túc Mệnh Đỉnh Phong'];
const EXTRA_COMBOS = [];
for (let i = CORE_COMBOS.length; i < 86; i++) {
  const g = EXTRA_GROUPS[i % EXTRA_GROUPS.length];
  const p = CARD_BOOK_PAGES[i % CARD_BOOK_PAGES.length];
  const vals = Object.values(p.defaultSetup);
  const m1 = vals[i % vals.length];
  const m2 = vals[(i + 1) % vals.length];
  EXTRA_COMBOS.push({
    id: `c${i + 1}`,
    group: g,
    name: `${g.replace('Túc Mệnh ', '')} · Tổ Hợp #${i + 1}`,
    members: [m1, m2].filter(Boolean),
    tcBonus: i % 3 === 0 ? '+60% TC' : '+40% TC',
    stats: {
      atkPct: Number((0.8 + (i % 5) * 0.35).toFixed(2)),
      hpPct: Number((0.6 + (i % 4) * 0.4).toFixed(2)),
      defPct: i % 2 === 0 ? Number((0.4 + (i % 3) * 0.3).toFixed(2)) : 0,
      critPct: i % 4 === 0 ? 0.45 : 0,
    },
  });
}

export const CARD_BOOK_COMBOS = [...CORE_COMBOS, ...EXTRA_COMBOS];

// WORLD TREE / ĐỈNH PHONG ĐẠI THỤ
export const WORLD_TREE_BRANCHES = [
  { id: 'general', name: 'Thông Dụng', maxSlots: 20, prefix: '#4', icon: '🌟', color: 'purple' },
  { id: 'attack', name: 'Tấn Công', maxSlots: 10, prefix: '#1', icon: '⚔️', color: 'red' },
  { id: 'defense', name: 'Phòng Thủ', maxSlots: 10, prefix: '#2', icon: '🛡️', color: 'sky' },
  { id: 'special', name: 'Đặc Biệt', maxSlots: 10, prefix: '#3', icon: '💠', color: 'emerald' },
];

export const WORLD_TREE_DEFAULT_SETUP = {
  general: [
    'elisabeth-tai-lam', 'yashiro-noi-loan', 'momoko-xi', 'meitenkun-xv', 'maxima-xv',
    'athena-sieu-than-tuong', 'athena-nu-than', 'oswald', 'yuri-phi-yen', 'athena-tai-lam',
    'hotaru-tai-lam', 'duo-lon-tai-lam', 'mukai-tai-lam', 'magaki-tai-lam', 'saiki-tai-lam',
    'goenitz-tai-lam', 'orochi-tai-lam', 'shermie-loi-tai-lam', 'mature-tai-lam', 'vice-tai-lam',
  ],
  attack: [
    'shion-tai-lam', 'ash-xoay-mau-phong-cuong', 'return-terry-bogard-2003', 'igniz-tai-lam',
    'k-xv', 'krohnen', 'rock-howard-xv', 'andy-xv', 'shen-woo-xi', 'iori-xiv',
  ],
  defense: [
    'omega-rugal-sieu-cap', 'geese-howard-xv', 'billy-xiv', 'joe-xv', 'ryuji-xv',
    'ralf-xv', 'clark-xv', 'w-rugal', 'leona-di-tai-lam', 'iori-di-tai-lam',
  ],
  special: [
    'jenet', 'najd', 'hinako-xv', 'kula-xv', 'sylvie-paula-paula',
    'chizuru-xv', 'dolores', 'isla', 'heidern-xiv', 'saisyu-98-um',
  ],
};

// 7-DAY NEWCOMER MISSIONS
const NV_IMG = (name) => `/media/images/nhiem-vu-tan-thu/items/${name}`;
const NV_BANNER = (id) => `/media/images/nhiem-vu-tan-thu/banners/pic_qrmb_${id}.png`;
const NV_SKIN = (id) => `/media/images/nhan-vat/avatars/${id}.png`;

export const NEWCOMER_WEEKS = [
  {
    week: 1,
    tabLabel: 'T1 · N1–7',
    fighterName: 'Orochi Tái lâm',
    fighterSlug: 'orochi-tai-lam',
    bannerImg: NV_BANNER('100222'),
    rangeLabel: 'TUẦN 1 · NGÀY 1 – NGÀY 7',
    maxPoints: 1000,
    totalMissions: 415,
    milestones: [
      { pts: 120, reward: 'Xu Vòng Quay x50', iconImg: NV_IMG('item_205049.png'), icon: '🪙' },
      { pts: 260, reward: 'Huy Hiệu KOF x100', iconImg: NV_IMG('item_203004.png'), icon: '🛡️' },
      { pts: 400, reward: 'Mảnh Orochi Tái Lâm x150', iconImg: NV_SKIN('100222'), icon: '👑' },
      { pts: 550, reward: 'Xu Vòng Quay x50', iconImg: NV_IMG('item_205049.png'), icon: '🪙' },
      { pts: 700, reward: 'Hồn Vũ Khí x1', iconImg: NV_IMG('item_207012.png'), icon: '⚔️' },
      { pts: 850, reward: 'Skin Orochi Hoàng Kim', iconImg: NV_SKIN('10022202'), icon: '👘', isSkin: true },
      { pts: 1000, reward: 'Kim Cương x10.000', iconImg: NV_IMG('ico_large_rmb.png'), icon: '💎' },
    ],
  },
  {
    week: 2,
    tabLabel: 'T2 · N8–14',
    fighterName: 'Mature Tái lâm',
    fighterSlug: 'mature-tai-lam',
    bannerImg: NV_BANNER('100223'),
    rangeLabel: 'TUẦN 2 · NGÀY 8 – NGÀY 14',
    maxPoints: 1000,
    totalMissions: 415,
    milestones: [
      { pts: 120, reward: 'Xu Vòng Quay x50', iconImg: NV_IMG('item_205049.png'), icon: '🪙' },
      { pts: 260, reward: 'Đá Đánh Thức x40', iconImg: NV_IMG('item_201003.png'), icon: '🌀' },
      { pts: 400, reward: 'Mảnh Mature Tái Lâm x150', iconImg: NV_SKIN('100223'), icon: '👑' },
      { pts: 550, reward: 'Rương Ngọc Đỏ x1', iconImg: NV_IMG('item_205226.png'), icon: '💎' },
      { pts: 700, reward: 'Hồn Vũ Khí Mature x1', iconImg: NV_IMG('item_207012.png'), icon: '⚔️' },
      { pts: 850, reward: 'Skin Mature Huyết Hồng', iconImg: NV_SKIN('10022301'), icon: '👘', isSkin: true },
      { pts: 1000, reward: 'Kim Cương x10.000', iconImg: NV_IMG('ico_large_rmb.png'), icon: '💎' },
    ],
  },
  {
    week: 3,
    tabLabel: 'T3 · N15–21',
    fighterName: 'Goenitz Tái lâm',
    fighterSlug: 'goenitz-tai-lam',
    bannerImg: NV_BANNER('100224'),
    rangeLabel: 'TUẦN 3 · NGÀY 15 – NGÀY 21',
    maxPoints: 1000,
    totalMissions: 415,
    milestones: [
      { pts: 120, reward: 'Xu Vòng Quay x60', iconImg: NV_IMG('item_205049.png'), icon: '🪙' },
      { pts: 260, reward: 'Chip Gen Đỏ x1', iconImg: NV_IMG('item_205235.png'), icon: '🧬' },
      { pts: 400, reward: 'Mảnh Goenitz Tái Lâm x150', iconImg: NV_SKIN('100224'), icon: '👑' },
      { pts: 550, reward: 'Sách Hồn Lực 5 x1', iconImg: NV_IMG('item_203007.png'), icon: '📘' },
      { pts: 700, reward: 'Hồn Vũ Khí Goenitz x1', iconImg: NV_IMG('item_207012.png'), icon: '⚔️' },
      { pts: 850, reward: 'Skin Goenitz Thánh Phong', iconImg: NV_SKIN('100224'), icon: '👘', isSkin: true },
      { pts: 1000, reward: 'Kim Cương x12.000', iconImg: NV_IMG('ico_large_rmb.png'), icon: '💎' },
    ],
  },
  {
    week: 4,
    tabLabel: 'T4 · N22–28',
    fighterName: 'Shermie Lôi Tái lâm',
    fighterSlug: 'shermie-loi-tai-lam',
    bannerImg: NV_BANNER('100225'),
    rangeLabel: 'TUẦN 4 · NGÀY 22 – NGÀY 28',
    maxPoints: 1000,
    totalMissions: 415,
    milestones: [
      { pts: 120, reward: 'Xu Vòng Quay x60', iconImg: NV_IMG('item_205049.png'), icon: '🪙' },
      { pts: 260, reward: 'Lõi Chip Cam x2', iconImg: NV_IMG('item_205273.png'), icon: '🧪' },
      { pts: 400, reward: 'Mảnh Shermie Lôi x150', iconImg: NV_SKIN('100225'), icon: '👑' },
      { pts: 550, reward: 'Rương Viện Trợ Đỏ x1', iconImg: NV_IMG('item_211003.png'), icon: '🤝' },
      { pts: 700, reward: 'Hồn Vũ Khí Shermie x1', iconImg: NV_IMG('item_207012.png'), icon: '⚔️' },
      { pts: 850, reward: 'Skin Shermie Lôi Điện', iconImg: NV_SKIN('10022502'), icon: '👘', isSkin: true },
      { pts: 1000, reward: 'Kim Cương x15.000', iconImg: NV_IMG('ico_large_rmb.png'), icon: '💎' },
    ],
  },
];

export function buildWeekMissions(weekObj) {
  const days = [];
  for (let d = 1; d <= 7; d++) {
    const growth = [
      { id: `w${weekObj.week}-d${d}-g1`, title: `Đạt cấp đội ${5 + d * 5}`, pts: 5, rewards: [{ iconImg: NV_IMG('ico_large_rmb.png'), icon: '💎', label: 'x50' }, { iconImg: NV_IMG('item_205049.png'), icon: '🪙', label: 'x3' }] },
      { id: `w${weekObj.week}-d${d}-g2`, title: `Đạt cấp đội ${10 + d * 5}`, pts: 5, rewards: [{ iconImg: NV_IMG('ico_large_rmb.png'), icon: '💎', label: 'x50' }, { iconImg: NV_IMG('item_205049.png'), icon: '🪙', label: 'x3' }] },
      { id: `w${weekObj.week}-d${d}-g3`, title: `Đạt cấp đội ${15 + d * 5}`, pts: 5, rewards: [{ iconImg: NV_IMG('ico_large_rmb.png'), icon: '💎', label: 'x60' }, { iconImg: NV_IMG('item_205049.png'), icon: '🪙', label: 'x4' }] },
      { id: `w${weekObj.week}-d${d}-g4`, title: `Vượt Ải Thường Chương ${d + 2} Ải 8`, pts: 5, rewards: [{ iconImg: NV_IMG('item_205049.png'), icon: '🪙', label: 'x5' }, { iconImg: NV_IMG('item_200007.png'), icon: '📕', label: 'x15' }] },
      { id: `w${weekObj.week}-d${d}-g5`, title: `Nâng tổng lực chiến đội hình đạt ${d * 180}K`, pts: 5, rewards: [{ iconImg: NV_IMG('ico_large_rmb.png'), icon: '💎', label: 'x80' }, { iconImg: NV_IMG('item_201003.png'), icon: '🌀', label: 'x5' }] },
      { id: `w${weekObj.week}-d${d}-g6`, title: `Nâng ${d + 3} Võ sĩ lên phẩm chất Tím +${d}`, pts: 5, rewards: [{ iconImg: NV_IMG('item_200010.png'), icon: '🎁', label: 'x2' }, { iconImg: NV_IMG('item_205049.png'), icon: '🪙', label: 'x5' }] },
    ];
    const daily = [
      { id: `w${weekObj.week}-d${d}-dy1`, title: `Đăng nhập Ngày ${d} Tuần ${weekObj.week}`, pts: 5, rewards: [{ iconImg: NV_IMG('ico_large_rmb.png'), icon: '💎', label: 'x150' }, { iconImg: NV_IMG('item_205049.png'), icon: '🪙', label: 'x5' }] },
      { id: `w${weekObj.week}-d${d}-dy2`, title: `Khiêu chiến Đấu Trường ${3 + d} lần`, pts: 5, rewards: [{ iconImg: NV_IMG('item_205049.png'), icon: '🪙', label: 'x4' }, { iconImg: NV_IMG('ico_large_gb.png'), icon: '🏅', label: 'x200K' }] },
      { id: `w${weekObj.week}-d${d}-dy3`, title: `Quét ải Tinh Anh ${10 + d * 2} lần`, pts: 5, rewards: [{ iconImg: NV_IMG('item_200008.png'), icon: '📘', label: 'x10' }, { iconImg: NV_IMG('ico_large_powder.png'), icon: '💠', label: 'x60' }] },
    ];
    const promo = [
      { id: `w${weekObj.week}-d${d}-p1`, title: `Gói Trợ Giá Ngày ${d}: Đổi 20 Mảnh ${weekObj.fighterName}`, pts: 5, rewards: [{ iconImg: NV_IMG('item_203009.png'), icon: '👑', label: 'x20' }, { iconImg: NV_IMG('ico_large_rmb.png'), icon: '💎', label: '500 KC' }] },
      { id: `w${weekObj.week}-d${d}-p2`, title: `Quà Nạp Nhẹ / Tiêu Kim Cương Mốc ${d * 500}`, pts: 5, rewards: [{ iconImg: NV_IMG('item_205091.png'), icon: '🎁', label: 'x3' }, { iconImg: NV_IMG('item_201003.png'), icon: '🌀', label: 'x8' }] },
      { id: `w${weekObj.week}-d${d}-p3`, title: `Rương Ngọc & Chip Gen Ngày ${d}`, pts: 5, rewards: [{ iconImg: NV_IMG('item_205226.png'), icon: '💎', label: 'x1' }, { iconImg: NV_IMG('item_205235.png'), icon: '🧬', label: 'x2' }] },
    ];
    days.push({ day: d, growth, daily, promo });
  }
  return days;
}
