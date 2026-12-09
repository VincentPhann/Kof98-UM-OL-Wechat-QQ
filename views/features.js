import { REAL_FEATURES } from '../data/real-features.js';
import { EIGHT_GATES_DATA } from '../data/eight-gates.js';
import { escapeHtml } from '../utils.js';

let selectedId = REAL_FEATURES[0]?.id || 'gene_map';
let sidebarQuery = '';
let selectedGroup = 'all';
let itemQuery = '';
let selectedGateHeroSlug = EIGHT_GATES_DATA?.heroes?.[0]?.slug || 'elisabeth-tai-lam';

const SLUG_TO_FID = {
  'ban-do-gen': 'gene_map',
  'he-thong-ngoc-rune': 'rune',
  'bat-mon-don-giap': 'eight_gates',
  'tu-hon-an-chien-hon': 'battle_soul',
  'phong-thi-nghiem-loi-chip': 'chip_core',
  'quy-tac-thi-trien-vien-tro': 'function_handbook',
};

function absImg(src) {
  if (!src) return '';
  return src.startsWith('http') || src.startsWith('/assets/') || src.startsWith('/media/') ? src : `/media${src.startsWith('/') ? '' : '/'}${src}`;
}

function renderSection(sec, qItem) {
  const layout = sec.layout || 'grid';

  // Special: Eight Gates Calculator
  if (layout === 'eight_gates_calc') {
    const heroes = EIGHT_GATES_DATA?.heroes || [];
    const itemsDict = EIGHT_GATES_DATA?.items || {};
    const filteredHeroes = heroes.filter(
      (h) => !qItem || `${h.name} ${h.slug}`.toLowerCase().includes(qItem)
    );
    const activeHero = heroes.find((h) => h.slug === selectedGateHeroSlug) || filteredHeroes[0] || heroes[0];
    return `
      <div class="rounded-2xl bg-arcade-900/90 border border-amber-500/35 p-4 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 class="text-sm font-black text-amber-300">${escapeHtml(sec.title)}</h4>
            <p class="text-xs text-slate-400">Chọn võ sĩ để xem tổng vàng và nguyên liệu mở từ Nhất Môn đến Bát Môn.</p>
          </div>
          <select id="eg-hero-select" class="px-3 py-2 rounded-xl bg-arcade-950 border border-amber-400/50 text-xs font-bold text-white max-w-xs">
            ${(filteredHeroes.length ? filteredHeroes : heroes)
              .map(
                (h) =>
                  `<option value="${escapeHtml(h.slug)}" ${h.slug === activeHero?.slug ? 'selected' : ''}>[TC${h.aptitude}] ${escapeHtml(h.name)}</option>`
              )
              .join('')}
          </select>
        </div>

        ${
          activeHero
            ? `
          <div class="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-arcade-950 border border-arcade-700">
            <img src="${absImg(activeHero.avatar)}" alt="${escapeHtml(activeHero.name)}" class="w-12 h-12 rounded-xl object-cover border border-amber-400/60" onerror="this.style.display='none'" />
            <div>
              <div class="text-sm font-black text-white">${escapeHtml(activeHero.name)} <span class="text-xs text-amber-300">(TC ${activeHero.aptitude})</span></div>
              <div class="text-xs text-emerald-400 font-bold">Tổng Vàng: ${(activeHero.totalGold || 0).toLocaleString('vi-VN')}</div>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            ${(activeHero.totalItems || [])
              .map((ti) => {
                const meta = itemsDict[ti.code] || { name: `Vật phẩm #${ti.code}`, icon: '' };
                return `
                  <div class="flex items-center gap-2.5 p-2.5 rounded-xl bg-arcade-950 border border-arcade-700">
                    ${meta.icon ? `<img src="${absImg(meta.icon)}" alt="" class="w-9 h-9 object-contain shrink-0" onerror="this.style.display='none'" />` : ''}
                    <div class="min-w-0">
                      <div class="text-[11px] font-bold text-slate-200 line-clamp-1">${escapeHtml(meta.name)}</div>
                      <div class="text-xs font-black text-amber-300">x${(ti.amount || 0).toLocaleString('vi-VN')}</div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  // Special: Chip Core Lab (data lives directly on sec.levels & sec.plates)
  if (layout === 'chip_core_lab') {
    if (qItem && !JSON.stringify(sec).toLowerCase().includes(qItem)) return '';
    return `
      <div class="rounded-2xl bg-arcade-900/90 border border-arcade-700 p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h4 class="text-sm font-black text-white">${escapeHtml(sec.title)}</h4>
          ${sec.suggest ? `<span class="px-2.5 py-0.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[11px] font-bold">Gợi ý: ${escapeHtml(sec.suggest)}</span>` : ''}
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          ${(sec.levels || [])
            .map(
              (lv) => `
            <div class="rounded-xl bg-arcade-950 border border-arcade-700 p-3 text-xs">
              <span class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-black text-[10px]">${escapeHtml(lv.lv || '')}</span>
              <p class="text-slate-200 leading-relaxed mt-1.5">${escapeHtml(lv.text || '')}</p>
            </div>
          `
            )
            .join('')}
        </div>
        ${
          (sec.plates || []).length
            ? `<div class="flex flex-wrap gap-2 pt-2 border-t border-arcade-800">
                ${sec.plates
                  .map(
                    (pl) => `
                  <div class="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-arcade-950 border border-arcade-700 text-xs">
                    ${pl.icon ? `<img src="${absImg(pl.icon)}" alt="" class="w-6 h-6 object-contain" onerror="this.style.display='none'" />` : ''}
                    <span class="font-bold text-slate-200">${escapeHtml(pl.name || '')}</span>
                    ${pl.desc ? `<span class="text-slate-400 text-[11px]">· ${escapeHtml(pl.desc)}</span>` : ''}
                  </div>
                `
                  )
                  .join('')}
              </div>`
            : ''
        }
      </div>
    `;
  }

  const items = (sec.items || []).filter(
    (it) => !qItem || JSON.stringify(it).toLowerCase().includes(qItem)
  );
  if (items.length === 0) return '';

  const gridCls =
    layout === 'skin_gallery'
      ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5'
      : layout === 'orochi_discs' || layout === 'astrolabe_sets'
      ? 'grid grid-cols-1 gap-3.5'
      : 'grid grid-cols-1 md:grid-cols-2 gap-3';

  return `
    <div class="space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          ${sec.soulIcon ? `<img src="${absImg(sec.soulIcon)}" alt="" class="w-6 h-6 object-contain" onerror="this.style.display='none'" />` : ''}
          <h4 class="text-xs sm:text-sm font-black uppercase text-amber-300">${escapeHtml(sec.title || 'Chi Tiết')}</h4>
        </div>
        <span class="text-[11px] text-slate-400">${items.length} mục</span>
      </div>
      ${sec.coreNote ? `<p class="text-xs text-sky-300 bg-sky-950/30 border border-sky-500/30 rounded-xl p-2.5">${escapeHtml(sec.coreNote)}</p>` : ''}
      <div class="${gridCls}">
        ${items.map((it) => renderItemCard(it, layout)).join('')}
      </div>
    </div>
  `;
}

function renderItemCard(it, layout) {
  if (layout === 'skin_gallery') {
    return `
      <div class="rounded-2xl bg-arcade-900 border border-arcade-700 overflow-hidden flex flex-col">
        <div class="h-44 bg-arcade-950 flex items-center justify-center p-2 relative">
          ${it.image ? `<img src="${absImg(it.image)}" alt="${escapeHtml(it.name || '')}" loading="lazy" class="max-h-full object-contain" onerror="this.style.display='none'" />` : ''}
          ${it.qualityLabel ? `<span class="absolute top-2 right-2 px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-rose-300 text-[10px] font-black">${escapeHtml(it.qualityLabel)}</span>` : ''}
        </div>
        <div class="p-3 space-y-1">
          <div class="text-xs font-black text-white">${escapeHtml(it.name || '')}</div>
          <div class="text-[11px] text-amber-300 font-bold">${escapeHtml(it.heroName || '')} ${it.suitName ? `· ${escapeHtml(it.suitName)}` : ''}</div>
          ${it.attrs ? `<div class="text-[11px] text-emerald-400 font-semibold">${escapeHtml(Array.isArray(it.attrs) ? it.attrs.join(' · ') : String(it.attrs))}</div>` : ''}
        </div>
      </div>
    `;
  }

  const icon = absImg(it.icon || '');
  const badge = [it.rank, it.quality, it.roleLabel, it.levelLabel, it.stage, it.tier, it.element, it.target]
    .filter(Boolean)
    .slice(0, 3)
    .join(' · ');

  return `
    <div class="rounded-xl bg-arcade-900/90 border border-arcade-700 p-3.5 hover:border-amber-400/50 transition space-y-2.5">
      <div class="flex items-start gap-3">
        ${
          icon
            ? `<img src="${escapeHtml(icon)}" alt="${escapeHtml(it.name || '')}" loading="lazy" class="w-11 h-11 rounded-lg bg-arcade-950 border border-arcade-600 object-contain p-0.5 shrink-0" onerror="this.style.display='none'" />`
            : ''
        }
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center justify-between gap-1.5">
            <h5 class="text-xs sm:text-sm font-black text-white">${escapeHtml(it.name || '')}</h5>
            ${badge ? `<span class="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[10px] font-bold">${escapeHtml(badge)}</span>` : ''}
          </div>
          ${it.summary ? `<p class="text-xs text-emerald-300 font-semibold mt-0.5">${escapeHtml(it.summary)}</p>` : ''}
          ${it.desc ? `<p class="text-xs text-slate-300 leading-relaxed mt-1">${escapeHtml(it.desc)}</p>` : ''}
          ${it.bonus ? `<p class="text-xs text-amber-300 font-bold mt-1">${escapeHtml(it.bonus)}</p>` : ''}
          ${it.stat ? `<p class="text-xs text-sky-300 font-bold mt-1">${escapeHtml(it.stat)}</p>` : ''}
        </div>
      </div>

      ${
        Array.isArray(it.tiers) && it.tiers.length
          ? `<div class="space-y-1.5 pt-2 border-t border-arcade-800">
              ${it.tiers.map((t) => `<div class="text-xs text-slate-200"><strong class="text-amber-300">${escapeHtml(t.label)}:</strong> ${escapeHtml(t.text)}</div>`).join('')}
            </div>`
          : ''
      }

      ${
        Array.isArray(it.stars) && it.stars.length
          ? `<div class="space-y-1.5 pt-2 border-t border-arcade-800">
              ${it.stars
                .map(
                  (s) =>
                    `<div class="text-xs text-slate-200"><strong class="text-amber-300">${escapeHtml(s.label)}</strong> <span class="text-[10px] text-sky-300">(${escapeHtml([s.openRound, s.cd].filter(Boolean).join(' · '))})</span>: ${escapeHtml(s.desc)}</div>`
                )
                .join('')}
            </div>`
          : ''
      }

      ${
        Array.isArray(it.levels) && it.levels.length
          ? `<div class="space-y-1.5 pt-2 border-t border-arcade-800">
              ${it.levels
                .map(
                  (lv) =>
                    `<div class="text-xs text-slate-200"><strong class="text-amber-300">${escapeHtml(lv.lv || lv.label || `Lv.${lv.level || ''}`)}:</strong> ${escapeHtml(lv.text || lv.desc || '')}</div>`
                )
                .join('')}
            </div>`
          : ''
      }

      ${
        Array.isArray(it.milestones) && it.milestones.length
          ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t border-arcade-800">
              ${it.milestones
                .map(
                  (m) =>
                    `<div class="px-2.5 py-1.5 rounded-lg bg-arcade-950 border border-arcade-800 text-xs"><strong class="text-amber-300">${escapeHtml(m.star || m.label || '')}:</strong> <span class="text-slate-200">${escapeHtml(m.text || m.desc || '')}</span></div>`
                )
                .join('')}
            </div>`
          : ''
      }

      ${
        Array.isArray(it.layers) && it.layers.length
          ? `<div class="space-y-2 pt-2 border-t border-arcade-800">
              ${it.layers
                .map(
                  (ly) => `
                <div class="rounded-lg bg-arcade-950 border border-arcade-800 p-2.5 space-y-1.5">
                  <div class="flex items-center justify-between text-xs font-black text-amber-300">
                    <span>${escapeHtml(ly.title || '')}</span>
                    <span class="text-[10px] text-sky-300">${escapeHtml(ly.cond || '')}</span>
                  </div>
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                    ${(ly.talents || [])
                      .map(
                        (tl) => `
                      <div class="flex items-start gap-2 text-[11px]">
                        ${tl.icon ? `<img src="${absImg(tl.icon)}" alt="" loading="lazy" class="w-7 h-7 rounded object-contain shrink-0" onerror="this.style.display='none'" />` : ''}
                        <div><strong class="text-white">${escapeHtml(tl.name)}:</strong> <span class="text-slate-300">${escapeHtml(tl.desc)}</span></div>
                      </div>
                    `
                      )
                      .join('')}
                  </div>
                </div>
              `
                )
                .join('')}
            </div>`
          : ''
      }

      ${
        it.base || it.branchB || it.ultimate
          ? `<div class="space-y-1 pt-2 border-t border-arcade-800 text-xs text-slate-200">
              ${it.base ? `<div><strong class="text-amber-300">Cơ bản:</strong> ${escapeHtml(it.base)}</div>` : ''}
              ${it.branchB ? `<div><strong class="text-sky-300">Nhánh B:</strong> ${escapeHtml(it.branchB)}</div>` : ''}
              ${it.branchC ? `<div><strong class="text-emerald-300">Nhánh C:</strong> ${escapeHtml(it.branchC)}</div>` : ''}
              ${it.branchD ? `<div><strong class="text-purple-300">Nhánh D:</strong> ${escapeHtml(it.branchD)}</div>` : ''}
              ${it.ultimate ? `<div><strong class="text-rose-300">Tối thượng:</strong> ${escapeHtml(it.ultimate)}</div>` : ''}
            </div>`
          : ''
      }

      ${
        Array.isArray(it.skills) && it.skills.length
          ? `<div class="space-y-1.5 pt-2 border-t border-arcade-800">
              ${it.skills.map((sk) => `<div class="text-xs text-slate-200"><strong class="text-amber-300">${escapeHtml(sk.name || sk.label || '')}:</strong> ${escapeHtml(sk.desc || sk.text || '')}</div>`).join('')}
            </div>`
          : ''
      }

      ${
        Array.isArray(it.stats) && it.stats.length
          ? `<div class="space-y-1 pt-2 border-t border-arcade-800 text-xs text-slate-300">
              ${it.stats.map((st) => `<div>• ${escapeHtml(typeof st === 'string' ? st : `${st.label || st.lv || ''}: ${st.value || st.text || ''}`)}</div>`).join('')}
            </div>`
          : ''
      }

      ${
        Array.isArray(it.values) && it.values.length
          ? `<div class="flex flex-wrap gap-1.5 pt-2 border-t border-arcade-800">
              ${it.values.map((v) => `<span class="px-2 py-0.5 rounded bg-arcade-950 border border-arcade-700 text-[11px] font-bold text-emerald-300">${escapeHtml(typeof v === 'string' ? v : `${v.label || ''}: ${v.val || v.value || ''}`)}</span>`).join('')}
            </div>`
          : ''
      }

      ${
        Array.isArray(it.chips) && it.chips.length
          ? `<div class="flex flex-wrap gap-1.5 pt-2 border-t border-arcade-800">
              ${it.chips
                .map(
                  (c) => `
                <div class="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-arcade-950 border border-arcade-700 text-[10px]">
                  ${c.icon ? `<img src="${absImg(c.icon)}" alt="" loading="lazy" class="w-4 h-4 object-contain" onerror="this.style.display='none'" />` : ''}
                  <span class="font-bold text-slate-200">${escapeHtml(c.name || '')}</span>
                  ${c.slot ? `<span class="text-slate-400">(${escapeHtml(c.slot)})</span>` : ''}
                </div>
              `
                )
                .join('')}
            </div>`
          : ''
      }
    </div>
  `;
}

export function renderFeatures(root, initialSlug = null) {
  if (!selectedId || !REAL_FEATURES.some((f) => f.id === selectedId)) {
    selectedId = REAL_FEATURES[0]?.id || 'gene_map';
  }
  if (!selectedGateHeroSlug && EIGHT_GATES_DATA?.heroes?.length) {
    selectedGateHeroSlug = EIGHT_GATES_DATA.heroes[0].slug;
  }
  if (initialSlug) {
    const mapped = SLUG_TO_FID[initialSlug] || initialSlug;
    if (REAL_FEATURES.some((f) => f.id === mapped)) {
      selectedId = mapped;
    }
  }

  const groups = ['all', ...new Set(REAL_FEATURES.map((f) => f.category))];

  const renderDetailPane = () => {
    const feat = REAL_FEATURES.find((f) => f.id === selectedId) || REAL_FEATURES[0];
    const qItem = itemQuery.trim().toLowerCase();
    const statChips = Array.isArray(feat.stats)
      ? feat.stats.map((s) => `${s.label}: ${s.value}`)
      : feat.stats && typeof feat.stats === 'object'
      ? Object.entries(feat.stats).map(([k, v]) => `${k}: ${v}`)
      : [];

    const pane = root.querySelector('#feature-detail-pane');
    if (!pane) return;
    pane.innerHTML = `
      <div class="rounded-2xl bg-arcade-800 border border-arcade-700 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-3.5">
          <div class="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center shrink-0 overflow-hidden p-1">
            ${feat.icon ? `<img src="${absImg(feat.icon)}" alt="${escapeHtml(feat.name)}" class="w-full h-full object-contain rounded-lg" onerror="this.style.display='none'" />` : '📜'}
          </div>
          <div>
            <h2 class="text-lg sm:text-xl font-black text-white">${escapeHtml(feat.name)}</h2>
            <div class="text-xs text-slate-400 mt-0.5">
              Nhóm: <span class="text-amber-300 font-bold">${escapeHtml(feat.category)}</span> · Mở khóa: <span class="text-emerald-400 font-bold">Lv.${escapeHtml(feat.unlockLevel || '?')}</span>
            </div>
          </div>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${statChips.map((c) => `<span class="px-2.5 py-1 rounded-lg bg-arcade-900 border border-arcade-700 text-[11px] font-bold text-slate-200">${escapeHtml(c)}</span>`).join('')}
        </div>
      </div>

      <div class="rounded-2xl bg-arcade-800 border border-arcade-700 p-5 space-y-3">
        <h3 class="text-sm font-black text-white">Tổng Quan Tính Năng</h3>
        <div class="flex flex-col md:flex-row gap-4 items-start">
          ${feat.banner ? `<img src="${absImg(feat.banner)}" alt="${escapeHtml(feat.name)}" class="w-full md:w-64 h-36 rounded-xl object-cover border border-arcade-600 shrink-0 bg-arcade-950" onerror="this.style.display='none'" />` : ''}
          <p class="text-xs sm:text-sm leading-relaxed text-slate-300">${escapeHtml(feat.handbookDesc || '')}</p>
        </div>
      </div>

      <div class="rounded-2xl bg-arcade-800 border border-arcade-700 p-4 space-y-4">
        <div class="relative">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">🔍</span>
          <input id="feat-item-search" type="search" value="${escapeHtml(itemQuery)}"
            placeholder="Lọc nhanh các mục trong ${escapeHtml(feat.name)}..."
            class="w-full pl-9 pr-3 py-2 rounded-xl bg-arcade-900 border border-arcade-600 text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:border-amber-400" />
        </div>

        ${(feat.sections || []).map((sec) => renderSection(sec, qItem)).join('')}
      </div>
    `;

    pane.querySelector('#feat-item-search')?.addEventListener('input', (e) => {
      itemQuery = e.target.value;
      renderDetailPane();
    });
    pane.querySelector('#eg-hero-select')?.addEventListener('change', (e) => {
      selectedGateHeroSlug = e.target.value;
      renderDetailPane();
    });
  };

  const renderSidebarList = () => {
    const q = sidebarQuery.trim().toLowerCase();
    const list = REAL_FEATURES.filter((f) => {
      if (selectedGroup !== 'all' && f.category !== selectedGroup) return false;
      if (q && !`${f.name} ${f.category} ${f.handbookDesc || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const listEl = root.querySelector('#feature-sidebar-list');
    if (!listEl) return;
    listEl.innerHTML = list
      .map((f) => {
        const totalItems = (f.sections || []).reduce((s, sec) => s + (sec.items?.length || sec.levels?.length || 0), 0);
        return `
          <button type="button" data-feat-id="${escapeHtml(f.id)}"
            class="w-full text-left flex items-center gap-3 p-2.5 rounded-xl border transition cursor-pointer ${
              f.id === selectedId
                ? 'bg-rose-500/15 border-rose-500/60 shadow'
                : 'bg-arcade-900/70 border-arcade-700 hover:border-arcade-500'
            }">
            <span class="w-10 h-10 rounded-lg bg-arcade-950 border border-arcade-600 flex items-center justify-center shrink-0 overflow-hidden p-0.5">
              ${f.icon ? `<img src="${absImg(f.icon)}" alt="${escapeHtml(f.name)}" loading="lazy" class="w-full h-full object-contain rounded" onerror="this.style.display='none'" />` : '📜'}
            </span>
            <div class="min-w-0 flex-1">
              <div class="text-xs font-black text-white line-clamp-1">${escapeHtml(f.name)}</div>
              <div class="text-[10px] text-slate-400">${escapeHtml(f.category)} · Lv.${escapeHtml(f.unlockLevel || '?')} · ${totalItems} mục</div>
            </div>
          </button>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-feat-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedId = btn.dataset.featId;
        itemQuery = '';
        renderSidebarList();
        renderDetailPane();
      });
    });
  };

  root.innerHTML = `
    <div class="space-y-5">
      <div class="text-center space-y-2">
        <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/35 text-rose-300 text-[11px] font-black">
          ● Dữ Liệu Hệ Thống & Cơ Chế Bồi Dưỡng Chuyên Sâu
        </div>
        <div class="flex items-center justify-center gap-3 flex-wrap">
          <h1 class="text-2xl sm:text-4xl font-black uppercase text-white">HỆ THỐNG TÍNH NĂNG KOF'98</h1>
          <span class="px-3 py-1 rounded-xl bg-rose-500/20 border border-rose-500/45 text-rose-300 text-xs font-black">${REAL_FEATURES.length} tính năng</span>
        </div>
        <p class="text-xs sm:text-sm text-slate-400">Tổng hợp đầy đủ các hệ thống bồi dưỡng chiến đấu, công nghệ vũ trụ, đấu trường và vật phẩm trong game.</p>
      </div>

      <!-- 3 Quick-Launch Banners -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <a href="#/so-suu-tap-the" class="flex items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-sky-950/60 to-arcade-800 border border-sky-500/35 hover:border-sky-400 transition">
          <div class="flex items-center gap-3 min-w-0">
            <span class="w-10 h-10 rounded-xl bg-sky-500/20 flex items-center justify-center text-xl">🃏</span>
            <div class="min-w-0">
              <div class="text-[10px] font-black text-sky-400 uppercase">9 TRANG · 86 TỔ HỢP</div>
              <div class="text-sm font-black text-white truncate">Sổ Sưu Tập Thẻ (Hồ Sơ Túc Mệnh)</div>
            </div>
          </div>
          <span class="px-3 py-1.5 rounded-xl bg-sky-500 text-slate-950 text-xs font-black shrink-0">Mở →</span>
        </a>

        <a href="#/cay-the-gioi" class="flex items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-indigo-950/60 to-arcade-800 border border-purple-500/35 hover:border-purple-400 transition">
          <div class="flex items-center gap-3 min-w-0">
            <span class="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-xl">🌳</span>
            <div class="min-w-0">
              <div class="text-[10px] font-black text-amber-300 uppercase">4 NHÁNH · 50 Ô · 40 NHÃN</div>
              <div class="text-sm font-black text-white truncate">Cây Thế Giới (Đỉnh Phong Đại Thụ)</div>
            </div>
          </div>
          <span class="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black shrink-0">Mở →</span>
        </a>

        <a href="#/ruong" class="flex items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-amber-950/50 to-arcade-800 border border-amber-500/35 hover:border-amber-400 transition">
          <div class="flex items-center gap-3 min-w-0">
            <span class="w-10 h-10 rounded-xl bg-rose-500/20 flex items-center justify-center text-xl">🎁</span>
            <div class="min-w-0">
              <div class="text-[10px] font-black text-amber-300 uppercase">14 NHÓM · 83 RƯƠNG</div>
              <div class="text-sm font-black text-white truncate">Hệ Thống Rương Tính Năng</div>
            </div>
          </div>
          <span class="px-3 py-1.5 rounded-xl bg-rose-500 text-white text-xs font-black shrink-0">Mở →</span>
        </a>
      </div>

      <!-- Master-Detail -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside class="lg:col-span-4 rounded-2xl bg-arcade-800 border border-arcade-700 p-3.5 space-y-3">
          <div class="relative">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">🔍</span>
            <input id="feat-sidebar-search" type="search" value="${escapeHtml(sidebarQuery)}"
              placeholder="Tìm tính năng (VD: Gen, Ngọc, Bát Môn)"
              class="w-full pl-9 pr-3 py-2 rounded-xl bg-arcade-900 border border-arcade-600 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-amber-400" />
          </div>
          <select id="feat-group-select" class="w-full px-3 py-2 rounded-xl bg-arcade-900 border border-arcade-600 text-xs font-bold text-white">
            ${groups
              .map((g) => `<option value="${escapeHtml(g)}" ${selectedGroup === g ? 'selected' : ''}>${g === 'all' ? `Tất cả nhóm (${REAL_FEATURES.length})` : escapeHtml(g)}</option>`)
              .join('')}
          </select>
          <div id="feature-sidebar-list" class="space-y-2 max-h-[560px] overflow-y-auto pr-1"></div>
        </aside>

        <div id="feature-detail-pane" class="lg:col-span-8 space-y-4"></div>
      </div>
    </div>
  `;

  root.querySelector('#feat-sidebar-search')?.addEventListener('input', (e) => {
    sidebarQuery = e.target.value;
    renderSidebarList();
  });
  root.querySelector('#feat-group-select')?.addEventListener('change', (e) => {
    selectedGroup = e.target.value;
    renderSidebarList();
  });

  renderSidebarList();
  renderDetailPane();
}
