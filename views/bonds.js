import { FIGHTERS, resolveFighter } from '../data/fighters.js';
import { escapeHtml, fighterAvatarUrl, avatarFallbackDataUri } from '../utils.js';

let bondTab = 'all';
let bondQuery = '';

export function renderBonds(root) {
  const tc15Count = FIGHTERS.filter((f) => f.aptitude >= 15).length;
  const otherCount = FIGHTERS.filter((f) => f.aptitude < 15).length;
  const withBondsCount = FIGHTERS.filter((f) => f.secretBonds.length > 0).length;

  const renderGrid = () => {
    const q = bondQuery.trim().toLowerCase();
    const list = FIGHTERS.filter((f) => {
      if (bondTab === 'tc15' && f.aptitude < 15) return false;
      if (bondTab === 'other' && f.aptitude >= 15) return false;
      if (bondTab === 'has' && f.secretBonds.length === 0) return false;
      if (bondTab === 'none' && f.secretBonds.length > 0) return false;
      if (q) {
        const partners = f.secretBonds.map((s) => resolveFighter(s)?.name || s).join(' ');
        if (!`${f.name} ${f.hanViet} ${partners}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const countEl = root.querySelector('#bond-count-display');
    const gridEl = root.querySelector('#bond-grid');
    if (countEl) countEl.innerHTML = `Hiển thị: <span class="font-black text-amber-400">${list.length}</span> / ${FIGHTERS.length} võ sĩ`;

    if (gridEl) {
      gridEl.innerHTML = list
        .map((f) => {
          const fb = escapeHtml(avatarFallbackDataUri(f.name, f.role));
          return `
            <div class="rounded-2xl bg-arcade-800 border border-arcade-700 hover:border-rose-400/50 p-3.5 sm:p-4 flex items-center justify-between gap-2 sm:gap-4 transition shadow">
              <a href="#/nhan-vat/${f.slug}" class="flex flex-col items-center w-20 sm:w-24 shrink-0 group">
                <div class="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 border-amber-400/70 bg-arcade-950">
                  <img src="${fighterAvatarUrl(f.slug)}" alt="${escapeHtml(f.name)}" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition" onerror="this.onerror=null;this.src='${fb}'" />
                  <span class="absolute bottom-0.5 right-0.5 px-1 rounded bg-amber-500 text-slate-950 text-[10px] font-black">${f.aptitude}</span>
                </div>
                <span class="mt-1.5 text-[11px] font-bold text-white text-center line-clamp-1 group-hover:text-amber-300">${escapeHtml(f.name)}</span>
              </a>

              <span class="text-rose-400 font-black text-lg shrink-0">➔</span>

              <div class="grid grid-cols-3 gap-2 flex-1">
                ${f.secretBonds
                  .map((ps, idx) => {
                    const p = resolveFighter(ps);
                    const pName = p?.name || ps;
                    const pSlug = p?.slug || ps;
                    const pRole = p?.role || 'ki';
                    const pApt = p?.aptitude || 14;
                    const pfb = escapeHtml(avatarFallbackDataUri(pName, pRole));
                    return `
                      <a href="#/nhan-vat/${pSlug}" class="flex flex-col items-center group">
                        <div class="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden border border-arcade-600 group-hover:border-rose-400 bg-arcade-950">
                          <img src="${fighterAvatarUrl(ps)}" alt="${escapeHtml(pName)}" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition" onerror="this.onerror=null;this.src='${pfb}'" />
                          <span class="absolute top-0.5 left-0.5 px-1 rounded bg-black/80 text-[9px] font-black text-slate-200">#${idx + 1}</span>
                          <span class="absolute bottom-0.5 right-0.5 px-1 rounded bg-rose-600 text-white text-[9px] font-black">${pApt}</span>
                        </div>
                        <span class="mt-1 text-[10px] font-semibold text-slate-300 text-center line-clamp-1 group-hover:text-rose-300">${escapeHtml(pName)}</span>
                      </a>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          `;
        })
        .join('');
    }
  };

  root.innerHTML = `
    <div class="space-y-5">
      <div class="text-center space-y-2">
        <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/35 text-rose-300 text-[11px] font-black uppercase">
          💞 LIÊN KẾT DUYÊN NGẦM ĐỒNG ĐỘI
        </div>
        <h1 class="text-2xl sm:text-4xl font-black uppercase text-white">TRA CỨU DUYÊN NGẦM VÕ SĨ</h1>
        <p class="text-xs sm:text-sm text-slate-400">Ảnh to rõ nét, 4 võ sĩ đặt gần nhau trực quan: Võ sĩ chính kết nối 3 vị trí Duyên Ngầm.</p>

        <div class="inline-flex flex-wrap justify-center gap-2 p-2 rounded-2xl bg-arcade-800 border border-arcade-700 mt-3">
          ${[
            ['all', 'Tất Cả', FIGHTERS.length],
            ['tc15', '👑 Tư Chất 15', tc15Count],
            ['other', '⭐ Tư Chất Khác', otherCount],
            ['has', '✅ Đã Có Duyên', withBondsCount],
            ['none', '⏳ Chưa Có Duyên', 0],
          ]
            .map(
              ([id, lbl, cnt]) => `
            <button data-bond-tab="${id}" class="px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer transition ${
              bondTab === id
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'bg-arcade-900 text-slate-300 hover:text-white border border-arcade-700'
            }">
              <span>${lbl}</span>
              <span class="px-1.5 py-0.5 rounded bg-black/25 font-mono text-[10px]">${cnt}</span>
            </button>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="rounded-2xl bg-arcade-800 border border-arcade-700 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="relative flex-1 sm:max-w-md">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
          <input id="bond-search" type="search" value="${escapeHtml(bondQuery)}"
            placeholder="Tìm theo tên võ sĩ..."
            class="w-full pl-9 pr-3 py-2 rounded-xl bg-arcade-900 border border-arcade-600 text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:border-rose-400" />
        </div>
        <div id="bond-count-display" class="text-xs text-slate-400"></div>
      </div>

      <div id="bond-grid" class="grid grid-cols-1 lg:grid-cols-2 gap-4"></div>
    </div>
  `;

  root.querySelector('#bond-search')?.addEventListener('input', (e) => {
    bondQuery = e.target.value;
    renderGrid();
  });
  root.querySelectorAll('[data-bond-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      bondTab = b.dataset.bondTab;
      renderBonds(root);
    });
  });

  renderGrid();
}
