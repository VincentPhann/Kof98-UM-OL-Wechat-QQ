import { TAGS, TAG_BY_SLUG } from '../data/tags.js';
import { FIGHTERS } from '../data/fighters.js';
import { escapeHtml } from '../utils.js';
import { renderToolbarMarkup, mountFighterToolbarAndGrid } from './fighters.js';

let tagCat = 'all';
let tagQuery = '';

export function renderTags(root) {
  const counts = {
    all: TAGS.length,
    skill: TAGS.filter((t) => t.category === 'skill').length,
    character: TAGS.filter((t) => t.category === 'character').length,
    season: TAGS.filter((t) => t.category === 'season').length,
  };

  const renderGrid = () => {
    const q = tagQuery.trim().toLowerCase();
    const list = TAGS.filter((t) => {
      if (tagCat !== 'all' && t.category !== tagCat) return false;
      if (q && !`${t.name} ${t.cn} ${t.desc}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const cntEl = root.querySelector('#tag-count-line');
    const gridEl = root.querySelector('#tag-grid');
    if (cntEl) cntEl.innerHTML = `Hiển thị <span class="font-black text-amber-400">${list.length}</span> / ${TAGS.length} nhóm nhãn`;

    const badgeColor = {
      emerald: 'from-emerald-600 to-teal-700 border-emerald-400/60',
      red: 'from-red-600 to-rose-700 border-red-400/60',
      amber: 'from-amber-600 to-yellow-700 border-amber-400/60',
      sky: 'from-sky-600 to-blue-700 border-sky-400/60',
      purple: 'from-purple-600 to-indigo-700 border-purple-400/60',
      rose: 'from-rose-600 to-pink-700 border-rose-400/60',
      orange: 'from-orange-600 to-amber-700 border-orange-400/60',
      cyan: 'from-cyan-600 to-sky-700 border-cyan-400/60',
      indigo: 'from-indigo-600 to-violet-700 border-indigo-400/60',
    };

    const catLabel = { skill: 'Kỹ Năng', character: 'Nhân Vật', season: 'Mùa Giải' };

    if (gridEl) {
      gridEl.innerHTML = list
        .map((t) => {
          const fighterCount = FIGHTERS.filter((f) => f.tags.includes(t.slug)).length;
          const badge = t.icon
            ? `<div class="w-28 h-12 shrink-0 rounded-xl bg-arcade-950/90 border border-arcade-700/80 flex items-center justify-center p-1 overflow-hidden shadow">
                 <img src="${escapeHtml(t.icon)}" alt="${escapeHtml(t.cn)}" loading="lazy" class="max-w-full max-h-full object-contain" />
               </div>`
            : `<div class="w-24 h-11 shrink-0 rounded-xl bg-gradient-to-r ${badgeColor[t.color] || badgeColor.sky} border flex items-center justify-center font-black text-xs text-white shadow">
                 ${escapeHtml(t.cn)}
               </div>`;
          return `
            <a href="#/nhan/${t.slug}" class="flex items-center gap-4 p-4 rounded-2xl bg-arcade-800 border border-arcade-700 hover:border-amber-400/60 transition group shadow">
              ${badge}
              <div class="min-w-0 flex-1">
                <div class="text-sm font-black text-white group-hover:text-amber-300 truncate">${escapeHtml(t.name)}</div>
                <div class="flex items-center gap-2 mt-1.5">
                  <span class="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/35 text-sky-300 text-[10px] font-bold">${catLabel[t.category]}</span>
                  <span class="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[10px] font-black">${fighterCount} võ sĩ</span>
                </div>
              </div>
            </a>
          `;
        })
        .join('');
    }
  };

  root.innerHTML = `
    <div class="space-y-5">
      <div class="text-center space-y-2">
        <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-black uppercase">
          ● Hệ Thống Phân Loại Nhãn & Đặc Tính Chiến Đấu
        </div>
        <h1 class="text-3xl sm:text-5xl font-black uppercase text-white">NHÃN CHIẾN ĐẤU KOF</h1>
        <p class="text-xs sm:text-sm text-slate-400 max-w-2xl mx-auto">
          Tất cả võ sĩ có chung đặc tính được tập hợp vào từng nhóm riêng biệt, giúp bạn nắm bắt cơ chế chiến thuật và xây dựng đội hình khắc chế tối ưu.
        </p>
      </div>

      <div class="rounded-2xl bg-arcade-800 border border-arcade-700 p-4 space-y-3">
        <div class="relative max-w-2xl mx-auto">
          <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
          <input id="tag-search" type="search" value="${escapeHtml(tagQuery)}"
            placeholder="Tìm nhãn chiến đấu (VD: Truy kích, Phản công, Dòng máu Orochi, Lửa, Boss...)"
            class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-arcade-900 border border-arcade-600 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-amber-400" />
        </div>

        <div class="flex flex-wrap justify-center gap-2">
          ${[
            ['all', `🏷️ Tất cả (${counts.all})`],
            ['skill', `⚡ Nhãn Kỹ Năng (${counts.skill})`],
            ['character', `👤 Nhãn Nhân Vật (${counts.character})`],
            ['season', `📅 Mùa Giải (${counts.season})`],
          ]
            .map(
              ([id, lbl]) => `
            <button data-tag-cat="${id}" class="px-4 py-2 rounded-xl text-xs font-black border cursor-pointer transition ${
              tagCat === id
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-arcade-900 border-arcade-700 text-slate-300 hover:border-arcade-500'
            }">${lbl}</button>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="flex items-center justify-between text-xs text-slate-400">
        <div id="tag-count-line"></div>
        <div class="hidden sm:block">💡 Bấm vào nhãn để xem toàn bộ võ sĩ thuộc nhãn đó</div>
      </div>

      <div id="tag-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5"></div>
    </div>
  `;

  root.querySelector('#tag-search')?.addEventListener('input', (e) => {
    tagQuery = e.target.value;
    renderGrid();
  });
  root.querySelectorAll('[data-tag-cat]').forEach((b) => {
    b.addEventListener('click', () => {
      tagCat = b.dataset.tagCat;
      renderTags(root);
    });
  });

  renderGrid();
}

export function renderTagDetail(root, slug) {
  const tag = TAG_BY_SLUG[slug];
  if (!tag) {
    root.innerHTML = `<div class="py-16 text-center"><h2 class="text-xl font-black text-rose-400">Không tìm thấy nhãn</h2><a href="#/nhan" class="mt-3 inline-block text-sm text-sky-400">← Quay lại danh sách nhãn</a></div>`;
    return;
  }

  const matching = FIGHTERS.filter((f) => f.tags.includes(tag.slug));
  const related = TAGS.filter((t) => t.category === tag.category && t.slug !== tag.slug).slice(0, 8);

  root.innerHTML = `
    <div class="space-y-5">
      <div class="text-xs text-slate-400 flex items-center gap-2">
        <a href="#/" class="hover:text-white">🏠 Trang chủ</a> /
        <a href="#/nhan" class="hover:text-white">Nhãn Chiến Đấu</a> /
        <span class="text-amber-300 font-bold">${escapeHtml(tag.name)}</span>
      </div>

      <section class="rounded-3xl bg-arcade-800 border border-amber-500/40 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          ${
            tag.icon
              ? `<div class="mb-2 inline-flex items-center gap-2.5">
                   <img src="${escapeHtml(tag.icon)}" alt="${escapeHtml(tag.cn)}" class="h-10 w-auto object-contain" />
                   <span class="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold">${escapeHtml(tag.cn)}</span>
                 </div>`
              : `<span class="inline-block px-2.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-black mb-2">${escapeHtml(tag.cn)}</span>`
          }
          <h1 class="text-2xl sm:text-3xl font-black text-white">${escapeHtml(tag.name)}</h1>
          <p class="text-xs sm:text-sm text-slate-300 mt-1">${escapeHtml(tag.desc)}</p>
        </div>
        <div class="shrink-0 px-4 py-2.5 rounded-2xl bg-arcade-900 border border-arcade-700 text-center">
          <div class="text-2xl font-black text-amber-400">${matching.length}</div>
          <div class="text-[11px] text-slate-400">Võ sĩ sở hữu</div>
        </div>
      </section>

      ${renderToolbarMarkup(matching.length)}

      <section class="rounded-2xl bg-arcade-800 border border-arcade-700 p-4">
        <h3 class="text-xs font-black uppercase text-slate-400 mb-3">Nhãn Liên Quan Cùng Nhóm</h3>
        <div class="flex flex-wrap gap-2">
          ${related
            .map(
              (rt) => `
            <a href="#/nhan/${rt.slug}" class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-arcade-900 hover:bg-arcade-700 border border-arcade-600 text-xs font-bold text-slate-200">
              ${rt.icon ? `<img src="${escapeHtml(rt.icon)}" alt="" loading="lazy" class="h-5 w-auto object-contain shrink-0" />` : ''}
              <span>${escapeHtml(rt.name)}</span>
            </a>
          `
            )
            .join('')}
        </div>
      </section>
    </div>
  `;

  mountFighterToolbarAndGrid(root, matching);
}
