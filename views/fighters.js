import { FIGHTERS, getFighterDetail, getFighterDetailAsync } from '../data/fighters.js';
import { TAG_BY_SLUG } from '../data/tags.js';
import { renderAnimViewerSection, mountAnimViewer } from './animViewer.js';
import {
  ROLE_META,
  SOUL_META,
  escapeHtml,
  formatSkillText,
  fighterAvatarUrl,
  fighterCardUrl,
  avatarFallbackDataUri,
  cardFallbackDataUri,
  openModal,
  closeModal,
} from '../utils.js';

const DEFAULT_FILTER_STATE = {
  aptitude: 'all',
  role: 'all',
  gender: 'all',
  soul: 'all',
  captain: 'all',
  sort: 'id_desc',
};

let filterState = { ...DEFAULT_FILTER_STATE };
let searchQuery = '';
let viewMode = 'card'; // 'card' | 'compact'

export function renderFighterCardGrid(list) {
  if (list.length === 0) {
    return `
      <div class="col-span-full py-16 text-center rounded-2xl bg-arcade-800/80 border border-arcade-700">
        <div class="text-4xl mb-2">🔍</div>
        <p class="font-bold text-slate-300">Không tìm thấy võ sĩ phù hợp với bộ lọc hiện tại</p>
        <p class="text-xs text-slate-400 mt-1">Thử xóa bớt tiêu chí lọc hoặc đổi từ khóa tìm kiếm.</p>
      </div>
    `;
  }

  if (viewMode === 'compact') {
    return list
      .map((f) => {
        const rm = ROLE_META[f.role] || ROLE_META.ki;
        const seasonBadge = f.season
          ? `<span class="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-emerald-600/95 text-[10px] font-black text-white shadow">${f.season}</span>`
          : '';
        const aptColor = f.aptitude >= 15 ? 'bg-amber-500 text-slate-950' : f.aptitude >= 14 ? 'bg-rose-500 text-white' : 'bg-purple-600 text-white';
        const fb = escapeHtml(avatarFallbackDataUri(f.name, f.role));
        return `
          <a href="#/nhan-vat/${f.slug}" title="${escapeHtml(f.name)} (${escapeHtml(f.hanViet)})"
             class="group relative flex flex-col items-center p-1.5 rounded-xl bg-arcade-850 border border-arcade-700 hover:border-amber-400/70 transition">
            <div class="relative w-full aspect-square rounded-lg overflow-hidden bg-arcade-950 border ${f.role === 'da' ? 'border-red-500/40' : f.role === 've' ? 'border-amber-500/40' : 'border-purple-500/40'}">
              <img src="${fighterAvatarUrl(f.slug)}" alt="${escapeHtml(f.name)}" loading="lazy"
                   class="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                   onerror="this.onerror=null;this.src='${fb}'" />
              ${seasonBadge}
              <span class="absolute top-1 right-1 px-1.5 py-0.5 rounded ${aptColor} text-[10px] font-black shadow">${f.aptitude}</span>
              <span class="absolute bottom-1 left-1 px-1 py-0.2 rounded bg-black/75 text-[9px] font-bold text-slate-200">${rm.label}</span>
            </div>
            <span class="mt-1.5 text-[11px] font-bold text-center line-clamp-1 w-full text-slate-700 dark:text-slate-200 group-hover:text-amber-400">${escapeHtml(f.name)}</span>
          </a>
        `;
      })
      .join('');
  }

  return list
    .map((f) => {
      const glow = f.rarity === 'LR' ? 'card-glow-lr' : f.rarity === 'UR' ? 'card-glow-ur' : 'card-glow-sr';
      const fb = escapeHtml(cardFallbackDataUri(f.name, f.role, f.aptitude));
      const rm = ROLE_META[f.role] || ROLE_META.ki;
      return `
        <a href="#/nhan-vat/${f.slug}"
           class="fighter-item-card group flex flex-col rounded-xl overflow-hidden bg-arcade-850 ${glow} transition duration-200">
          <div class="relative w-full aspect-[6/7] overflow-hidden bg-gradient-to-b from-slate-900 via-arcade-950 to-black p-1">
            <img src="${fighterCardUrl(f.slug)}" alt="${escapeHtml(f.name)}" loading="lazy"
                 class="w-full h-full object-contain object-bottom group-hover:scale-105 transition duration-300"
                 onerror="this.onerror=null;this.src='${fb}'" />
            ${f.season ? `<span class="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-emerald-600/95 text-[10px] font-black text-white shadow">${f.season}</span>` : ''}
            <span class="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-black ${f.role === 'da' ? 'text-red-400' : f.role === 've' ? 'text-amber-400' : 'text-purple-300'} border border-white/10">${rm.label}</span>
          </div>
          <div class="px-2 py-2 bg-arcade-950/95 border-t border-arcade-700/80 text-center">
            <div class="text-xs font-black text-white line-clamp-1 group-hover:text-amber-300 transition">${escapeHtml(f.name)}</div>
          </div>
        </a>
      `;
    })
    .join('');
}

export function applyFighterFilters(baseList) {
  const q = searchQuery.trim().toLowerCase();
  let res = baseList.filter((f) => {
    if (filterState.aptitude !== 'all' && String(f.aptitude) !== String(filterState.aptitude)) return false;
    if (filterState.role !== 'all' && f.role !== filterState.role) return false;
    if (filterState.gender !== 'all' && f.gender !== filterState.gender) return false;
    if (filterState.soul !== 'all' && f.soul !== filterState.soul) return false;
    if (filterState.captain === 'yes' && !f.captain) return false;
    if (filterState.captain === 'no' && f.captain) return false;
    if (q) {
      const hay = `${f.name} ${f.hanViet} ${f.id} ${f.slug}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (filterState.sort === 'id_desc') res.sort((a, b) => a.customOrder - b.customOrder);
  else if (filterState.sort === 'apt_desc') res.sort((a, b) => b.aptitude - a.aptitude || a.customOrder - b.customOrder);
  else if (filterState.sort === 'name_asc') res.sort((a, b) => a.name.localeCompare(b.name));
  else if (filterState.sort === 'rarity_desc') {
    const rank = { LR: 3, UR: 2, SR: 1 };
    res.sort((a, b) => (rank[b.rarity] || 0) - (rank[a.rarity] || 0) || a.customOrder - b.customOrder);
  }
  return res;
}

function describeActiveFilter() {
  const parts = [];
  if (filterState.aptitude !== 'all') parts.push(`Tư chất ${filterState.aptitude}`);
  if (filterState.role !== 'all') parts.push(ROLE_META[filterState.role]?.fullLabel || filterState.role);
  if (filterState.gender !== 'all') parts.push(filterState.gender);
  if (filterState.soul !== 'all') parts.push(SOUL_META[filterState.soul]?.short || filterState.soul);
  if (filterState.captain === 'yes') parts.push('Đội trưởng');
  if (filterState.captain === 'no') parts.push('Phi đội trưởng');
  return parts.length ? parts.join(' · ') : 'Tất cả võ sĩ (Chưa chọn tiêu chí nào)';
}

function openFilterPopup(onApply) {
  let draft = { ...filterState };

  const btnCls = (active) =>
    active
      ? 'px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-black text-xs shadow cursor-pointer'
      : 'px-3 py-1.5 rounded-lg bg-arcade-900 border border-arcade-600 text-slate-300 hover:border-amber-400/50 text-xs font-bold cursor-pointer';

  const renderModalBody = () => `
    <div class="p-5 sm:p-6">
      <div class="flex items-center justify-between pb-3 mb-4 border-b border-arcade-700">
        <h3 class="text-base sm:text-lg font-black uppercase tracking-wide text-white flex items-center gap-2">
          <span>⚔️</span> BỘ LỌC VÕ SĨ (KOF '98 OL)
        </h3>
        <button id="flt-close" class="w-8 h-8 rounded-lg bg-arcade-700 hover:bg-arcade-600 text-slate-200 font-bold cursor-pointer">✕</button>
      </div>

      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <span class="text-xs font-black uppercase tracking-wider text-sky-400">• PHÂN LOẠI (LOẠI HÌNH)</span>
          <button id="flt-reset-all" class="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-black cursor-pointer">Tất cả</button>
        </div>

        <div>
          <div class="text-xs text-slate-400 mb-1.5 font-semibold">Tư chất:</div>
          <div class="flex flex-wrap gap-2">
            ${[['all', 'Tất cả'], ['15', 'Tư chất 15'], ['14', 'Tư chất 14'], ['13', 'Tư chất 13'], ['12', 'Tư chất 12']]
              .map(([v, l]) => `<button data-flt="aptitude" data-val="${v}" class="${btnCls(draft.aptitude === v)}">${l}</button>`)
              .join('')}
          </div>
        </div>

        <div>
          <div class="text-xs text-slate-400 mb-1.5 font-semibold">Thuộc tính (Hệ):</div>
          <div class="flex flex-wrap gap-2">
            ${[['all', 'Tất cả'], ['da', 'Đả (Công)'], ['ve', 'Vệ (Phòng)'], ['ki', 'Kỹ']]
              .map(([v, l]) => `<button data-flt="role" data-val="${v}" class="${btnCls(draft.role === v)}">${l}</button>`)
              .join('')}
          </div>
        </div>

        <div>
          <div class="text-xs text-slate-400 mb-1.5 font-semibold">Giới tính:</div>
          <div class="flex flex-wrap gap-2">
            ${[['all', 'Tất cả'], ['Nam', 'Nam'], ['Nữ', 'Nữ']]
              .map(([v, l]) => `<button data-flt="gender" data-val="${v}" class="${btnCls(draft.gender === v)}">${l}</button>`)
              .join('')}
          </div>
        </div>

        <div>
          <div class="text-xs text-slate-400 mb-1.5 font-semibold">Hồn lực:</div>
          <div class="flex flex-wrap gap-2">
            ${[['all', 'Tất cả'], ['bear', 'Hồn Gấu'], ['tiger', 'Hồn Hổ'], ['snake', 'Hồn Rắn'], ['turtle', 'Hồn Rùa'], ['other', 'Khác']]
              .map(([v, l]) => `<button data-flt="soul" data-val="${v}" class="${btnCls(draft.soul === v)}">${l}</button>`)
              .join('')}
          </div>
        </div>

        <div>
          <div class="text-xs text-slate-400 mb-1.5 font-semibold">Vai trò:</div>
          <div class="flex flex-wrap gap-2">
            ${[['all', 'Tất cả'], ['yes', 'Đội trưởng'], ['no', 'Phi đội trưởng']]
              .map(([v, l]) => `<button data-flt="captain" data-val="${v}" class="${btnCls(draft.captain === v)}">${l}</button>`)
              .join('')}
          </div>
        </div>

        <div class="pt-3 border-t border-arcade-700">
          <div class="text-xs font-black uppercase tracking-wider text-sky-400 mb-2">• SẮP XẾP VÕ SĨ</div>
          <div class="flex flex-wrap gap-2">
            ${[['id_desc', 'Thứ tự ID ▼'], ['apt_desc', 'Tư chất ⇅'], ['name_asc', 'Tên A-Z ⇅'], ['rarity_desc', 'Phẩm chất ⇅']]
              .map(([v, l]) => `<button data-flt="sort" data-val="${v}" class="${btnCls(draft.sort === v)}">${l}</button>`)
              .join('')}
          </div>
        </div>
      </div>

      <div class="flex items-center justify-end gap-2 mt-6 pt-4 border-t border-arcade-700">
        <button id="flt-cancel" class="px-4 py-2 rounded-xl bg-arcade-700 hover:bg-arcade-600 text-xs font-black text-slate-200 cursor-pointer">HỦY</button>
        <button id="flt-confirm" class="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 text-xs font-black shadow cursor-pointer">XÁC NHẬN</button>
      </div>
    </div>
  `;

  const bind = () => {
    openModal(renderModalBody(), 'max-w-xl');
    document.querySelectorAll('[data-flt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draft[btn.dataset.flt] = btn.dataset.val;
        bind();
      });
    });
    document.getElementById('flt-reset-all')?.addEventListener('click', () => {
      draft = { ...DEFAULT_FILTER_STATE };
      bind();
    });
    document.getElementById('flt-close')?.addEventListener('click', closeModal);
    document.getElementById('flt-cancel')?.addEventListener('click', closeModal);
    document.getElementById('flt-confirm')?.addEventListener('click', () => {
      filterState = { ...draft };
      closeModal();
      onApply();
    });
  };
  bind();
}

export function mountFighterToolbarAndGrid(container, baseList) {
  const renderList = () => {
    const filtered = applyFighterFilters(baseList);
    const gridCls =
      viewMode === 'compact'
        ? 'grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-11 xl:grid-cols-12 gap-2'
        : 'grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3';

    const gridEl = container.querySelector('#fighter-grid-box');
    const countEl = container.querySelector('#fighter-count-label');
    const statusEl = container.querySelector('#fighter-filter-status');
    const toolbarCard = container.querySelector('#toolbar-card-view');
    const toolbarCompact = container.querySelector('#toolbar-compact-view');

    if (toolbarCard && toolbarCompact) {
      toolbarCard.classList.toggle('hidden', viewMode === 'compact');
      toolbarCompact.classList.toggle('hidden', viewMode !== 'compact');
    }

    if (gridEl) {
      gridEl.className = gridCls;
      gridEl.innerHTML = renderFighterCardGrid(filtered);
    }
    if (countEl) {
      countEl.innerHTML = `Hiển thị <span class="font-black text-sky-400">${filtered.length}</span> / ${baseList.length} võ sĩ`;
    }
    if (statusEl) {
      statusEl.textContent = describeActiveFilter();
    }
  };

  container.querySelector('#btn-open-filter-popup')?.addEventListener('click', () => openFilterPopup(renderList));
  container.querySelector('#card-search-input')?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderList();
  });
  container.querySelector('#btn-view-card')?.addEventListener('click', () => {
    viewMode = 'card';
    renderList();
  });
  container.querySelector('#btn-view-compact')?.addEventListener('click', () => {
    viewMode = 'compact';
    renderList();
  });
  container.querySelector('#btn-back-to-card')?.addEventListener('click', () => {
    viewMode = 'card';
    renderList();
  });

  renderList();
}

export function renderToolbarMarkup(initialCount) {
  return `
    <div id="toolbar-card-view" class="rounded-2xl bg-arcade-800 border border-arcade-700 p-3.5 sm:p-4 mb-5 shadow-lg">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <button id="btn-open-filter-popup" type="button"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs sm:text-sm shadow cursor-pointer">
            <span>⧩ LỌC ▼</span>
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <div class="relative flex-1 sm:w-64">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">🔍</span>
            <input id="card-search-input" type="search" value="${escapeHtml(searchQuery)}"
              placeholder="Nhập tên võ sĩ..."
              class="w-full pl-9 pr-3 py-2 rounded-xl bg-arcade-900 border border-arcade-600 text-xs sm:text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-sky-400" />
          </div>
          <div class="inline-flex rounded-xl bg-arcade-900 p-1 border border-arcade-700">
            <button id="btn-view-card" type="button"
              class="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer">
              <span>⊞</span> Thẻ Bài
            </button>
            <button id="btn-view-compact" type="button"
              class="px-3 py-1.5 rounded-lg text-slate-300 hover:text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
              <span>☰</span> Thu Gọn
            </button>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-arcade-700/70 text-xs text-slate-400">
        <div>Đang lọc: <span id="fighter-filter-status" class="italic text-slate-300">Tất cả võ sĩ (Chưa chọn tiêu chí nào)</span></div>
        <div id="fighter-count-label">Hiển thị <span class="font-black text-sky-400">${initialCount}</span> / ${initialCount} võ sĩ</div>
      </div>
    </div>

    <div id="toolbar-compact-view" class="hidden rounded-2xl bg-arcade-800 border border-arcade-700 p-3 mb-5 flex items-center justify-between">
      <button id="btn-back-to-card" type="button" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black cursor-pointer">
        ← Quay về Thẻ Bài
      </button>
      <span class="text-xs text-slate-400">Chế độ xem Thu Gọn (Bấm vào ảnh để xem chi tiết)</span>
    </div>

    <div id="fighter-grid-box"></div>
  `;
}

export function renderFighterDirectory(root, mode = 'tc15') {
  const tc15List = FIGHTERS.filter((f) => f.aptitude === 15);
  const otherList = FIGHTERS.filter((f) => f.aptitude < 15);
  const activeList = mode === 'tc15' ? tc15List : otherList;

  root.innerHTML = `
    <div class="text-center mb-4">
      <h1 class="text-2xl sm:text-4xl font-black uppercase tracking-tight text-slate-900 dark:text-white mb-3">
        ${mode === 'tc15' ? 'VÕ SĨ TƯ CHẤT 15' : 'VÕ SĨ TƯ CHẤT KHÁC'}
      </h1>

      <div class="inline-flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-2xl bg-arcade-800 border border-arcade-700 shadow-lg">
        <a href="#/nhan-vat"
           class="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 transition ${
             mode === 'tc15'
               ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow'
               : 'text-slate-300 hover:text-white'
           }">
          <span>👑</span> Tư Chất 15
          <span class="px-1.5 py-0.5 rounded bg-black/20 font-mono text-[11px]">${tc15List.length}</span>
        </a>
        <a href="#/tu-chat-khac"
           class="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 transition ${
             mode === 'other'
               ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow'
               : 'text-slate-300 hover:text-white'
           }">
          <span>⚡</span> Tư Chất Khác (14 · 13)
          <span class="px-1.5 py-0.5 rounded bg-black/25 font-mono text-[11px]">${otherList.length}</span>
        </a>
      </div>
    </div>

    ${renderToolbarMarkup(activeList.length)}
  `;

  mountFighterToolbarAndGrid(root, activeList);
}

export async function renderFighterDetail(root, slug) {
  root.innerHTML = `
    <div class="max-w-5xl mx-auto py-20 text-center space-y-3">
      <div class="inline-block w-10 h-10 border-4 border-amber-400 border-t-transparent rounded-full animate-spin"></div>
      <p class="text-xs text-slate-400 font-bold">Đang tải hồ sơ võ sĩ...</p>
    </div>
  `;
  const f = await getFighterDetailAsync(slug);
  if (!f) {
    root.innerHTML = `
      <div class="py-16 text-center">
        <h2 class="text-2xl font-black text-rose-400">Không tìm thấy võ sĩ "${escapeHtml(slug)}"</h2>
        <a href="#/" class="inline-block mt-4 px-5 py-2.5 rounded-xl bg-arcade-800 border border-arcade-600 text-sm font-bold">← Quay lại danh sách võ sĩ</a>
      </div>
    `;
    return;
  }

  const rm = ROLE_META[f.role] || ROLE_META.ki;
  const sm = SOUL_META[f.soul] || SOUL_META.other;
  const fbAvatar = escapeHtml(avatarFallbackDataUri(f.name, f.role));
  const fbCard = escapeHtml(cardFallbackDataUri(f.name, f.role, f.aptitude));

  const renderSkillCard = (skillObj, badgeLabel, accentBorder, defaultTier) => {
    if (!skillObj) return '';
    const tierKeys = Object.keys(skillObj.tiers || {});
    const activeTier = defaultTier && tierKeys.includes(defaultTier) ? defaultTier : tierKeys[0];
    return `
      <div class="skill-card rounded-2xl bg-arcade-800 border ${accentBorder} p-4 sm:p-5 shadow-lg" data-skill-card>
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl bg-arcade-950 border border-arcade-600 flex items-center justify-center text-xl shadow overflow-hidden shrink-0">
              ${
                skillObj.icon
                  ? `<img src="${escapeHtml(skillObj.icon)}" alt="${escapeHtml(skillObj.name)}" class="w-full h-full object-cover" onerror="this.style.display='none';this.parentElement.textContent='⚡'" />`
                  : '⚡'
              }
            </div>
            <div>
              <span class="inline-block px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-black uppercase tracking-wider mb-1">${badgeLabel}</span>
              <h3 class="text-base sm:text-lg font-black text-white">${escapeHtml(skillObj.name)}</h3>
            </div>
          </div>

          ${
            tierKeys.length > 1
              ? `<div class="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-arcade-950 border border-arcade-700">
                  ${tierKeys
                    .map(
                      (tk) => `
                    <button type="button" data-tier-btn="${escapeHtml(tk)}"
                      class="px-3 py-1.5 rounded-lg text-[11px] font-black transition cursor-pointer ${
                        tk === activeTier ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                      }">${escapeHtml(tk)}</button>
                  `
                    )
                    .join('')}
                </div>`
              : ''
          }
        </div>

        <div class="space-y-3">
          ${tierKeys
            .map((tk) => {
              const tTitle = skillObj.tierTitles?.[tk] || skillObj.name;
              const lines = String(skillObj.tiers[tk] || '')
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean);
              return `
            <div data-tier-panel="${escapeHtml(tk)}" class="${tk === activeTier ? '' : 'hidden'} rounded-xl bg-arcade-900/90 border border-arcade-700 p-4">
              <div class="flex items-center gap-2 mb-2.5 pb-2 border-b border-arcade-800">
                <span class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-black">${escapeHtml(tk)}</span>
                <span class="text-xs sm:text-sm font-black text-amber-200">${escapeHtml(tTitle)}</span>
              </div>
              <div class="space-y-2 text-xs sm:text-sm leading-relaxed text-slate-200">
                ${lines
                  .map((ln) => {
                    const formatted = formatSkillText(ln).replace(/^◆\s*/, '<span class="text-amber-400 mr-1.5">◆</span>');
                    return `<p>${formatted}</p>`;
                  })
                  .join('')}
              </div>
            </div>
          `;
            })
            .join('')}
        </div>
      </div>
    `;
  };

  root.innerHTML = `
    <div class="max-w-5xl mx-auto space-y-5">
      <div class="flex items-center justify-between">
        <a href="#/${f.aptitude >= 15 ? 'nhan-vat' : 'tu-chat-khac'}" class="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-400 hover:text-white transition">
          ← Quay lại danh sách võ sĩ
        </a>
        <span class="badge-rarity-${f.rarity.toLowerCase()}">${f.rarity} · ID #${f.id}</span>
      </div>

      <!-- HERO BANNER -->
      <section class="relative overflow-hidden rounded-2xl bg-arcade-850 border-2 ${rm.borderClass} p-4 sm:p-6 shadow-xl">
        <img src="${fighterCardUrl(f.slug)}" alt="" class="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-15 blur-sm" onerror="this.style.display='none'" />
        <div class="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div class="lg:col-span-7 flex flex-col sm:flex-row items-center sm:items-start gap-4">
            <div class="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-2xl overflow-hidden border-2 ${rm.borderClass} bg-arcade-950 shadow-lg">
              <img src="${fighterAvatarUrl(f.slug)}" alt="${escapeHtml(f.name)}" class="w-full h-full object-cover" onerror="this.onerror=null;this.src='${fbAvatar}'" />
              ${f.season ? `<span class="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-emerald-600 text-[10px] font-black text-white shadow">MÙA ${f.season}</span>` : ''}
            </div>
            <div class="text-center sm:text-left">
              <div class="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 mb-1.5">
                <span class="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/45 text-amber-300 text-[11px] font-black">★ TƯ CHẤT ${f.aptitude}</span>
                <span class="px-2 py-0.5 rounded-full border ${rm.badgeClass} text-[11px] font-black">● ${rm.fullLabel.toUpperCase()}</span>
                <span class="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/35 text-sky-300 text-[11px] font-bold">${f.gender === 'Nam' ? '♂' : '♀'} ${f.gender}</span>
              </div>
              <h1 class="text-2xl sm:text-3xl font-black text-white tracking-tight">${escapeHtml(f.name)}</h1>
              <p class="text-sm font-bold text-amber-400 mt-0.5">${escapeHtml(f.hanViet)}</p>
              <p class="text-xs text-slate-400 mt-1.5 italic">"${escapeHtml(f.tagline)}"</p>
            </div>
          </div>

          <!-- 2x2 Info Grid -->
          <div class="lg:col-span-5 grid grid-cols-2 gap-2.5">
            <div class="rounded-xl bg-arcade-950/85 border border-arcade-700 p-3">
              <div class="text-[10px] font-black uppercase text-slate-400">Thuộc Tính Hệ</div>
              <div class="text-sm font-black ${f.role === 'da' ? 'text-red-400' : f.role === 've' ? 'text-amber-400' : 'text-purple-400'} mt-0.5">${rm.fullLabel}</div>
              <div class="text-[11px] text-slate-400 mt-0.5">${rm.shortDesc}</div>
            </div>
            <div class="rounded-xl bg-arcade-950/85 border border-arcade-700 p-3">
              <div class="text-[10px] font-black uppercase text-slate-400">Tư Chất Chiến Đấu</div>
              <div class="text-sm font-black text-amber-300 mt-0.5">Tư chất ${f.aptitude}</div>
              <div class="text-[11px] text-slate-400 mt-0.5">${f.aptitude >= 15 ? 'Võ sĩ đỉnh cao meta' : 'Võ sĩ chiến thuật / Duyên'}</div>
            </div>
            <div class="rounded-xl bg-arcade-950/85 border border-arcade-700 p-3">
              <div class="text-[10px] font-black uppercase text-slate-400">Hồn Lực</div>
              <div class="flex items-center gap-1.5 text-sm font-black ${sm.color} mt-0.5">
                ${
                  f.soulIcon
                    ? `<img src="${escapeHtml(f.soulIcon)}" alt="${escapeHtml(f.soulName || sm.name)}" class="w-5 h-5 rounded object-contain shrink-0" onerror="this.style.display='none'" />`
                    : `<span>${sm.icon}</span>`
                }
                <span class="truncate">${escapeHtml(f.soulName || sm.name)}</span>
              </div>
              <div class="text-[11px] text-slate-400 mt-0.5 line-clamp-2">${escapeHtml(f.soulDesc || sm.desc)}</div>
            </div>
            <div class="rounded-xl bg-arcade-950/85 border border-arcade-700 p-3">
              <div class="text-[10px] font-black uppercase text-slate-400">Trang Bị Kích Hoạt</div>
              <div class="flex items-center gap-1.5 mt-1.5">
                ${
                  Array.isArray(f.equipItems) && f.equipItems.length
                    ? f.equipItems
                        .map(
                          (eq) => `
                      <div class="w-8 h-8 rounded-lg border border-amber-500/40 bg-black/60 p-0.5 flex items-center justify-center shrink-0" title="${escapeHtml(eq.name)}">
                        <img src="${escapeHtml(eq.icon)}" alt="${escapeHtml(eq.name)}" class="w-full h-full object-contain" loading="lazy" onerror="this.style.display='none'" />
                      </div>
                    `
                        )
                        .join('')
                    : `<span class="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-sm" title="Thần Binh">🔮</span>
                       <span class="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-sm" title="Huy Hiệu">🏅</span>
                       <span class="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sm" title="Sách Kỹ Năng">📘</span>`
                }
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- TAGS -->
      <section class="rounded-2xl bg-arcade-800 border border-arcade-700 p-4 sm:p-5">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div class="flex items-center gap-2">
            <span>🏷️</span>
            <h2 class="text-sm sm:text-base font-black text-white">Đặc Điểm & Thẻ Phân Loại</h2>
            <span class="px-2 py-0.5 rounded-full bg-arcade-700 text-[11px] font-bold text-slate-300">${f.tags.length} nhãn</span>
          </div>
          <span class="text-[11px] text-slate-400">Bấm vào nhãn để tra cứu các võ sĩ có cùng đặc tính chiến đấu</span>
        </div>
        <div class="flex flex-wrap gap-2">
          ${f.tags
            .map((ts) => {
              const t = TAG_BY_SLUG[ts];
              if (!t) return '';
              return `
                <a href="#/nhan/${t.slug}"
                   class="inline-flex items-center gap-2 px-2.5 py-1 rounded-xl bg-arcade-900 hover:bg-arcade-700 border border-arcade-600 transition text-xs font-bold text-slate-100">
                  ${
                    t.icon
                      ? `<img src="${escapeHtml(t.icon)}" alt="${escapeHtml(t.cn)}" loading="lazy" class="h-6 w-auto object-contain shrink-0" />`
                      : `<span class="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-black">${escapeHtml(t.cn)}</span>`
                  }
                  <span>${escapeHtml(t.name)}</span>
                </a>
              `;
            })
            .join('')}
        </div>
      </section>

      <!-- BIO -->
      <section class="rounded-2xl bg-arcade-800 border border-arcade-700 p-5">
        <div class="flex items-center gap-2.5 mb-3">
          <span class="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center">📖</span>
          <div>
            <h2 class="text-base font-black text-white">Giới Thiệu Võ Sĩ</h2>
            <p class="text-[11px] text-slate-400">Tiểu sử xuất thân và đặc điểm hình thái chiến đấu</p>
          </div>
        </div>
        <div class="space-y-2 text-xs sm:text-sm leading-relaxed text-slate-300 mb-4">
          ${(f.bioLines || []).map((ln) => `<p>${escapeHtml(ln)}</p>`).join('')}
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div class="rounded-xl bg-arcade-900 border border-arcade-700 p-2.5"><span class="text-slate-400 block text-[10px]">Chiều cao</span><strong class="text-white">${f.height}</strong></div>
          <div class="rounded-xl bg-arcade-900 border border-arcade-700 p-2.5"><span class="text-slate-400 block text-[10px]">Cân nặng</span><strong class="text-white">${f.weight}</strong></div>
          <div class="rounded-xl bg-arcade-900 border border-arcade-700 p-2.5"><span class="text-slate-400 block text-[10px]">Phe / Tổ chức</span><strong class="text-amber-300">${escapeHtml(f.faction)}</strong></div>
          <div class="rounded-xl bg-arcade-900 border border-arcade-700 p-2.5"><span class="text-slate-400 block text-[10px]">Sở thích</span><strong class="text-slate-200 line-clamp-1">${escapeHtml(f.hobby)}</strong></div>
        </div>
      </section>

      <!-- DUYÊN PHẬN & DUYÊN NGẦM -->
      <section class="rounded-2xl bg-arcade-800 border border-arcade-700 p-5 space-y-5">
        <div class="flex items-center justify-between flex-wrap gap-2">
          <h2 class="text-base sm:text-lg font-black text-white">💞 Duyên Phận, Trang Bị & Duyên Ngầm Đồng Đội</h2>
          <a href="#/duyen-ngam" class="text-xs font-bold text-rose-400 hover:underline">Xem toàn bộ Duyên Ngầm →</a>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="space-y-2.5">
            <h3 class="text-xs font-black uppercase text-amber-400">Duyên Đồng Đội</h3>
            ${f.teammateBonds
              .map(
                (b) => `
              <div class="rounded-xl bg-arcade-900 border border-arcade-700 p-3 flex items-center justify-between gap-3">
                <div>
                  <div class="text-xs font-black text-white">${escapeHtml(b.title)}</div>
                  <div class="flex flex-wrap gap-1.5 mt-1.5">
                    ${b.slugs
                      .map((bs) => {
                        const bf = getFighterDetail(bs);
                        return bf ? `<a href="#/nhan-vat/${bf.slug}" class="px-2 py-0.5 rounded bg-arcade-800 border border-arcade-600 text-[11px] font-bold text-sky-300 hover:border-sky-400">${escapeHtml(bf.name)}</a>` : '';
                      })
                      .join('')}
                  </div>
                </div>
                <span class="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-black">${escapeHtml(b.buff)}</span>
              </div>
            `
              )
              .join('')}
          </div>

          <div class="space-y-2.5">
            <h3 class="text-xs font-black uppercase text-purple-400">Duyên Trang Bị</h3>
            ${f.equipBonds
              .map(
                (eb) => `
              <div class="rounded-xl bg-arcade-900 border border-arcade-700 p-3 flex items-center justify-between gap-3">
                <div class="flex items-center gap-2.5 min-w-0">
                  ${eb.icon ? `<img src="${escapeHtml(eb.icon)}" alt="${escapeHtml(eb.name)}" class="w-9 h-9 rounded-lg border border-amber-500/40 bg-black/50 p-0.5 object-contain shrink-0" loading="lazy" onerror="this.style.display='none'" />` : ''}
                  <div class="min-w-0">
                    <div class="text-xs font-black text-white truncate">${escapeHtml(eb.name)}</div>
                    <div class="text-[11px] text-slate-400">${escapeHtml(eb.slot)}</div>
                  </div>
                </div>
                <span class="shrink-0 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-black">${escapeHtml(eb.buff)}</span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="pt-4 border-t border-arcade-700">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-xs font-black uppercase text-rose-400">Duyên Ngầm Đồng Đội</h3>
            <span class="text-[10px] font-mono font-bold text-rose-300/80 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">${f.secretBonds.length} Võ sĩ</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            ${f.secretBonds
              .map((bs, idx) => {
                const partner = getFighterDetail(bs);
                const pName = partner?.name || bs;
                const pSlug = partner?.slug || bs;
                const pRole = partner?.role || 'ki';
                const pApt = partner?.aptitude || 14;
                const prm = ROLE_META[pRole] || ROLE_META.ki;
                const pfb = escapeHtml(avatarFallbackDataUri(pName, pRole));
                return `
                  <a href="#/nhan-vat/${pSlug}" class="flex items-center gap-3 p-3 rounded-xl bg-arcade-900 hover:bg-rose-950/30 border border-rose-500/30 hover:border-rose-400 transition">
                    <div class="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border-2 border-rose-500/50 bg-arcade-950">
                      <img src="${fighterAvatarUrl(bs)}" alt="${escapeHtml(pName)}" class="w-full h-full object-cover" onerror="this.onerror=null;this.src='${pfb}'" />
                      <span class="absolute top-0.5 left-0.5 px-1 rounded bg-black/80 text-[9px] font-black text-amber-300">#${idx + 1}</span>
                      <span class="absolute bottom-0 right-0 px-1 rounded-tl bg-rose-600 text-white text-[9px] font-black font-mono">${pApt}</span>
                    </div>
                    <div class="min-w-0">
                      <div class="text-xs font-bold text-white truncate">${escapeHtml(pName)}</div>
                      <div class="flex items-center gap-1.5 mt-1">
                        <span class="text-[10px] font-bold px-1.5 py-0.2 rounded border ${prm.badgeClass}">${prm.label}</span>
                        <span class="text-[10px] text-rose-400 font-semibold">Xem →</span>
                      </div>
                    </div>
                  </a>
                `;
              })
              .join('')}
          </div>
        </div>
      </section>

      <!-- APK SKELETAL ANIMATION -->
      ${renderAnimViewerSection(f)}

      <!-- KỸ NĂNG CHIẾN ĐẤU -->
      <section class="space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-lg sm:text-xl font-black uppercase tracking-tight text-white">⚔️ Kỹ Năng Chiến Đấu</h2>
          <span class="text-xs text-slate-400">Chuyển tab GỐC / NHỊ MÔN / TỨ MÔN / TTVK / LỤC MÔN</span>
        </div>
        ${renderSkillCard(f.skills.passive1, 'NỘI TẠI 1', 'border-purple-500/40', 'NHỊ MÔN')}
        ${renderSkillCard(f.skills.passive2, 'NỘI TẠI 2', 'border-indigo-500/40', 'NHỊ MÔN')}
        ${renderSkillCard(f.skills.skill, 'ĐỘC CHIÊU', 'border-amber-500/45', 'TỨ MÔN')}
        ${renderSkillCard(f.skills.ultimate, 'TUYỆT KĨ', 'border-rose-500/50', 'LỤC MÔN')}
      </section>

      <!-- HỒN LỰC 5 -->
      ${
        f.soul5 && Array.isArray(f.soul5.tiers)
          ? `
      <section class="rounded-2xl border border-indigo-500/30 bg-arcade-800 overflow-hidden shadow-xl">
        <div class="p-4 sm:p-5 bg-gradient-to-r from-indigo-950/40 via-arcade-800 to-arcade-800 border-b border-arcade-700 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-2xl shrink-0 overflow-hidden p-0.5">
              ${
                f.soul5.icon
                  ? `<img src="${escapeHtml(f.soul5.icon)}" alt="${escapeHtml(f.soul5.title)}" class="w-full h-full object-contain rounded-lg" onerror="this.style.display='none';this.parentElement.textContent='📘'" />`
                  : '📘'
              }
            </div>
            <div>
              <span class="inline-block px-2.5 py-0.5 rounded text-[10px] font-black tracking-wider uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 mb-1">HỒN LỰC 5 (SÁCH HỒN LỰC)</span>
              <h2 class="text-lg font-black text-white">${escapeHtml(f.soul5.title)}</h2>
              ${f.soul5.subtitle ? `<p class="text-xs text-indigo-200/80 mt-0.5">${escapeHtml(f.soul5.subtitle)}</p>` : ''}
            </div>
          </div>

          ${
            f.soul5.bookName
              ? `<div class="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-black/45 border border-indigo-400/40 shrink-0">
                  ${
                    f.soul5.bookIcon
                      ? `<img src="${escapeHtml(f.soul5.bookIcon)}" alt="${escapeHtml(f.soul5.bookName)}" class="w-10 h-10 object-contain" onerror="this.style.display='none'" />`
                      : '<span class="text-xl">📕</span>'
                  }
                  <div class="text-left leading-tight">
                    <span class="block text-[10px] font-bold uppercase tracking-wider text-indigo-300/80">Vật phẩm kích hoạt</span>
                    <span class="block text-xs font-black text-amber-300">${escapeHtml(f.soul5.bookName)}</span>
                  </div>
                </div>`
              : ''
          }
        </div>

        <div class="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 bg-arcade-900/60">
          ${f.soul5.tiers
            .map(
              (s) => `
            <div class="rounded-xl border border-arcade-700 bg-arcade-800/80 p-3.5 space-y-1.5">
              <span class="inline-block text-xs font-black text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded border border-amber-500/30">${escapeHtml(s.label)}</span>
              <p class="text-xs sm:text-sm text-gray-200 leading-relaxed">${formatSkillText(s.text)}</p>
            </div>
          `
            )
            .join('')}
        </div>
      </section>
      `
          : ''
      }

      <!-- THỜI TRANG ĐẶC BIỆT -->
      ${
        Array.isArray(f.skins) && f.skins.length > 0
          ? `
      <section class="rounded-2xl border border-arcade-700 bg-arcade-800 p-5 sm:p-6 shadow-xl">
        <div class="flex items-center gap-3 pb-4 mb-5 border-b border-arcade-700">
          <span class="w-10 h-10 rounded-xl bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-xl shrink-0">👗</span>
          <div>
            <span class="inline-block px-2 py-0.5 rounded text-[10px] font-black tracking-wider uppercase bg-pink-500/20 text-pink-300 border border-pink-500/30 mb-0.5">THỜI TRANG ĐẶC BIỆT</span>
            <h2 class="text-lg sm:text-xl font-black text-white">Bộ Sưu Tập Trang Phục (${f.skins.length})</h2>
          </div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          ${f.skins
            .map(
              (sk) => `
            <div class="rounded-xl border border-arcade-700 bg-arcade-900/80 overflow-hidden hover:border-pink-500/60 transition flex flex-col">
              <div class="px-3 py-1.5 border-b border-arcade-800 bg-arcade-900/90 flex items-center justify-between">
                <span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-pink-500/15 text-pink-300 border border-pink-500/40">${escapeHtml(sk.label)}</span>
              </div>
              <div class="px-3 py-3 bg-gradient-to-b from-arcade-950 via-arcade-950/70 to-arcade-900 flex items-center justify-center">
                <div class="relative w-full max-w-[185px] aspect-[157/198] mx-auto">
                  <div class="absolute top-[4.5%] bottom-[4.5%] left-[8.5%] right-[8.5%] rounded-[6px] overflow-hidden bg-gradient-to-b from-slate-900 via-arcade-950 to-black">
                    <img src="${escapeHtml(sk.cardImg || fighterCardUrl(f.slug))}" alt="${escapeHtml(sk.name)}" loading="lazy"
                         class="relative z-[1] w-full h-full object-contain object-bottom p-1.5"
                         onerror="this.onerror=null;this.src='${fbCard}'" />
                  </div>
                  ${sk.frameImg ? `<img src="${escapeHtml(sk.frameImg)}" alt="" aria-hidden="true" loading="lazy" class="absolute inset-0 w-full h-full pointer-events-none select-none z-10" onerror="this.style.display='none'" />` : ''}
                </div>
              </div>
              <div class="p-3.5 flex items-center gap-2.5 border-t border-arcade-700 bg-arcade-800/60 mt-auto">
                ${sk.avatarImg ? `<img src="${escapeHtml(sk.avatarImg)}" alt="" class="w-9 h-9 rounded-lg border border-arcade-600 shrink-0 bg-arcade-900" onerror="this.style.display='none'" />` : ''}
                <div class="min-w-0">
                  <p class="text-sm font-bold text-white truncate">${escapeHtml(sk.name)}</p>
                  ${sk.id ? `<p class="text-xs text-gray-400 font-mono">${escapeHtml(sk.id)}</p>` : ''}
                </div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </section>
      `
          : ''
      }

      <div class="flex items-center justify-between pt-2">
        <a href="#/nhan-vat" class="px-4 py-2 rounded-xl bg-arcade-800 border border-arcade-600 text-xs font-bold hover:bg-arcade-700">← Tất cả võ sĩ</a>
        <button id="scroll-top-btn" type="button" class="px-4 py-2 rounded-xl bg-arcade-800 border border-arcade-600 text-xs font-bold hover:bg-arcade-700 cursor-pointer">Lên đầu trang ↑</button>
      </div>
    </div>
  `;

  // Wire skill tier tabs
  root.querySelectorAll('[data-skill-card]').forEach((card) => {
    card.querySelectorAll('[data-tier-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tier = btn.dataset.tierBtn;
        card.querySelectorAll('[data-tier-btn]').forEach((b) => {
          const active = b.dataset.tierBtn === tier;
          b.className = `px-3 py-1.5 rounded-lg text-[11px] font-black transition cursor-pointer ${
            active ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
          }`;
        });
        card.querySelectorAll('[data-tier-panel]').forEach((p) => {
          p.classList.toggle('hidden', p.dataset.tierPanel !== tier);
        });
      });
    });
  });

  mountAnimViewer(root, f);

  root.querySelector('#scroll-top-btn')?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}
