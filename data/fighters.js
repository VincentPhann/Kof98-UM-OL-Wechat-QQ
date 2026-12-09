// Fighter data is stored server-side and loaded dynamically via encoded API
const _K = new TextEncoder().encode('kof98_cn_2026_key');
const _cache = new Map();

function _decodePayload(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i) ^ _K[i % _K.length];
  }
  return JSON.parse(new TextDecoder().decode(out));
}

export const FIGHTERS = [];
export const FIGHTER_BY_SLUG = {};

const SLUG_ALIAS = {
  kyo: 'kyo-kusanagi', iori: 'iori-yagami', terry: 'terry-bogard',
  leona: 'leona-heidern', mai: 'mai-shiranui', chizuru: 'chizuru-kagura',
  robert: 'robert-garcia', k: 'k-dash', kula: 'kula-diamond',
  rugal: 'rugal-bernstein', geese: 'geese-howard', 'chris-viem': 'orochi-chris',
  'shermie-loi': 'orochi-shermie', 'yashiro-dat': 'orochi-yashiro',
  yashiro: 'yashiro-nanakase', daimon: 'goro-daimon', shingo: 'shingo-yabuki',
  kensou: 'sie-kensou', chin: 'chin-gentsai', kim: 'kim-kaphwan',
  chang: 'chang-koehan', choi: 'choi-bounge', jhun: 'jhun-hoon',
  andy: 'andy-bogard', joe: 'joe-higashi', kasumi: 'kasumi-todoh',
  hinako: 'hinako-shijo', xiangfei: 'li-xiangfei', eiji: 'eiji-kisaragi',
  ryo: 'ryo-sakazaki', takuma: 'takuma-sakazaki', mary: 'blue-mary',
  ryuji: 'ryuji-yamazaki', billy: 'billy-kane', ralf: 'ralf-jones',
  clark: 'clark-still', athena: 'athena-asamiya', yuri: 'yuri-sakazaki',
  benimaru: 'benimaru-nikaido', saisyu: 'saisyu-kusanagi',
  'iori-di': 'orochi-iori', 'leona-di': 'orochi-leona',
};

let _initPromise = null;
export async function initFighters() {
  if (FIGHTERS.length > 0) return FIGHTERS;
  if (_initPromise) return _initPromise;
  _initPromise = (async () => {
    try {
      const res = await fetch('/api/roster');
      if (!res.ok) return FIGHTERS;
      const json = await res.json();
      const list = json?.p ? _decodePayload(json.p) : [];
      FIGHTERS.push(...list);
      for (const f of FIGHTERS) {
        FIGHTER_BY_SLUG[f.slug] = f;
      }
    } catch {
      // ignore
    }
    return FIGHTERS;
  })();
  return _initPromise;
}

export function resolveFighter(slug) {
  return FIGHTER_BY_SLUG[slug] || FIGHTER_BY_SLUG[SLUG_ALIAS[slug]] || null;
}

export async function fetchFighterPrivate(slug) {
  if (_cache.has(slug)) return _cache.get(slug);
  try {
    const res = await fetch('/api/fighter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const data = json?.p ? _decodePayload(json.p) : null;
    if (data) _cache.set(slug, data);
    return data;
  } catch {
    return null;
  }
}

export function getFighterDetail(slug, priv = null) {
  const f = resolveFighter(slug);
  if (!f) return null;
  const realSkills = priv?.skills || null;
  const roleName = f.role === 'da' ? 'Đả (ATK)' : f.role === 've' ? 'Vệ (DEF)' : 'Kĩ (SKILL)';
  const partnerSlugs = (priv?.secretBonds || f.secretBonds || []).map((s) => resolveFighter(s)).filter(Boolean);
  const p1 = partnerSlugs[0]?.name || 'Orochi';
  const p2 = partnerSlugs[1]?.name || 'Kyo';

  const eq = priv?.equipItems || [];
  const slotLabels = ['Thần Binh (MAX)', 'Huy Hiệu', 'Sách Kỹ Năng'];
  const buffLabels = ['+25% Công & Nâng cấp Tuyệt Kĩ', '+15% HP tối đa', '+15% Công tối đa'];
  const equipBonds = eq.length
    ? eq.map((item, idx) => ({
        name: item.name,
        icon: item.icon,
        slot: slotLabels[idx] || 'Trang Bị',
        buff: buffLabels[idx] || '+15% Chỉ số',
      }))
    : [
        { name: `Thần Binh · ${f.name}`, slot: 'Thần Binh (MAX)', buff: '+25% Công & Nâng cấp Tuyệt Kĩ' },
        { name: 'Huy Hiệu Vinh Quang', slot: 'Huy Hiệu', buff: '+15% HP tối đa' },
        { name: 'Bí Kíp Chiến Đấu', slot: 'Sách Kỹ Năng', buff: '+15% Công tối đa' },
      ];

  const bioStats = priv?.bioStats || {};
  const bioLines = Array.isArray(priv?.bioLines) && priv.bioLines.length ? priv.bioLines : null;

  return {
    ...f,
    secretBonds: priv?.secretBonds || f.secretBonds || [],
    height: bioStats.height || (f.gender === 'Nữ' ? '168 cm' : '183 cm'),
    weight: bioStats.weight || (f.gender === 'Nữ' ? '51 kg' : '76 kg'),
    hobby: bioStats.hobby || 'Tôi luyện võ đạo và chinh phục Đấu Trường Đỉnh Phong',
    faction:
      bioStats.faction ||
      (f.tags.includes('dong-mau-orochi')
        ? 'Bát Kiệt Tập / Huyết Thống Orochi'
        : f.tags.includes('dao-thuat-nests')
        ? 'Tổ Chức Khoa Học NESTS'
        : f.tags.includes('thoi-khong-xa')
        ? 'Tộc Thời Không Xa'
        : 'Đấu Sĩ Huyền Thoại KOF'),
    tagline: bioLines?.[1] || `${f.hanViet} — Chiến binh ${roleName} tư chất ${f.aptitude}`,
    bioLines: bioLines || [
      `${f.name} (${f.hanViet}) là một trong những võ sĩ nổi bật của máy chủ KOF98 Server Trung.`,
    ],
    equipItems: eq,
    equipBonds,
    teammateBonds: [
      { title: 'Chiến Hữu Định Mệnh', slugs: [f.secretBonds[0], f.secretBonds[1]].filter(Boolean), buff: '+25% Công' },
      { title: `Cộng Hưởng ${roleName}`, slugs: [f.secretBonds[2], partnerSlugs[0]?.secretBonds?.[0]].filter(Boolean), buff: '+25% HP' },
    ],
    skills: realSkills || {
      passive1: {
        name: `Nội Tại Chiến Ý · ${f.hanViet}`,
        tiers: {
          GỐC: 'Đang đồng bộ dữ liệu kỹ năng từ máy chủ.',
        },
      },
      passive2: {
        name: 'Lĩnh Vực Cộng Hưởng',
        tiers: { GỐC: 'Đang đồng bộ dữ liệu kỹ năng từ máy chủ.' },
      },
      skill: {
        name: 'Độc Chiêu',
        tiers: { GỐC: 'Đang đồng bộ dữ liệu kỹ năng từ máy chủ.' },
      },
      ultimate: {
        name: 'Tuyệt Kĩ',
        tiers: { GỐC: `Kết hợp cùng ${p1} & ${p2}.` },
      },
    },
    soul5: priv?.soul5 || null,
    skins: priv?.skins ?? [],
    soulIcon: priv?.soulIcon || null,
    soulName: priv?.soulName || null,
    soulDesc: priv?.soulDesc || null,
  };
}

export async function getFighterDetailAsync(slug) {
  await initFighters();
  const f = resolveFighter(slug);
  if (!f) return null;
  const priv = await fetchFighterPrivate(f.slug);
  return getFighterDetail(f.slug, priv);
}
