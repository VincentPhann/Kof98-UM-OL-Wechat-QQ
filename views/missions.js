import { REAL_QUESTS } from '../data/real-quests.js';
import { escapeHtml, openModal, closeModal } from '../utils.js';

let activeWeek = 1;
let activeDay = 1;
let activeCat = 'growth'; // 'growth' | 'daily' | 'promo'
let missionQuery = '';
let viewSpan = 'week'; // 'week' | '4w'
const completedIds = new Set();

function resolveItem(type, code) {
  return REAL_QUESTS.items?.[`${type}:${code}`] || { name: `Vật phẩm #${code}`, icon: '', quality: 4 };
}

function formatQty(q) {
  if (q >= 1000000) return `${(q / 1000000).toFixed(q % 1000000 === 0 ? 0 : 1)}M`;
  if (q >= 10000) return `${Math.floor(q / 1000)}K`;
  return String(q);
}

export function renderMissions(root) {
  const weeks = REAL_QUESTS.weeks || [];
  const weekObj = weeks.find((w) => w.week === activeWeek) || weeks[0];
  const days = weekObj.days || [];
  const dayObj = days.find((d) => d.dayInWeek === activeDay) || days[0];

  const q = missionQuery.trim().toLowerCase();
  const rawList =
    activeCat === 'growth'
      ? dayObj.growth || []
      : activeCat === 'daily'
      ? dayObj.dailies || []
      : dayObj.sales || [];

  const list = rawList.filter((m) => {
    if (!q) return true;
    const rewardNames = (m.rewards || []).map(([t, c]) => resolveItem(t, c).name).join(' ');
    return `${m.desc || ''} ${m.category || ''} ${rewardNames}`.toLowerCase().includes(q);
  });

  const growthCount = weekObj.totals?.growth || days.reduce((s, d) => s + (d.growth?.length || 0), 0);
  const dailyCount = weekObj.totals?.dailies || days.reduce((s, d) => s + (d.dailies?.length || 0), 0);
  const salesCount = weekObj.totals?.sales || days.reduce((s, d) => s + (d.sales?.length || 0), 0);
  const maxMilestonePts = weekObj.milestones?.[weekObj.milestones.length - 1]?.score || 1000;
  const ptsPerTask = weekObj.taskscore || 5;

  const earnedPoints =
    [...completedIds].filter((id) => id.startsWith(`w${weekObj.week}-`) && !id.includes('-sale-')).length * ptsPerTask;

  root.innerHTML = `
    <div class="rounded-3xl bg-[#10131c] border-2 border-amber-500/45 p-3 sm:p-5 shadow-2xl space-y-4">
      <!-- Top Header -->
      <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-amber-500/20">
        <div class="flex flex-wrap items-center gap-2">
          <div class="px-3 py-1.5 rounded-xl bg-arcade-950 border border-amber-500/50 flex items-center gap-2">
            <span class="font-black text-xs sm:text-sm text-amber-300">MỤC TIÊU 7 NGÀY</span>
            <span class="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black">Lv.${REAL_QUESTS.meta?.openLevel || 5}+</span>
          </div>

          <div class="flex flex-wrap gap-1.5">
            ${weeks
              .map((w) => {
                const act = w.week === activeWeek;
                return `
                  <button data-nv-week="${w.week}" class="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-left cursor-pointer transition ${
                    act
                      ? 'bg-gradient-to-r from-amber-500/25 to-orange-500/20 border-amber-400 shadow'
                      : 'bg-arcade-900 border-arcade-700 hover:border-amber-400/40'
                  }">
                    ${w.avatar ? `<img src="${escapeHtml(w.avatar)}" alt="" class="w-7 h-7 rounded-lg object-cover bg-arcade-950" onerror="this.style.display='none'" />` : ''}
                    <div>
                      <div class="text-[10px] font-black text-amber-300">T${w.week} · N${w.dayRange?.[0] || 1}–${w.dayRange?.[1] || 7}</div>
                      <div class="text-[11px] font-bold text-white line-clamp-1">${escapeHtml(w.heroName)}</div>
                    </div>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <input id="nv-search" type="search" value="${escapeHtml(missionQuery)}" placeholder="Tìm nhiệm vụ, vật phẩm..."
            class="px-3 py-1.5 rounded-xl bg-arcade-950 border border-arcade-600 text-xs text-white placeholder-slate-400 w-44" />
          <div class="inline-flex rounded-xl bg-arcade-950 border border-arcade-700 p-0.5 text-xs font-black">
            <button data-nv-span="week" class="px-2.5 py-1 rounded-lg cursor-pointer ${viewSpan === 'week' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'}">Tuần</button>
            <button data-nv-span="4w" class="px-2.5 py-1 rounded-lg cursor-pointer ${viewSpan === '4w' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'}">4T</button>
          </div>
          <button id="nv-total-gifts" type="button" class="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-xs font-black cursor-pointer">🎁 Tổng Quà</button>
          <span class="px-2.5 py-1.5 rounded-xl bg-arcade-900 border border-arcade-700 text-xs font-bold text-amber-300">📦 ${REAL_QUESTS.meta?.totalItems || 87}</span>
          <button id="nv-help" type="button" class="w-8 h-8 rounded-xl bg-arcade-900 border border-arcade-700 text-rose-400 font-black text-xs cursor-pointer">?</button>
        </div>
      </div>

      ${
        viewSpan === '4w'
          ? `
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          ${weeks
            .map(
              (w) => `
            <div class="rounded-2xl bg-arcade-900 border border-amber-500/35 p-4 space-y-2.5">
              <div class="text-xs font-black text-amber-300">TUẦN ${w.week} · NGÀY ${w.dayRange?.[0]}–${w.dayRange?.[1]}</div>
              <div class="text-base font-black text-white">${escapeHtml(w.heroName)}</div>
              <div class="space-y-1.5 text-xs text-slate-300">
                ${(w.milestones || [])
                  .map((m) => {
                    const [t, c, q2] = m.rewards?.[0] || [1, 1, 1];
                    const item = resolveItem(t, c);
                    return `
                      <div class="flex items-center justify-between gap-2">
                        <span class="flex items-center gap-1.5 truncate">
                          ${item.icon ? `<img src="${escapeHtml(item.icon)}" alt="" class="w-5 h-5 object-contain shrink-0" />` : ''}
                          <span class="truncate">${escapeHtml(item.name)} x${formatQty(q2)}</span>
                        </span>
                        <strong class="text-amber-300 shrink-0">${m.score}đ</strong>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      `
          : `
        <!-- Main 2-Column Body -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <!-- Left Character Showcase -->
          <div class="lg:col-span-4 rounded-2xl bg-gradient-to-b from-indigo-950/60 to-arcade-950 border border-amber-500/35 p-4 flex flex-col items-center justify-between text-center">
            <div class="relative w-48 sm:w-56 aspect-[575/800] rounded-2xl overflow-hidden border-2 border-amber-400/60 shadow-2xl mt-2 bg-arcade-900">
              <img src="${escapeHtml(weekObj.banner || weekObj.avatar)}" alt="${escapeHtml(weekObj.heroName)}" class="w-full h-full object-contain" />
            </div>
            <div class="w-full mt-4 rounded-xl bg-arcade-900/95 border border-amber-500/45 p-3">
              <div class="text-[11px] font-black text-amber-300">TUẦN ${weekObj.week} · NGÀY ${weekObj.dayRange?.[0]} – NGÀY ${weekObj.dayRange?.[1]}</div>
              <div class="text-sm font-black text-white mt-0.5">Tích điểm nhận <span class="text-amber-300">${escapeHtml(weekObj.heroName)}</span></div>
              <div class="flex items-center justify-center gap-2 mt-2">
                <span class="px-2 py-0.5 rounded bg-arcade-800 border border-arcade-600 text-[11px] font-bold text-amber-300">+${ptsPerTask}đ / nhiệm vụ</span>
                <a href="#/nhan-vat/${escapeHtml(weekObj.heroSlug)}" class="text-xs font-bold text-sky-300 hover:underline">Hồ sơ võ sĩ →</a>
              </div>
            </div>
          </div>

          <!-- Right Day Tabs & Mission Rows -->
          <div class="lg:col-span-8 rounded-2xl bg-[#151822] border border-amber-500/35 overflow-hidden flex flex-col mission-stripes">
            <div class="flex items-center justify-between px-4 py-2 bg-arcade-950/80 border-b border-amber-500/20">
              <span class="px-2.5 py-0.5 rounded bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 text-[11px] font-black">THE KING OF FIGHTERS '98</span>
              <span class="text-xs text-amber-300 font-bold">Ngày thứ ${dayObj.dayOverall || activeDay} mở server · Đã tích: ${earnedPoints}đ</span>
            </div>

            <!-- DAY 01 - 07 -->
            <div class="grid grid-cols-7 gap-1.5 p-2.5 bg-arcade-950/60 border-b border-arcade-700">
              ${Array.from({ length: 7 }, (_, i) => i + 1)
                .map(
                  (d) => `
                <button data-nv-day="${d}" class="py-2 rounded-xl text-center cursor-pointer transition ${
                  d === activeDay
                    ? 'bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 shadow-lg'
                    : 'bg-arcade-900 text-slate-400 hover:text-white border border-arcade-700'
                }">
                  <div class="text-[9px] font-bold">DAY</div>
                  <div class="text-sm font-black">0${d}</div>
                </button>
              `
                )
                .join('')}
            </div>

            <div class="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-3 p-3">
              <!-- 3 Vertical Category Tabs -->
              <div class="sm:col-span-3 flex sm:flex-col gap-2">
                ${[
                  ['growth', 'NV TRƯỞNG THÀNH', growthCount],
                  ['daily', 'MỤC TIÊU NGÀY', dailyCount],
                  ['promo', 'ƯU ĐÃI GIỚI HẠN', salesCount],
                ]
                  .map(
                    ([k, lbl, cnt]) => `
                  <button data-nv-cat="${k}" class="flex-1 py-4 px-2.5 rounded-xl border text-center cursor-pointer transition ${
                    activeCat === k
                      ? 'bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 border-amber-300 shadow-lg'
                      : 'bg-arcade-900 border-arcade-700 text-slate-300 hover:border-amber-400/50'
                  }">
                    <div class="text-xs font-black leading-tight">${lbl}</div>
                    <div class="text-[11px] font-bold opacity-80 mt-1">(${cnt})</div>
                  </button>
                `
                  )
                  .join('')}
              </div>

              <!-- Mission List -->
              <div class="sm:col-span-9 space-y-2 max-h-[420px] overflow-y-auto pr-1">
                ${list
                  .map((m, idx) => {
                    if (activeCat === 'promo') {
                      const uid = `w${weekObj.week}-sale-${m.rewardId || `${activeDay}-${idx}`}`;
                      const bought = completedIds.has(uid);
                      const [t, c, qty] = m.rewards?.[0] || [1, 1, 1];
                      const mainItem = resolveItem(t, c);
                      const diamond = resolveItem(1, 1);
                      const disc = m.originalPrice > m.price ? Math.round((1 - m.price / m.originalPrice) * 100) : 0;
                      return `
                        <div data-nv-toggle="${escapeHtml(uid)}" class="rounded-xl p-3 flex items-center justify-between gap-3 cursor-pointer border transition ${
                          bought
                            ? 'bg-emerald-950/35 border-emerald-500/50'
                            : 'bg-slate-100 dark:bg-slate-200 border-slate-300 text-slate-900 hover:brightness-95'
                        }">
                          <div class="flex items-center gap-3 min-w-0">
                            <div class="w-11 h-11 rounded-lg bg-arcade-900 border border-amber-400/60 flex flex-col items-center justify-center p-0.5 shrink-0">
                              ${mainItem.icon ? `<img src="${escapeHtml(mainItem.icon)}" alt="${escapeHtml(mainItem.name)}" loading="lazy" class="w-6 h-6 object-contain" />` : ''}
                              <span class="text-[9px] font-black text-amber-300 leading-none mt-0.5">x${formatQty(qty)}</span>
                            </div>
                            <div class="min-w-0">
                              <div class="text-xs sm:text-sm font-black truncate ${bought ? 'text-emerald-300 line-through' : 'text-slate-900'}">${escapeHtml(mainItem.name)} x${formatQty(qty)}</div>
                              <div class="flex items-center gap-2 text-[10px] font-bold ${bought ? 'text-emerald-400/80' : 'text-slate-500'}">
                                <span>Giới hạn: ${m.limit || 1} lần</span>
                                ${disc > 0 ? `<span class="px-1.5 py-0.2 rounded bg-rose-600 text-white font-black">-${disc}%</span>` : ''}
                              </div>
                            </div>
                          </div>

                          <div class="flex items-center gap-2 shrink-0">
                            ${m.originalPrice > m.price ? `<span class="text-xs line-through text-slate-500 font-bold">${m.originalPrice.toLocaleString('vi-VN')}</span>` : ''}
                            <div class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl ${bought ? 'bg-emerald-600 text-white' : 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white'} text-xs font-black shadow">
                              ${diamond.icon ? `<img src="${escapeHtml(diamond.icon)}" alt="" class="w-4 h-4 object-contain" />` : '💎'}
                              <span>${bought ? 'Đã mua' : m.price.toLocaleString('vi-VN')}</span>
                            </div>
                          </div>
                        </div>
                      `;
                    }

                    const uid = `w${weekObj.week}-${m.id || `${activeDay}-${activeCat}-${idx}`}`;
                    const done = completedIds.has(uid);
                    return `
                    <div data-nv-toggle="${escapeHtml(uid)}" class="rounded-xl p-3 flex items-center justify-between gap-3 cursor-pointer border transition ${
                      done
                        ? 'bg-emerald-950/35 border-emerald-500/50'
                        : 'bg-slate-100 dark:bg-slate-200 border-slate-300 text-slate-900 hover:brightness-95'
                    }">
                      <div class="flex items-center gap-2.5 min-w-0">
                        <span class="w-5 h-5 rounded-md border flex items-center justify-center text-xs font-black shrink-0 ${
                          done ? 'bg-emerald-500 border-emerald-400 text-white' : 'border-slate-400 bg-white text-transparent'
                        }">✓</span>
                        <div class="min-w-0">
                          <div class="text-xs sm:text-sm font-black truncate ${done ? 'text-emerald-300 line-through' : 'text-slate-900'}">${escapeHtml(m.desc)}</div>
                          ${m.category ? `<div class="text-[10px] font-bold ${done ? 'text-emerald-400/80' : 'text-slate-500'}">${escapeHtml(m.category)}</div>` : ''}
                        </div>
                      </div>

                      <div class="flex items-center gap-2 shrink-0">
                        <span class="px-2 py-1 rounded-lg bg-amber-100 border border-amber-400 text-amber-800 text-xs font-black">+${ptsPerTask}đ</span>
                        ${(m.rewards || [])
                          .map(([t, c, qty]) => {
                            const item = resolveItem(t, c);
                            return `
                              <div title="${escapeHtml(item.name)}" class="w-11 h-11 rounded-lg bg-arcade-900 border border-amber-400/60 flex flex-col items-center justify-center text-white p-0.5">
                                ${item.icon ? `<img src="${escapeHtml(item.icon)}" alt="${escapeHtml(item.name)}" loading="lazy" class="w-6 h-6 object-contain" />` : ''}
                                <span class="text-[9px] font-black text-amber-300 leading-none mt-0.5">x${formatQty(qty)}</span>
                              </div>
                            `;
                          })
                          .join('')}
                      </div>
                    </div>
                  `;
                  })
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      `
      }

      <!-- Bottom Milestone Track -->
      <div class="rounded-2xl bg-arcade-950/90 border border-amber-500/35 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="shrink-0">
          <div class="text-xs font-black text-amber-300 uppercase">MỐC ĐIỂM TÍCH LŨY TUẦN ${weekObj.week}</div>
          <div class="text-sm font-black text-white">Tối đa mốc: <span class="text-amber-400">${maxMilestonePts.toLocaleString('vi-VN')}đ</span></div>
          <div class="text-[11px] text-slate-400">${growthCount} NV × ${ptsPerTask}đ = ${(growthCount * ptsPerTask).toLocaleString('vi-VN')}đ tối đa</div>
        </div>

        <div class="flex-1 grid grid-cols-4 sm:grid-cols-7 gap-2 items-center">
          ${(weekObj.milestones || [])
            .map((ms) => {
              const [t, c, qty] = ms.rewards?.[0] || [1, 1, 1];
              const item = resolveItem(t, c);
              return `
                <div title="${escapeHtml(item.name)}" class="flex flex-col items-center p-2 rounded-xl bg-arcade-900 border ${earnedPoints >= ms.score ? 'border-emerald-400' : 'border-arcade-700'} text-center">
                  ${item.icon ? `<img src="${escapeHtml(item.icon)}" alt="${escapeHtml(item.name)}" class="w-9 h-9 object-contain rounded-lg" />` : ''}
                  <div class="text-[10px] font-bold text-slate-300 line-clamp-1 mt-1">${escapeHtml(item.name)} x${formatQty(qty)}</div>
                  <span class="mt-1 px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black">${ms.score.toLocaleString('vi-VN')}đ</span>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    </div>
  `;

  root.querySelectorAll('[data-nv-week]').forEach((b) =>
    b.addEventListener('click', () => {
      activeWeek = Number(b.dataset.nvWeek);
      renderMissions(root);
    })
  );
  root.querySelectorAll('[data-nv-day]').forEach((b) =>
    b.addEventListener('click', () => {
      activeDay = Number(b.dataset.nvDay);
      renderMissions(root);
    })
  );
  root.querySelectorAll('[data-nv-cat]').forEach((b) =>
    b.addEventListener('click', () => {
      activeCat = b.dataset.nvCat;
      renderMissions(root);
    })
  );
  root.querySelectorAll('[data-nv-span]').forEach((b) =>
    b.addEventListener('click', () => {
      viewSpan = b.dataset.nvSpan;
      renderMissions(root);
    })
  );
  root.querySelector('#nv-search')?.addEventListener('input', (e) => {
    missionQuery = e.target.value;
    renderMissions(root);
  });
  root.querySelectorAll('[data-nv-toggle]').forEach((row) =>
    row.addEventListener('click', () => {
      const id = row.dataset.nvToggle;
      if (completedIds.has(id)) completedIds.delete(id);
      else completedIds.add(id);
      renderMissions(root);
    })
  );
  root.querySelector('#nv-total-gifts')?.addEventListener('click', () => {
    openModal(
      `
      <div class="p-5 space-y-3">
        <div class="flex justify-between items-center pb-2 border-b border-arcade-700">
          <h3 class="font-black text-white">🎁 Tổng Quà Mốc Tuần ${weekObj.week} (${escapeHtml(weekObj.heroName)})</h3>
          <button id="nv-g-close" class="w-8 h-8 rounded bg-arcade-700 text-white cursor-pointer">✕</button>
        </div>
        <div class="space-y-2">
          ${(weekObj.milestones || [])
            .map((m) => {
              const [t, c, qty] = m.rewards?.[0] || [1, 1, 1];
              const item = resolveItem(t, c);
              return `
                <div class="flex items-center justify-between p-2.5 rounded-xl bg-arcade-900 border border-arcade-700 text-xs">
                  <span class="flex items-center gap-2 font-bold text-white">
                    ${item.icon ? `<img src="${escapeHtml(item.icon)}" alt="" class="w-6 h-6 object-contain" />` : ''}
                    ${escapeHtml(item.name)} x${formatQty(qty)}
                  </span>
                  <span class="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-black">${m.score}đ</span>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `,
      'max-w-lg'
    );
    document.getElementById('nv-g-close')?.addEventListener('click', closeModal);
  });
  root.querySelector('#nv-help')?.addEventListener('click', () => {
    openModal(
      `<div class="p-5 space-y-3"><div class="flex justify-between items-center"><h3 class="font-black text-white">Hướng Dẫn Nhiệm Vụ 7 Ngày</h3><button id="nvh-c" class="w-8 h-8 rounded bg-arcade-700 text-white">✕</button></div><div class="space-y-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed">${(REAL_QUESTS.rules || []).map((r) => `<p>• ${escapeHtml(r)}</p>`).join('')}</div></div>`,
      'max-w-lg'
    );
    document.getElementById('nvh-c')?.addEventListener('click', closeModal);
  });
}
