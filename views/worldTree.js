import { FIGHTERS, FIGHTER_BY_SLUG } from '../data/fighters.js';
import { TAGS, TAG_BY_SLUG } from '../data/tags.js';
import { WORLD_TREE_BRANCHES, WORLD_TREE_DEFAULT_SETUP } from '../data/planners.js';
import { escapeHtml, fighterAvatarUrl, avatarFallbackDataUri, openModal, closeModal } from '../utils.js';

let treeLevel = 1500;
let treeMode = 'grid'; // 'grid' | 'attr'
let activeBranchId = 'general';
let selectedIndex = 0;
let highlightTagSlug = null;
let pickerStar = 7;
let pickerTagSlug = 'all';
let pickerQuery = '';
let hidePlaced = true;
let activePresetText = 'Tối Đa Tổng Điểm (4 Nhánh) — Xếp 50 võ sĩ tối đa hóa tổng điểm toàn Cây Thế Giới (+% cả 4 nhánh)';

const branchSlots = {
  general: [...WORLD_TREE_DEFAULT_SETUP.general],
  attack: [...WORLD_TREE_DEFAULT_SETUP.attack],
  defense: [...WORLD_TREE_DEFAULT_SETUP.defense],
  special: [...WORLD_TREE_DEFAULT_SETUP.special],
};

function computeBranchScore(bId) {
  const arr = branchSlots[bId] || [];
  const filled = arr.filter(Boolean);
  const starPts = filled.length * pickerStar;
  const tagMap = new Map();

  for (let i = 0; i <= arr.length - 3; i++) {
    const f1 = FIGHTER_BY_SLUG[arr[i]];
    const f2 = FIGHTER_BY_SLUG[arr[i + 1]];
    const f3 = FIGHTER_BY_SLUG[arr[i + 2]];
    if (!f1 || !f2 || !f3) continue;
    f1.tags.forEach((t) => {
      if (f2.tags.includes(t) && f3.tags.includes(t)) {
        tagMap.set(t, (tagMap.get(t) || 0) + 3);
      }
    });
  }

  // Also add base tag counts so panel feels alive
  filled.forEach((slug) => {
    const f = FIGHTER_BY_SLUG[slug];
    f?.tags.slice(0, 2).forEach((t) => {
      tagMap.set(t, (tagMap.get(t) || 0) + 1);
    });
  });

  const tagEntries = [...tagMap.entries()]
    .map(([slug, pts]) => ({ slug, name: TAG_BY_SLUG[slug]?.name || slug, pts, isChain: pts >= 4 }))
    .sort((a, b) => b.pts - a.pts);

  const tagPts = tagEntries.reduce((s, e) => s + e.pts, 0);
  return { starPts, tagPts, total: starPts + tagPts, tagEntries, filledCount: filled.length };
}

export function renderWorldTree(root) {
  const branch = WORLD_TREE_BRANCHES.find((b) => b.id === activeBranchId) || WORLD_TREE_BRANCHES[0];
  const unlockedTotal = Math.max(4, Math.min(50, Math.floor((treeLevel / 1500) * 50)));
  const currentArr = branchSlots[branch.id];
  if (selectedIndex >= branch.maxSlots) selectedIndex = 0;

  const score = computeBranchScore(branch.id);
  const placedAll = new Set(Object.values(branchSlots).flat().filter(Boolean));

  const q = pickerQuery.trim().toLowerCase();
  const pool = FIGHTERS.filter((f) => {
    if (f.aptitude < 15) return false;
    if (hidePlaced && placedAll.has(f.slug)) return false;
    if (pickerTagSlug !== 'all' && !f.tags.includes(pickerTagSlug)) return false;
    if (q && !`${f.name} ${f.hanViet}`.toLowerCase().includes(q)) return false;
    return true;
  });

  // Zigzag coordinates for horizontal canvas
  const zigzagNodes = Array.from({ length: branch.maxSlots }, (_, i) => {
    const x = 60 + i * 115;
    const yPattern = [60, 145, 225, 145];
    const y = yPattern[i % 4];
    return { idx: i, x, y, slug: currentArr[i] || null };
  });
  const canvasWidth = Math.max(820, branch.maxSlots * 115 + 40);

  root.innerHTML = `
    <div class="rounded-3xl bg-[#0b1224] border border-indigo-500/35 p-4 sm:p-6 shadow-2xl space-y-4 planner-dots">
      <!-- Top Control Bar -->
      <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-indigo-500/20">
        <div class="flex items-center gap-3.5">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-700 border border-indigo-300/40 flex flex-col items-center justify-center shadow-lg shrink-0">
            <span class="text-[9px] font-black text-amber-300">ĐỈNH</span>
            <span class="text-sm font-black text-white">${treeLevel}</span>
          </div>
          <div>
            <h1 class="text-lg sm:text-2xl font-black text-white uppercase">CÂY THẾ GIỚI · ĐỈNH PHONG ĐẠI THỤ</h1>
            <div class="text-xs text-slate-400">
              Lv.<strong class="text-white">${treeLevel}</strong>/1500 · Ô mở: <strong class="text-sky-300">${unlockedTotal}/50</strong> · Điểm cộng: <strong class="text-emerald-400">${Math.floor(treeLevel * 1.5)}</strong>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2.5 bg-arcade-950/80 border border-indigo-500/30 rounded-2xl px-3.5 py-2.5">
          <span class="text-xs font-bold text-slate-300">Cấp Đỉnh Phong:</span>
          <input id="wt-level-input" type="number" min="1" max="1500" value="${treeLevel}"
            class="w-16 px-2 py-1 rounded-lg bg-arcade-900 border border-amber-400/60 text-xs font-black text-amber-300 text-center" />
          <input id="wt-level-slider" type="range" min="1" max="1500" value="${treeLevel}" class="w-28 sm:w-40 accent-amber-400 cursor-pointer" />
          ${[200, 500, 1000, 1500]
            .map((lv) => `<button data-wt-lv="${lv}" class="px-2 py-1 rounded-lg bg-arcade-800 hover:bg-arcade-700 border border-arcade-600 text-[11px] font-bold text-slate-200 cursor-pointer">${lv}</button>`)
            .join('')}
        </div>
      </div>

      <!-- Mode Switch -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="inline-flex items-center gap-2">
          <button data-wt-mode="attr" class="px-4 py-2 rounded-xl text-xs font-black cursor-pointer ${treeMode === 'attr' ? 'bg-emerald-500 text-slate-950 shadow' : 'bg-arcade-900 text-slate-300 border border-arcade-700'}">🌳 Cây Thuộc Tính</button>
          <button data-wt-mode="grid" class="px-4 py-2 rounded-xl text-xs font-black cursor-pointer ${treeMode === 'grid' ? 'bg-gradient-to-r from-cyan-400 to-teal-400 text-slate-950 shadow' : 'bg-arcade-900 text-slate-300 border border-arcade-700'}">🧩 Xếp Lưới Nhãn</button>
          <button id="wt-help-btn" class="w-8 h-8 rounded-full bg-blue-600 text-white font-black text-xs cursor-pointer">?</button>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-xs text-slate-400 mr-1">Gợi ý xếp nhãn:</span>
          <button data-wt-preset="max4" class="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black cursor-pointer">🔥 Max 4 Nhánh</button>
          <button data-wt-preset="atk" class="px-3 py-1.5 rounded-xl bg-arcade-800 border border-arcade-600 text-slate-200 text-xs font-bold cursor-pointer">⚔️ Công & Đặc Biệt</button>
          <button data-wt-preset="def" class="px-3 py-1.5 rounded-xl bg-arcade-800 border border-arcade-600 text-slate-200 text-xs font-bold cursor-pointer">🛡️ Thủ & Thông Dụng</button>
          <button data-wt-preset="clear" class="px-3 py-1.5 rounded-xl bg-arcade-800 border border-arcade-600 text-slate-300 text-xs font-bold cursor-pointer">Xóa nhánh</button>
        </div>
      </div>

      <!-- Branch Tabs -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        ${WORLD_TREE_BRANCHES.map((b) => {
          const bScore = computeBranchScore(b.id);
          const active = b.id === activeBranchId;
          return `
            <button data-wt-branch="${b.id}" class="p-3 rounded-2xl border text-left cursor-pointer transition ${
              active
                ? 'bg-gradient-to-r from-purple-600/80 to-indigo-600/80 border-purple-300 shadow-lg'
                : 'bg-arcade-900/80 border-arcade-700 hover:border-indigo-400/50'
            }">
              <div class="flex items-center justify-between text-xs font-black text-white">
                <span>${b.icon} ${b.name}</span>
                <span class="text-[11px] opacity-80">${bScore.filledCount}/${b.maxSlots}</span>
              </div>
              <div class="text-xs font-bold text-amber-300 mt-1">+${bScore.total}%</div>
            </button>
          `;
        }).join('')}
      </div>

      <div class="text-xs text-sky-300">Đang xem mẫu: ${escapeHtml(activePresetText)}</div>

      ${
        treeMode === 'attr'
          ? `
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          ${[
            { title: 'Nhánh Công Kích Đỉnh Phong', stats: `Công +${Math.floor(treeLevel * 0.12)}% · Bạo Kích +${(treeLevel * 0.015).toFixed(1)}% · ST Bí Truyền +${(treeLevel * 0.02).toFixed(1)}%`, color: 'border-rose-500/45' },
            { title: 'Nhánh Phòng Thủ Bất Diệt', stats: `HP +${Math.floor(treeLevel * 0.14)}% · Kháng Bạo +${(treeLevel * 0.018).toFixed(1)}% · Miễn ST +${(treeLevel * 0.015).toFixed(1)}%`, color: 'border-sky-500/45' },
            { title: 'Nhánh Thông Dụng & Nộ Khí', stats: `Tiên Thủ +${treeLevel * 2} · Hồi Nộ +${(treeLevel * 0.01).toFixed(1)}% · Kháng Khống +${(treeLevel * 0.02).toFixed(1)}%`, color: 'border-emerald-500/45' },
          ]
            .map(
              (card) => `
            <div class="rounded-2xl bg-arcade-900/90 border ${card.color} p-5 space-y-2">
              <div class="text-sm font-black text-white">${card.title}</div>
              <div class="text-xs text-amber-300 font-bold">${card.stats}</div>
              <div class="h-2 rounded-full bg-arcade-800 overflow-hidden"><div class="h-full bg-emerald-400" style="width:${Math.min(100, (treeLevel / 1500) * 100)}%"></div></div>
            </div>
          `
            )
            .join('')}
        </div>
      `
          : `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <!-- Left Active Tags Panel -->
          <div class="lg:col-span-4 rounded-2xl bg-arcade-950/90 border border-indigo-500/30 p-4 space-y-3">
            <div>
              <h3 class="text-sm font-black text-white">Nhãn Đang Kích · ${branch.name}</h3>
              <div class="text-xs text-slate-400 mt-0.5">
                Sao: <strong class="text-white">${score.starPts}</strong> + Nhãn: <strong class="text-emerald-400">${score.tagPts}</strong> = <strong class="text-amber-300">${score.total}đ (+${score.total}% thuộc tính)</strong>
              </div>
            </div>

            <div class="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
              ${score.tagEntries
                .map(
                  (te) => `
                <button data-wt-hl="${te.slug}" class="w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs cursor-pointer transition ${
                  highlightTagSlug === te.slug
                    ? 'bg-purple-600/30 border-purple-400 text-white'
                    : 'bg-arcade-900 border-arcade-700 text-slate-200 hover:border-purple-400/50'
                }">
                  <span class="flex items-center gap-2 font-bold">
                    <span>${escapeHtml(te.name)}</span>
                    ${te.isChain ? `<span class="px-1.5 py-0.2 rounded bg-purple-600 text-white text-[9px] font-black">3-LIÊN</span>` : ''}
                  </span>
                  <span class="font-black text-amber-300">+${te.pts}đ</span>
                </button>
              `
                )
                .join('')}
            </div>
            <p class="text-[11px] italic text-slate-400">Chạm vào 1 nhãn để làm nổi bật các võ sĩ và đường nối kích nhãn đó trên lưới.</p>
          </div>

          <!-- Right Zigzag Grid + Picker -->
          <div class="lg:col-span-8 space-y-4">
            <div class="rounded-2xl bg-arcade-950/90 border border-indigo-500/30 p-4">
              <div class="flex items-center justify-between mb-2">
                <span class="text-xs font-black text-sky-300">Lưới Nhãn · ${branch.name}</span>
                <span class="text-xs font-bold text-slate-400">${score.filledCount}/${branch.maxSlots} ô mở</span>
              </div>

              <div class="overflow-x-auto pb-2">
                <div class="relative h-[285px]" style="width:${canvasWidth}px">
                  <svg width="${canvasWidth}" height="285" class="absolute inset-0 pointer-events-none">
                    ${zigzagNodes
                      .slice(0, -1)
                      .map((n, i) => {
                        const nxt = zigzagNodes[i + 1];
                        const fa = FIGHTER_BY_SLUG[n.slug];
                        const fb = FIGHTER_BY_SLUG[nxt.slug];
                        const shared =
                          highlightTagSlug && fa?.tags.includes(highlightTagSlug) && fb?.tags.includes(highlightTagSlug);
                        return `<line x1="${n.x}" y1="${n.y}" x2="${nxt.x}" y2="${nxt.y}" stroke="${shared ? '#c084fc' : '#d97706'}" stroke-width="${shared ? 4 : 2.5}" stroke-opacity="${shared ? 1 : 0.7}" />`;
                      })
                      .join('')}
                  </svg>

                  ${zigzagNodes
                    .map((n) => {
                      const f = n.slug ? FIGHTER_BY_SLUG[n.slug] : null;
                      const isSel = n.idx === selectedIndex;
                      const isHl = highlightTagSlug && f?.tags.includes(highlightTagSlug);
                      const fb = f ? escapeHtml(avatarFallbackDataUri(f.name, f.role)) : '';
                      return `
                        <div style="left:${n.x}px;top:${n.y}px;transform:translate(-50%,-50%)" class="absolute flex flex-col items-center">
                          <div data-wt-slot="${n.idx}" class="relative w-16 h-16 rounded-xl cursor-pointer transition ${
                            isSel ? 'ring-2 ring-amber-400 scale-105' : isHl ? 'ring-2 ring-purple-400 scale-105' : ''
                          } ${f ? 'bg-arcade-900 border-2 border-amber-400/70' : 'bg-arcade-900 border-2 border-dashed border-slate-600'}">
                            ${
                              f
                                ? `<img src="${fighterAvatarUrl(f.slug)}" alt="${escapeHtml(f.name)}" class="w-full h-full object-cover rounded-lg" onerror="this.onerror=null;this.src='${fb}'" />`
                                : `<div class="w-full h-full flex items-center justify-center text-slate-500 font-black">+</div>`
                            }
                            ${
                              f
                                ? `<button data-wt-remove="${n.idx}" type="button" class="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center cursor-pointer">✕</button>`
                                : ''
                            }
                          </div>
                          <span class="mt-1 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-bold text-white max-w-[85px] truncate">${f ? escapeHtml(f.name) : `${branch.prefix}0${n.idx + 1}`}</span>
                        </div>
                      `;
                    })
                    .join('')}
                </div>
              </div>
              <div class="text-[11px] text-center text-slate-400 mt-1">← Kéo ngang để xem đủ ${branch.maxSlots} ô ${branch.name} (3 ô liên tiếp cùng nhãn = +3đ/nhãn) →</div>
            </div>

            <!-- Fighter Picker -->
            <div class="rounded-2xl bg-arcade-950/90 border border-indigo-500/30 p-4 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div class="text-[10px] font-black uppercase text-sky-400">Ô ĐANG CHỌN</div>
                  <div class="text-sm font-black text-amber-300">${branch.name} - Ô ${branch.prefix}${String(selectedIndex + 1).padStart(2, '0')}</div>
                </div>
                <div class="flex items-center gap-2">
                  <select id="wt-star-select" class="px-2.5 py-1.5 rounded-lg bg-arcade-900 border border-arcade-600 text-xs font-black text-amber-300">
                    ${[5, 6, 7].map((st) => `<option value="${st}" ${pickerStar === st ? 'selected' : ''}>${st}★ (+${st}đ)</option>`).join('')}
                  </select>
                  <button id="wt-clear-slot" type="button" class="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-black cursor-pointer">Tháo</button>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input id="wt-picker-search" type="search" value="${escapeHtml(pickerQuery)}" placeholder="Tìm võ sĩ TC15..."
                  class="sm:col-span-2 px-3 py-2 rounded-xl bg-arcade-900 border border-arcade-600 text-xs text-white placeholder-slate-400" />
                <label class="flex items-center justify-end gap-2 text-xs text-slate-300 cursor-pointer">
                  <input id="wt-hide-placed" type="checkbox" ${hidePlaced ? 'checked' : ''} /> Ẩn đã xếp
                </label>
              </div>

              <select id="wt-tag-filter" class="w-full px-3 py-2 rounded-xl bg-arcade-900 border border-arcade-600 text-xs font-bold text-slate-200">
                <option value="all">Tất cả ${TAGS.length} nhãn chiến đấu</option>
                ${TAGS.map((t) => `<option value="${t.slug}" ${pickerTagSlug === t.slug ? 'selected' : ''}>${escapeHtml(t.name)} (${escapeHtml(t.cn)})</option>`).join('')}
              </select>

              <div class="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-52 overflow-y-auto pr-1">
                ${pool
                  .slice(0, 48)
                  .map((f) => {
                    const fb = escapeHtml(avatarFallbackDataUri(f.name, f.role));
                    return `
                    <button data-wt-pick="${f.slug}" type="button" class="flex flex-col items-center p-1.5 rounded-xl bg-arcade-900 border border-arcade-700 hover:border-amber-400 cursor-pointer">
                      <img src="${fighterAvatarUrl(f.slug)}" alt="${escapeHtml(f.name)}" loading="lazy" class="w-11 h-11 rounded-lg object-cover" onerror="this.onerror=null;this.src='${fb}'" />
                      <span class="mt-1 text-[10px] font-bold text-slate-200 line-clamp-1">${escapeHtml(f.name)}</span>
                    </button>
                  `;
                  })
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      `
      }
    </div>
  `;

  root.querySelector('#wt-level-input')?.addEventListener('change', (e) => {
    treeLevel = Math.max(1, Math.min(1500, Number(e.target.value) || 1));
    renderWorldTree(root);
  });
  root.querySelector('#wt-level-slider')?.addEventListener('input', (e) => {
    treeLevel = Number(e.target.value);
    renderWorldTree(root);
  });
  root.querySelectorAll('[data-wt-lv]').forEach((b) =>
    b.addEventListener('click', () => {
      treeLevel = Number(b.dataset.wtLv);
      renderWorldTree(root);
    })
  );
  root.querySelectorAll('[data-wt-mode]').forEach((b) =>
    b.addEventListener('click', () => {
      treeMode = b.dataset.wtMode;
      renderWorldTree(root);
    })
  );
  root.querySelectorAll('[data-wt-branch]').forEach((b) =>
    b.addEventListener('click', () => {
      activeBranchId = b.dataset.wtBranch;
      selectedIndex = 0;
      highlightTagSlug = null;
      renderWorldTree(root);
    })
  );
  root.querySelectorAll('[data-wt-hl]').forEach((b) =>
    b.addEventListener('click', () => {
      highlightTagSlug = highlightTagSlug === b.dataset.wtHl ? null : b.dataset.wtHl;
      renderWorldTree(root);
    })
  );
  root.querySelectorAll('[data-wt-slot]').forEach((el) =>
    el.addEventListener('click', () => {
      selectedIndex = Number(el.dataset.wtSlot);
      renderWorldTree(root);
    })
  );
  root.querySelectorAll('[data-wt-remove]').forEach((el) =>
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      branchSlots[branch.id][Number(el.dataset.wtRemove)] = null;
      renderWorldTree(root);
    })
  );
  root.querySelector('#wt-clear-slot')?.addEventListener('click', () => {
    branchSlots[branch.id][selectedIndex] = null;
    renderWorldTree(root);
  });
  root.querySelector('#wt-star-select')?.addEventListener('change', (e) => {
    pickerStar = Number(e.target.value);
    renderWorldTree(root);
  });
  root.querySelector('#wt-picker-search')?.addEventListener('input', (e) => {
    pickerQuery = e.target.value;
    renderWorldTree(root);
  });
  root.querySelector('#wt-hide-placed')?.addEventListener('change', (e) => {
    hidePlaced = e.target.checked;
    renderWorldTree(root);
  });
  root.querySelector('#wt-tag-filter')?.addEventListener('change', (e) => {
    pickerTagSlug = e.target.value;
    renderWorldTree(root);
  });
  root.querySelectorAll('[data-wt-pick]').forEach((b) =>
    b.addEventListener('click', () => {
      branchSlots[branch.id][selectedIndex] = b.dataset.wtPick;
      renderWorldTree(root);
    })
  );
  root.querySelectorAll('[data-wt-preset]').forEach((b) =>
    b.addEventListener('click', () => {
      const p = b.dataset.wtPreset;
      if (p === 'clear') {
        branchSlots[branch.id] = Array(branch.maxSlots).fill(null);
        activePresetText = `Đã xóa toàn bộ ô nhánh ${branch.name}`;
      } else if (p === 'max4') {
        Object.keys(WORLD_TREE_DEFAULT_SETUP).forEach((k) => {
          branchSlots[k] = [...WORLD_TREE_DEFAULT_SETUP[k]];
        });
        activePresetText = 'Tối Đa Tổng Điểm (4 Nhánh) — Xếp 50 võ sĩ tối đa hóa tổng điểm toàn Cây Thế Giới (+% cả 4 nhánh)';
      } else {
        const filtered = FIGHTERS.filter((f) => f.aptitude >= 15 && (p === 'atk' ? f.role !== 've' : f.role !== 'da'));
        branchSlots[branch.id] = Array.from({ length: branch.maxSlots }, (_, i) => filtered[i % filtered.length]?.slug || null);
        activePresetText = p === 'atk' ? 'Tối Ưu Công & Đặc Biệt' : 'Tối Ưu Thủ & Thông Dụng';
      }
      renderWorldTree(root);
    })
  );
  root.querySelector('#wt-help-btn')?.addEventListener('click', () => {
    openModal(
      `<div class="p-5 space-y-3"><div class="flex justify-between items-center"><h3 class="font-black text-white">Hướng Dẫn Cây Thế Giới</h3><button id="wth-c" class="w-8 h-8 rounded bg-arcade-700 text-white">✕</button></div><p class="text-xs sm:text-sm text-slate-300 leading-relaxed">Xếp 3 võ sĩ liên tiếp trên lưới zigzag cùng sở hữu 1 nhãn chiến đấu sẽ kích hoạt <strong>3-LIÊN (+3đ/nhãn)</strong>. Chọn một nhãn ở cột trái để làm nổi bật đường nối.</p></div>`,
      'max-w-lg'
    );
    document.getElementById('wth-c')?.addEventListener('click', closeModal);
  });
}
