import { FIGHTERS, FIGHTER_BY_SLUG } from '../data/fighters.js';
import { CARD_BOOK_PAGES, CARD_BOOK_COMBOS } from '../data/planners.js';
import { escapeHtml, fighterAvatarUrl, avatarFallbackDataUri, openModal, closeModal } from '../utils.js';

let activePageNum = 1;
let selectedSlotId = 'p1-s1';
let pickerFilter = 'fit'; // 'fit' | 'da' | 've' | 'ki'
let hidePlaced = false;
let pickerQuery = '';
let activePresetLabel = 'Tối Ưu Toàn Diện — Cân bằng tối đa tổng % Công, HP, Thủ, Bạo và Phá Đỡ trên cả 9 trang';

// Initialize slot assignments from defaultSetup of all 9 pages
const slotAssignments = {};
CARD_BOOK_PAGES.forEach((p) => {
  Object.assign(slotAssignments, p.defaultSetup);
});

function computeTotals() {
  const placedSlugs = new Set(Object.values(slotAssignments).filter(Boolean));
  const filledCount = Object.values(slotAssignments).filter(Boolean).length;
  const activeCombos = CARD_BOOK_COMBOS.filter((c) => c.members.every((m) => placedSlugs.has(m)));

  let atkPct = 40.0 + activeCombos.reduce((s, c) => s + (c.stats.atkPct || 0), 0);
  let hpPct = 38.0 + activeCombos.reduce((s, c) => s + (c.stats.hpPct || 0), 0);
  let defPct = 10.0 + activeCombos.reduce((s, c) => s + (c.stats.defPct || 0), 0);
  let critPct = 2.0 + activeCombos.reduce((s, c) => s + (c.stats.critPct || 0), 0);
  let antiCritPct = 3.5 + activeCombos.reduce((s, c) => s + (c.stats.antiCritPct || 0), 0);
  let piercePct = activeCombos.reduce((s, c) => s + (c.stats.piercePct || 0), 0);
  let blockPct = activeCombos.reduce((s, c) => s + (c.stats.blockPct || 0), 0);

  if (filledCount === 0) {
    atkPct = hpPct = defPct = critPct = antiCritPct = piercePct = blockPct = 0;
  }

  return {
    filledCount,
    totalSlots: CARD_BOOK_PAGES.reduce((s, p) => s + p.slots.length, 0),
    activeCombos,
    flatAtk: filledCount * 49,
    flatDef: filledCount * 19,
    flatHp: filledCount * 389,
    atkPct: atkPct.toFixed(2),
    hpPct: hpPct.toFixed(2),
    defPct: defPct.toFixed(2),
    critPct: critPct.toFixed(2),
    antiCritPct: antiCritPct.toFixed(2),
    piercePct: piercePct.toFixed(2),
    blockPct: blockPct.toFixed(2),
  };
}

function applyPreset(kind) {
  if (kind === 'clear-page') {
    const p = CARD_BOOK_PAGES.find((x) => x.page === activePageNum);
    p?.slots.forEach((s) => delete slotAssignments[s.id]);
    activePresetLabel = `Đã xóa toàn bộ ô ở Trang ${activePageNum}`;
    return;
  }
  if (kind === 'clear-all') {
    Object.keys(slotAssignments).forEach((k) => delete slotAssignments[k]);
    activePresetLabel = 'Đã xóa toàn bộ 9 trang';
    return;
  }

  CARD_BOOK_PAGES.forEach((p) => {
    p.slots.forEach((sl, idx) => {
      if (kind === 'optimal') {
        slotAssignments[sl.id] = p.defaultSetup[sl.id];
      } else {
        const pool = FIGHTERS.filter((f) => {
          if (sl.req === 'Nam' && f.gender !== 'Nam') return false;
          if (sl.req === 'Nữ' && f.gender !== 'Nữ') return false;
          if (kind === 'atk' && f.role === 've') return false;
          if (kind === 'def' && f.role === 'da') return false;
          if (kind === 'starter' && f.aptitude > 14) return false;
          return true;
        });
        const pick = pool[(p.page * 7 + idx * 3) % Math.max(1, pool.length)] || FIGHTERS[idx];
        slotAssignments[sl.id] = pick.slug;
      }
    });
  });

  activePresetLabel =
    kind === 'optimal'
      ? 'Tối Ưu Toàn Diện — Cân bằng tối đa tổng % Công, HP, Thủ, Bạo và Phá Đỡ trên cả 9 trang'
      : kind === 'atk'
      ? 'Công & Bạo — Ưu tiên kích hoạt các tổ hợp hệ Đả và Bạo Kích'
      : kind === 'def'
      ? 'Thủ & HP — Ưu tiên sinh tồn, Chặn Đỡ và Kháng Bạo'
      : 'Tân Thủ — Sử dụng võ sĩ Tư Chất 12–14 dễ thu thập';
}

function openAllCombosModal(placedSlugs) {
  openModal(
    `
    <div class="p-5 sm:p-6 space-y-4">
      <div class="flex items-center justify-between pb-3 border-b border-arcade-700">
        <h3 class="text-base sm:text-lg font-black text-white">📜 Danh Sách Tổ Hợp Túc Mệnh (${CARD_BOOK_COMBOS.length})</h3>
        <button id="cb-modal-close" class="w-8 h-8 rounded-lg bg-arcade-700 text-slate-200 font-bold cursor-pointer">✕</button>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[65vh] overflow-y-auto pr-1">
        ${CARD_BOOK_COMBOS.map((c) => {
          const active = c.members.every((m) => placedSlugs.has(m));
          return `
            <div class="rounded-xl p-3 border ${active ? 'bg-emerald-950/30 border-emerald-500/50' : 'bg-arcade-900 border-arcade-700'}">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-black text-white">${escapeHtml(c.name)}</span>
                <span class="px-2 py-0.5 rounded text-[10px] font-black ${active ? 'bg-emerald-500 text-slate-950' : 'bg-arcade-800 text-amber-300'}">${active ? 'ĐÃ KÍCH' : c.tcBonus}</span>
              </div>
              <div class="text-[11px] text-slate-400 mt-1">${escapeHtml(c.group)} · ${c.members.map((m) => FIGHTER_BY_SLUG[m]?.name || m).join(' + ')}</div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `,
    'max-w-4xl'
  );
  document.getElementById('cb-modal-close')?.addEventListener('click', closeModal);
}

export function renderCardBook(root) {
  const totals = computeTotals();
  const pageObj = CARD_BOOK_PAGES.find((p) => p.page === activePageNum) || CARD_BOOK_PAGES[0];
  if (!pageObj.slots.some((s) => s.id === selectedSlotId)) {
    selectedSlotId = pageObj.slots.find((s) => s.isCenter)?.id || pageObj.slots[0].id;
  }
  const activeSlot = pageObj.slots.find((s) => s.id === selectedSlotId);
  const placedOnPage = new Set(pageObj.slots.map((s) => slotAssignments[s.id]).filter(Boolean));
  const placedAll = new Set(Object.values(slotAssignments).filter(Boolean));

  const pageCombos = CARD_BOOK_COMBOS.filter((c) => c.members.some((m) => placedOnPage.has(m))).slice(0, 6);
  const groupedCombos = {};
  pageCombos.forEach((c) => {
    if (!groupedCombos[c.group]) groupedCombos[c.group] = [];
    groupedCombos[c.group].push(c);
  });

  const q = pickerQuery.trim().toLowerCase();
  const pickerFighters = FIGHTERS.filter((f) => {
    if (pickerFilter === 'fit' && activeSlot) {
      if (activeSlot.req === 'Nam' && f.gender !== 'Nam') return false;
      if (activeSlot.req === 'Nữ' && f.gender !== 'Nữ') return false;
    } else if (['da', 've', 'ki'].includes(pickerFilter) && f.role !== pickerFilter) {
      return false;
    }
    if (hidePlaced && placedAll.has(f.slug)) return false;
    if (q && !`${f.name} ${f.hanViet}`.toLowerCase().includes(q)) return false;
    return true;
  }).slice(0, 48);

  root.innerHTML = `
    <div class="rounded-3xl bg-[#0b1322] border border-sky-500/35 p-4 sm:p-6 shadow-2xl space-y-4 planner-dots">
      <!-- Top Title Row -->
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-sky-500/20">
        <div>
          <div class="flex flex-wrap items-center gap-2.5">
            <span class="text-lg sm:text-xl font-black text-sky-300 tracking-wider">TÚC MỆNH</span>
            <span class="text-slate-600">|</span>
            <h1 class="text-base sm:text-xl font-black text-white">SỔ SƯU TẬP THẺ · HỒ SƠ TÚC MỆNH</h1>
            <span class="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/35 text-sky-300 text-[11px] font-bold">Toàn Đội</span>
          </div>
          <div class="flex flex-wrap items-center gap-4 mt-1.5 text-xs font-bold">
            <span class="text-amber-300">Công +${totals.flatAtk.toLocaleString('vi-VN')}</span>
            <span class="text-sky-300">Thủ +${totals.flatDef.toLocaleString('vi-VN')}</span>
            <span class="text-emerald-300">HP +${totals.flatHp.toLocaleString('vi-VN')}</span>
            <span class="text-slate-400">(Ô: <strong class="text-white">${totals.filledCount}/${totals.totalSlots}</strong> · Kích: <strong class="text-amber-300">${totals.activeCombos.length} tổ hợp</strong>)</span>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button id="cb-help-btn" type="button" class="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-300 font-black cursor-pointer">?</button>
          <button id="cb-combos-btn" type="button" class="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-black shadow cursor-pointer">
            Danh Sách Tổ Hợp (${CARD_BOOK_COMBOS.length})
          </button>
        </div>
      </div>

      <!-- Total % & Presets -->
      <div class="rounded-2xl bg-arcade-950/75 border border-sky-500/25 p-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-1.5 text-xs">
          <span class="text-slate-300 font-bold mr-1">Tổng % Túc Mệnh:</span>
          <span class="px-2 py-1 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 font-black">Công +${totals.atkPct}%</span>
          <span class="px-2 py-1 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-black">HP +${totals.hpPct}%</span>
          <span class="px-2 py-1 rounded bg-sky-500/20 border border-sky-500/40 text-sky-300 font-black">Thủ +${totals.defPct}%</span>
          <span class="px-2 py-1 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-black">Bạo +${totals.critPct}%</span>
          <span class="px-2 py-1 rounded bg-purple-500/20 border border-purple-500/40 text-purple-300 font-black">Kháng Bạo +${totals.antiCritPct}%</span>
          <span class="px-2 py-1 rounded bg-slate-700/70 border border-slate-500/40 text-slate-200 font-bold">Phá Đỡ +${totals.piercePct}%</span>
          <span class="px-2 py-1 rounded bg-slate-700/70 border border-slate-500/40 text-slate-200 font-bold">Đỡ +${totals.blockPct}%</span>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <button data-cb-preset="optimal" class="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 text-xs font-black cursor-pointer">🔥 Tối Ưu Toàn Diện</button>
          <button data-cb-preset="atk" class="px-3 py-1.5 rounded-xl bg-arcade-800 border border-arcade-600 text-slate-200 hover:border-rose-400 text-xs font-bold cursor-pointer">⚔️ Công & Bạo</button>
          <button data-cb-preset="def" class="px-3 py-1.5 rounded-xl bg-arcade-800 border border-arcade-600 text-slate-200 hover:border-sky-400 text-xs font-bold cursor-pointer">🛡️ Thủ & HP</button>
          <button data-cb-preset="starter" class="px-3 py-1.5 rounded-xl bg-arcade-800 border border-arcade-600 text-slate-200 hover:border-amber-400 text-xs font-bold cursor-pointer">⭐ Tân Thủ</button>
          <button data-cb-preset="clear-page" class="px-3 py-1.5 rounded-xl bg-arcade-800 border border-arcade-600 text-slate-300 text-xs font-bold cursor-pointer">Xóa trang</button>
          <button data-cb-preset="clear-all" class="px-3 py-1.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs font-bold cursor-pointer">Xóa hết</button>
        </div>
      </div>

      <div class="text-xs text-slate-400">Đang xem mẫu: <span class="text-sky-300 font-semibold">${escapeHtml(activePresetLabel)}</span></div>

      <!-- Main 4-Column Workspace -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <!-- Pages List -->
        <div class="lg:col-span-2 space-y-2">
          ${CARD_BOOK_PAGES.map((p) => {
            const cnt = p.slots.filter((s) => slotAssignments[s.id]).length;
            const active = p.page === activePageNum;
            return `
              <button data-cb-page="${p.page}" class="w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-black cursor-pointer transition ${
                active
                  ? 'bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 border-sky-300 shadow-lg'
                  : 'bg-arcade-900/90 border-arcade-700 text-slate-200 hover:border-sky-400/50'
              }">
                <span>${p.title}</span>
                <span class="font-mono text-[11px] opacity-85">${cnt}/${p.slots.length} · ⚡${Math.max(1, cnt - 1)}</span>
              </button>
            `;
          }).join('')}
        </div>

        <!-- Node Graph Canvas -->
        <div class="lg:col-span-4 rounded-2xl bg-arcade-950/85 border border-sky-500/30 p-4">
          <div class="flex items-center justify-between mb-2">
            <span class="text-sm font-black text-white">${pageObj.title} (${pageObj.slots.filter((s) => slotAssignments[s.id]).length}/${pageObj.slots.length})</span>
            <span class="text-[11px] text-slate-400">${pageObj.unlockText}</span>
          </div>

          <div class="relative w-full h-[390px] rounded-xl bg-arcade-900/50 border border-arcade-800 overflow-hidden">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" class="absolute inset-0 w-full h-full pointer-events-none">
              ${pageObj.edges
                .map((e) => {
                  const a = pageObj.slots.find((s) => s.id === e.from);
                  const b = pageObj.slots.find((s) => s.id === e.to);
                  if (!a || !b) return '';
                  return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${e.color}" stroke-width="1.2" stroke-opacity="0.8" />`;
                })
                .join('')}
            </svg>

            ${pageObj.slots
              .map((sl) => {
                const fSlug = slotAssignments[sl.id];
                const f = fSlug ? FIGHTER_BY_SLUG[fSlug] : null;
                const isSel = sl.id === selectedSlotId;
                const fb = f ? escapeHtml(avatarFallbackDataUri(f.name, f.role)) : '';
                return `
                  <div style="left:${sl.x}%;top:${sl.y}%;transform:translate(-50%,-50%)" class="absolute flex flex-col items-center">
                    <div data-cb-slot="${sl.id}" class="relative w-16 h-16 rounded-xl cursor-pointer transition ${
                      isSel ? 'ring-2 ring-amber-400 shadow-glow-ur scale-105' : 'hover:scale-105'
                    } ${f ? 'bg-arcade-950 border-2 border-sky-400/70' : 'bg-arcade-850 border-2 border-dashed border-slate-500'}">
                      ${
                        f
                          ? `<img src="${fighterAvatarUrl(f.slug)}" alt="${escapeHtml(f.name)}" class="w-full h-full object-cover rounded-lg" onerror="this.onerror=null;this.src='${fb}'" />`
                          : `<div class="w-full h-full flex items-center justify-center text-slate-500 text-lg font-black">+</div>`
                      }
                      <span class="absolute -top-2 right-0 px-1.5 py-0.2 rounded text-[9px] font-black ${
                        sl.req === 'Nam' ? 'bg-emerald-600 text-white' : sl.req === 'Nữ' ? 'bg-rose-600 text-white' : 'bg-purple-600 text-white'
                      }">${sl.req}</span>
                      ${
                        f
                          ? `<button data-cb-clear="${sl.id}" type="button" class="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center shadow cursor-pointer">✕</button>`
                          : ''
                      }
                    </div>
                    <span class="mt-1 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-bold text-white max-w-[82px] truncate">${f ? escapeHtml(f.name) : sl.label}</span>
                  </div>
                `;
              })
              .join('')}
          </div>
          <p class="text-[11px] text-center text-slate-400 mt-2">Chạm vào ô trên sơ đồ để chọn hoặc thay võ sĩ · Ô #1 (giữa) ăn cả 2 tuyến</p>
        </div>

        <!-- Active Combos on Page -->
        <div class="lg:col-span-3 space-y-3">
          ${Object.entries(groupedCombos).length
            ? Object.entries(groupedCombos)
                .map(
                  ([grp, list]) => `
              <div class="rounded-2xl bg-arcade-950/85 border border-sky-500/25 p-3.5 space-y-2">
                <div class="flex items-center justify-between">
                  <div class="text-xs font-black text-rose-300">${escapeHtml(grp)}</div>
                  <span class="text-[10px] text-slate-400">${list.length} tổ hợp</span>
                </div>
                ${list
                  .map((c) => {
                    const isActive = c.members.every((m) => placedAll.has(m));
                    return `
                    <div class="rounded-xl p-2.5 border ${isActive ? 'bg-arcade-900 border-amber-500/40' : 'bg-arcade-900/50 border-arcade-700 opacity-75'}">
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-black text-white truncate">${escapeHtml(c.name)}</span>
                        <span class="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-black">${c.tcBonus}</span>
                      </div>
                      <div class="text-[10px] text-slate-400 mt-0.5">${c.members.map((m) => FIGHTER_BY_SLUG[m]?.name || m).join(' + ')}</div>
                      <div class="text-[11px] font-bold text-amber-300 mt-1">
                        ${c.stats.atkPct ? `Công +${c.stats.atkPct}% ` : ''}${c.stats.hpPct ? `HP +${c.stats.hpPct}% ` : ''}${c.stats.defPct ? `Thủ +${c.stats.defPct}%` : ''}
                      </div>
                    </div>
                  `;
                  })
                  .join('')}
              </div>
            `
                )
                .join('')
            : `<div class="rounded-2xl bg-arcade-950/80 border border-arcade-700 p-4 text-xs text-slate-400">Chưa có tổ hợp nào ở trang này. Hãy chọn võ sĩ bên phải để lắp vào ô!</div>`}
        </div>

        <!-- Right Fighter Picker -->
        <div class="lg:col-span-3 rounded-2xl bg-arcade-950/85 border border-sky-500/30 p-3.5 space-y-3">
          <div class="grid grid-cols-4 gap-1">
            ${[['fit', 'Hợp Ô'], ['da', 'Đả'], ['ve', 'Vệ'], ['ki', 'Kĩ']]
              .map(
                ([k, l]) => `
              <button data-cb-pflt="${k}" class="py-1.5 rounded-lg text-xs font-black border cursor-pointer ${
                pickerFilter === k ? 'bg-sky-500 text-slate-950 border-sky-300' : 'bg-arcade-900 text-slate-300 border-arcade-700'
              }">${l}</button>
            `
              )
              .join('')}
          </div>

          <div class="flex items-center justify-between text-xs">
            <span class="font-bold text-amber-300">Trang ${activePageNum} · ${activeSlot?.label} (${activeSlot?.req})</span>
            <button id="cb-remove-selected" type="button" class="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-black cursor-pointer">Tháo ô</button>
          </div>

          <div class="flex items-center gap-2">
            <input id="cb-picker-search" type="search" value="${escapeHtml(pickerQuery)}" placeholder="Tìm tên võ sĩ..."
              class="flex-1 px-2.5 py-1.5 rounded-lg bg-arcade-900 border border-arcade-600 text-xs text-white placeholder-slate-400" />
            <label class="flex items-center gap-1 text-[11px] text-slate-300 shrink-0 cursor-pointer">
              <input id="cb-hide-placed" type="checkbox" ${hidePlaced ? 'checked' : ''} /> Ẩn đã lắp
            </label>
          </div>

          <div class="grid grid-cols-3 gap-2 max-h-[300px] overflow-y-auto pr-1">
            ${pickerFighters
              .map((f) => {
                const fb = escapeHtml(avatarFallbackDataUri(f.name, f.role));
                const used = placedAll.has(f.slug);
                return `
                  <button type="button" data-cb-pick="${f.slug}"
                    class="flex flex-col items-center p-1.5 rounded-xl bg-arcade-900 border ${used ? 'border-emerald-500/60' : 'border-arcade-700'} hover:border-amber-400 cursor-pointer transition">
                    <div class="relative w-full aspect-square rounded-lg overflow-hidden">
                      <img src="${fighterAvatarUrl(f.slug)}" alt="${escapeHtml(f.name)}" loading="lazy" class="w-full h-full object-cover" onerror="this.onerror=null;this.src='${fb}'" />
                      <span class="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/80 text-[9px] font-black text-amber-300">TC${f.aptitude}</span>
                    </div>
                    <span class="mt-1 text-[10px] font-bold text-slate-200 line-clamp-1">${escapeHtml(f.name)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  root.querySelector('#cb-help-btn')?.addEventListener('click', () => {
    openModal(
      `<div class="p-5 space-y-3"><div class="flex justify-between items-center"><h3 class="font-black text-white">Hướng Dẫn Sổ Sưu Tập Thẻ</h3><button id="h-c" class="w-8 h-8 rounded bg-arcade-700 text-white">✕</button></div><p class="text-xs sm:text-sm text-slate-300 leading-relaxed">1. Chọn Trang 1–9 bên trái.<br>2. Nhấn vào một ô trên sơ đồ giữa (ô #1 ở trung tâm ăn cả 2 tuyến).<br>3. Chọn võ sĩ ở bảng bên phải để lắp vào ô và kích hoạt Túc Mệnh toàn đội!</p></div>`,
      'max-w-lg'
    );
    document.getElementById('h-c')?.addEventListener('click', closeModal);
  });
  root.querySelector('#cb-combos-btn')?.addEventListener('click', () => openAllCombosModal(placedAll));
  root.querySelectorAll('[data-cb-preset]').forEach((b) =>
    b.addEventListener('click', () => {
      applyPreset(b.dataset.cbPreset);
      renderCardBook(root);
    })
  );
  root.querySelectorAll('[data-cb-page]').forEach((b) =>
    b.addEventListener('click', () => {
      activePageNum = Number(b.dataset.cbPage);
      renderCardBook(root);
    })
  );
  root.querySelectorAll('[data-cb-slot]').forEach((el) =>
    el.addEventListener('click', () => {
      selectedSlotId = el.dataset.cbSlot;
      renderCardBook(root);
    })
  );
  root.querySelectorAll('[data-cb-clear]').forEach((el) =>
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      delete slotAssignments[el.dataset.cbClear];
      renderCardBook(root);
    })
  );
  root.querySelector('#cb-remove-selected')?.addEventListener('click', () => {
    delete slotAssignments[selectedSlotId];
    renderCardBook(root);
  });
  root.querySelectorAll('[data-cb-pflt]').forEach((b) =>
    b.addEventListener('click', () => {
      pickerFilter = b.dataset.cbPflt;
      renderCardBook(root);
    })
  );
  root.querySelector('#cb-picker-search')?.addEventListener('input', (e) => {
    pickerQuery = e.target.value;
    renderCardBook(root);
  });
  root.querySelector('#cb-hide-placed')?.addEventListener('change', (e) => {
    hidePlaced = e.target.checked;
    renderCardBook(root);
  });
  root.querySelectorAll('[data-cb-pick]').forEach((b) =>
    b.addEventListener('click', () => {
      slotAssignments[selectedSlotId] = b.dataset.cbPick;
      renderCardBook(root);
    })
  );
}
