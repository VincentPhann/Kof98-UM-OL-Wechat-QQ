import { CHESTS, CHEST_GROUPS, CHEST_BY_ID } from '../data/systems.js';
import { escapeHtml, openModal, closeModal, showToast } from '../utils.js';

let chestGroup = 'all';
let chestOpenType = 'all';
let chestQuality = 'all';
let chestQuery = '';

function rollChestDrop(chest) {
  const r = Math.random() * 100;
  let acc = 0;
  for (const d of chest.drops) {
    acc += d.rate;
    if (r <= acc) return d;
  }
  return chest.drops[0];
}

function openChestModal(chestId) {
  const chest = CHEST_BY_ID[chestId];
  if (!chest) return;

  let simResults = [];
  let itemFilter = '';

  const qBadge = {
    red: 'bg-rose-500/20 border-rose-500/50 text-rose-300',
    orange: 'bg-amber-500/20 border-amber-500/50 text-amber-300',
    purple: 'bg-purple-500/20 border-purple-500/50 text-purple-300',
  };
  const qLabel = { red: 'Đỏ', orange: 'Cam', purple: 'Tím' };
  const openLabel = { random: '🎲 Ngẫu Nhiên', select: '🎯 Tự Chọn', fixed: '📦 Cố Định' };

  const renderModal = () => {
    const q = itemFilter.trim().toLowerCase();
    const drops = chest.drops.filter((d) => !q || `${d.name} ${d.code}`.toLowerCase().includes(q));

    openModal(
      `
      <div class="p-5 sm:p-6 space-y-5">
        <div class="flex items-center justify-between pb-3 border-b border-arcade-700">
          <h3 class="text-sm sm:text-base font-black text-white truncate">${escapeHtml(chest.name)}</h3>
          <div class="flex items-center gap-2 shrink-0">
            <button id="chest-copy-link" type="button" class="px-3 py-1.5 rounded-lg bg-arcade-700 hover:bg-arcade-600 text-xs font-bold text-slate-200 cursor-pointer">🔗 Sao chép link</button>
            <button id="chest-modal-close" type="button" class="w-8 h-8 rounded-lg bg-arcade-700 hover:bg-arcade-600 text-slate-200 font-bold cursor-pointer">✕</button>
          </div>
        </div>

        <div class="flex flex-col sm:flex-row gap-4 items-start">
          <div class="w-20 h-20 rounded-2xl bg-arcade-950 border-2 border-rose-500/50 flex items-center justify-center text-4xl shrink-0 shadow-lg overflow-hidden p-1.5">
            ${
              chest.icon
                ? `<img src="${escapeHtml(chest.icon)}" alt="${escapeHtml(chest.name)}" class="w-full h-full object-contain" onerror="this.style.display='none';this.parentElement.textContent='🎁'" />`
                : '🎁'
            }
          </div>
          <div class="space-y-1.5">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-2 py-0.5 rounded border text-[11px] font-black ${qBadge[chest.quality]}">${qLabel[chest.quality]}</span>
              <span class="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-black">${openLabel[chest.openType]} - ${chest.drops.length}</span>
              <span class="px-2 py-0.5 rounded bg-arcade-900 border border-arcade-600 text-slate-300 text-[11px] font-mono">ID #${chest.id}</span>
            </div>
            <h2 class="text-xl font-black text-white">${escapeHtml(chest.name)}</h2>
            <div class="text-xs text-slate-400">Tên gốc: <span class="text-slate-300">${escapeHtml(chest.cnName)}</span></div>
            <p class="text-xs sm:text-sm text-slate-300">${escapeHtml(chest.desc)}</p>
          </div>
        </div>

        <!-- Simulator -->
        <div class="rounded-2xl bg-amber-950/25 border border-amber-500/35 p-4 space-y-3">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div class="text-xs font-black uppercase text-amber-300">🎲 GIẢ LẬP MỞ RƯƠNG (ĐÚNG TỶ LỆ APK)</div>
              <div class="text-[11px] text-slate-400">Thử vận may trước khi mở rương thật trong game.</div>
            </div>
            <div class="flex items-center gap-2">
              <button id="sim-open-1" type="button" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer">Mở x1</button>
              <button id="sim-open-10" type="button" class="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 hover:brightness-110 text-white text-xs font-black cursor-pointer">Mở x10</button>
            </div>
          </div>

          ${
            simResults.length
              ? `
            <div class="pt-3 border-t border-amber-500/20">
              <div class="text-[11px] font-bold text-emerald-300 mb-2">Kết quả vừa mở (${simResults.length} lần):</div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto">
                ${simResults
                  .map(
                    (res, i) => `
                  <div class="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-arcade-950/80 border border-arcade-700 text-xs">
                    <span class="flex items-center gap-2 text-slate-200 truncate">
                      ${res.icon ? `<img src="${escapeHtml(res.icon)}" alt="" class="w-5 h-5 object-contain shrink-0" onerror="this.style.display='none'" />` : ''}
                      <span class="truncate">#${i + 1} · ${escapeHtml(res.name)}</span>
                    </span>
                    <span class="text-amber-400 font-black shrink-0 ml-2">x${res.qty}</span>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>
          `
              : ''
          }
        </div>

        <!-- Drop Table -->
        <div class="space-y-3">
          <div class="text-xs font-black uppercase text-slate-300">BẢNG TỶ LỆ RƠI VẬT PHẨM (${drops.length}/${chest.drops.length})</div>
          <input id="chest-drop-filter" type="search" value="${escapeHtml(itemFilter)}"
            placeholder="Lọc nhanh vật phẩm bên trong (${chest.drops.length} mục)..."
            class="w-full px-3.5 py-2 rounded-xl bg-arcade-900 border border-arcade-600 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-amber-400" />

          <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            ${drops
              .map(
                (d) => `
              <div class="rounded-xl bg-arcade-900 border border-rose-500/35 p-3 space-y-2">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="w-10 h-10 rounded-lg bg-arcade-950 border border-rose-500/45 flex items-center justify-center text-lg shrink-0 overflow-hidden p-0.5">
                      ${
                        d.icon
                          ? `<img src="${escapeHtml(d.icon)}" alt="${escapeHtml(d.name)}" loading="lazy" class="w-full h-full object-contain" onerror="this.style.display='none';this.parentElement.textContent='💎'" />`
                          : '💎'
                      }
                    </span>
                    <div class="min-w-0">
                      <div class="text-xs font-black text-white line-clamp-1">${escapeHtml(d.name)}</div>
                      <div class="flex items-center gap-1.5 mt-1">
                        <span class="px-1.5 py-0.2 rounded bg-arcade-800 text-[10px] font-bold text-slate-200">x${d.qty}</span>
                        <span class="px-1.5 py-0.2 rounded border text-[10px] font-black ${qBadge[d.quality]}">${qLabel[d.quality]}</span>
                      </div>
                      <div class="text-[10px] font-mono text-slate-400 mt-0.5">${escapeHtml(d.code)}</div>
                    </div>
                  </div>
                  <span class="px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-500/45 text-amber-300 text-xs font-black shrink-0">${d.rate}%</span>
                </div>
                <div class="h-1.5 rounded-full bg-arcade-800 overflow-hidden">
                  <div class="h-full bg-gradient-to-r from-rose-500 to-amber-400 rounded-full" style="width:${Math.min(100, d.rate * 2.2)}%"></div>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `,
      'max-w-4xl'
    );

    document.getElementById('chest-modal-close')?.addEventListener('click', closeModal);
    document.getElementById('chest-copy-link')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(`${location.origin}${location.pathname}#/ruong?id=${chest.id}`);
      showToast(`Đã sao chép link rương #${chest.id}`);
    });
    document.getElementById('sim-open-1')?.addEventListener('click', () => {
      simResults = [rollChestDrop(chest)];
      renderModal();
    });
    document.getElementById('sim-open-10')?.addEventListener('click', () => {
      simResults = Array.from({ length: 10 }, () => rollChestDrop(chest));
      renderModal();
    });
    document.getElementById('chest-drop-filter')?.addEventListener('input', (e) => {
      itemFilter = e.target.value;
      renderModal();
    });
  };

  renderModal();
}

export function renderChests(root) {
  const qBadge = {
    red: 'bg-rose-500/20 border-rose-500/45 text-rose-300',
    orange: 'bg-amber-500/20 border-amber-500/45 text-amber-300',
    purple: 'bg-purple-500/20 border-purple-500/45 text-purple-300',
  };
  const qLabel = { red: 'Đỏ', orange: 'Cam', purple: 'Tím' };
  const openLabel = { random: '🎲 Ngẫu Nhiên', select: '🎯 Tự Chọn', fixed: '📦 Cố Định' };

  const renderGrid = () => {
    const q = chestQuery.trim().toLowerCase();
    const list = CHESTS.filter((c) => {
      if (chestGroup !== 'all' && c.group !== chestGroup) return false;
      if (chestOpenType !== 'all' && c.openType !== chestOpenType) return false;
      if (chestQuality !== 'all' && c.quality !== chestQuality) return false;
      if (q) {
        const dropsStr = c.drops.map((d) => d.name).join(' ');
        if (!`${c.id} ${c.name} ${c.cnName} ${c.desc} ${dropsStr}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const cntEl = root.querySelector('#chest-count-line');
    const gridEl = root.querySelector('#chest-grid');
    if (cntEl) cntEl.innerHTML = `Hiển thị <span class="font-black text-amber-400">${list.length}</span> / ${CHESTS.length} rương`;
    if (gridEl) {
      gridEl.innerHTML = list
        .map(
          (c) => `
        <div data-chest-id="${c.id}" class="rounded-2xl bg-arcade-800 border border-arcade-700 hover:border-amber-400/60 p-4 flex flex-col justify-between gap-3 cursor-pointer transition shadow">
          <div class="flex items-start gap-3">
            <div class="w-14 h-14 rounded-xl bg-arcade-950 border border-rose-500/40 flex items-center justify-center text-2xl shrink-0 overflow-hidden p-1">
              ${
                c.icon
                  ? `<img src="${escapeHtml(c.icon)}" alt="${escapeHtml(c.name)}" loading="lazy" class="w-full h-full object-contain" onerror="this.style.display='none';this.parentElement.textContent='🎁'" />`
                  : '🎁'
              }
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5 mb-1">
                <span class="px-2 py-0.2 rounded border text-[10px] font-black ${qBadge[c.quality]}">${qLabel[c.quality]}</span>
                <span class="px-2 py-0.2 rounded bg-arcade-900 border border-arcade-600 text-[10px] font-bold text-amber-300">${openLabel[c.openType]}</span>
                <span class="text-[10px] font-mono text-slate-400">#${c.id}</span>
              </div>
              <h3 class="text-sm font-black text-white line-clamp-1">${escapeHtml(c.name)}</h3>
              <div class="text-[11px] text-slate-400 line-clamp-1">${escapeHtml(c.cnName)}</div>
            </div>
          </div>

          <p class="text-xs text-slate-300 line-clamp-2">${escapeHtml(c.desc)}</p>

          <div class="flex items-center justify-between pt-2 border-t border-arcade-700/70">
            <div class="flex items-center gap-1">
              ${c.drops
                .slice(0, 4)
                .map((d) =>
                  d.icon
                    ? `<img src="${escapeHtml(d.icon)}" alt="" loading="lazy" class="w-6 h-6 rounded bg-arcade-900 border border-arcade-600 object-contain p-0.5" onerror="this.style.display='none'" />`
                    : `<span class="w-6 h-6 rounded bg-arcade-900 border border-arcade-600 flex items-center justify-center text-xs">💎</span>`
                )
                .join('')}
              ${c.drops.length > 4 ? `<span class="text-[10px] font-bold text-slate-400 ml-1">+${c.drops.length - 4}</span>` : ''}
            </div>
            <span class="text-xs font-black text-amber-400">Chi tiết →</span>
          </div>
        </div>
      `
        )
        .join('');

      gridEl.querySelectorAll('[data-chest-id]').forEach((card) => {
        card.addEventListener('click', () => openChestModal(Number(card.dataset.chestId)));
      });
    }
  };

  root.innerHTML = `
    <div class="space-y-5">
      <div class="rounded-3xl bg-gradient-to-r from-arcade-800 via-arcade-850 to-rose-950/30 border border-rose-500/30 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-black mb-2">
            🎁 CƠ SỞ DỮ LIỆU RƯƠNG & GIẢ LẬP MỞ RƯƠNG
          </div>
          <h1 class="text-2xl sm:text-4xl font-black text-white">HỆ THỐNG RƯƠNG TÍNH NĂNG</h1>
          <p class="text-xs sm:text-sm text-slate-300 mt-1">14 nhóm tính năng · ${CHESTS.length} rương chuẩn · 104 rương con liên kết</p>
        </div>
        <button id="btn-open-sample-chest" type="button" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 text-xs font-black shadow cursor-pointer shrink-0">
          🎲 Mở thử Rương Ngọc Đỏ
        </button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside class="lg:col-span-4 rounded-2xl bg-arcade-800 border border-arcade-700 p-4 space-y-4">
          <input id="chest-search" type="search" value="${escapeHtml(chestQuery)}"
            placeholder="Tìm rương, ID hoặc vật phẩm bên trong..."
            class="w-full px-3.5 py-2 rounded-xl bg-arcade-900 border border-arcade-600 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-amber-400" />

          <div>
            <div class="text-[11px] font-black uppercase text-slate-400 mb-2">Loại mở rương</div>
            <div class="flex flex-wrap gap-1.5">
              ${[['all', 'Tất cả'], ['select', '🎯 Tự Chọn'], ['random', '🎲 Ngẫu Nhiên'], ['fixed', '📦 Cố Định']]
                .map(
                  ([k, l]) => `<button data-c-open="${k}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    chestOpenType === k ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-arcade-900 text-slate-300 border-arcade-700'
                  }">${l}</button>`
                )
                .join('')}
            </div>
          </div>

          <div>
            <div class="text-[11px] font-black uppercase text-slate-400 mb-2">Phẩm chất</div>
            <div class="flex flex-wrap gap-1.5">
              ${[['all', 'Tất cả'], ['red', '🌈/🔴 Màu & Đỏ'], ['orange', '🟠 Cam'], ['purple', '🟣 Tím']]
                .map(
                  ([k, l]) => `<button data-c-qual="${k}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    chestQuality === k ? 'bg-rose-500 text-white border-rose-400' : 'bg-arcade-900 text-slate-300 border-arcade-700'
                  }">${l}</button>`
                )
                .join('')}
            </div>
          </div>

          <div>
            <div class="text-[11px] font-black uppercase text-slate-400 mb-2">14 Nhóm Tính Năng</div>
            <div class="space-y-1 max-h-72 overflow-y-auto pr-1">
              ${CHEST_GROUPS.map((g) => {
                const cnt = g.id === 'all' ? CHESTS.length : CHESTS.filter((c) => c.group === g.id).length;
                return `
                  <button data-c-grp="${g.id}" class="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    chestGroup === g.id
                      ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                      : 'bg-arcade-900 border-arcade-700 text-slate-300 hover:border-arcade-500'
                  }">
                    <span class="flex items-center gap-2 truncate">
                      ${g.icon ? `<img src="${escapeHtml(g.icon)}" alt="" class="w-4 h-4 object-contain shrink-0" onerror="this.style.display='none'" />` : ''}
                      <span class="truncate">${escapeHtml(g.name)}</span>
                    </span>
                    <span class="px-1.5 py-0.5 rounded bg-black/30 font-mono text-[10px]">${cnt}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </aside>

        <div class="lg:col-span-8 space-y-3">
          <div id="chest-count-line" class="text-xs text-slate-400"></div>
          <div id="chest-grid" class="grid grid-cols-1 md:grid-cols-2 gap-3.5"></div>
        </div>
      </div>
    </div>
  `;

  root.querySelector('#btn-open-sample-chest')?.addEventListener('click', () => openChestModal(288175));
  root.querySelector('#chest-search')?.addEventListener('input', (e) => {
    chestQuery = e.target.value;
    renderGrid();
  });
  root.querySelectorAll('[data-c-open]').forEach((b) =>
    b.addEventListener('click', () => {
      chestOpenType = b.dataset.cOpen;
      renderChests(root);
    })
  );
  root.querySelectorAll('[data-c-qual]').forEach((b) =>
    b.addEventListener('click', () => {
      chestQuality = b.dataset.cQual;
      renderChests(root);
    })
  );
  root.querySelectorAll('[data-c-grp]').forEach((b) =>
    b.addEventListener('click', () => {
      chestGroup = b.dataset.cGrp;
      renderChests(root);
    })
  );

  renderGrid();
}
