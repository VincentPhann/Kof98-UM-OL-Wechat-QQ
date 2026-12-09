import { STRIKERS, STRIKER_BY_SLUG } from '../data/strikers.js';
import { ROLE_META, escapeHtml, formatSkillText, fighterAvatarUrl, avatarFallbackDataUri } from '../utils.js';

let strikerRole = 'all';
let strikerQuery = '';

export function renderStrikers(root) {
  const counts = {
    all: STRIKERS.length,
    da: STRIKERS.filter((s) => s.role === 'da').length,
    ve: STRIKERS.filter((s) => s.role === 've').length,
    ki: STRIKERS.filter((s) => s.role === 'ki').length,
  };

  const renderGrid = () => {
    const q = strikerQuery.trim().toLowerCase();
    const list = STRIKERS.filter((s) => {
      if (strikerRole !== 'all' && s.role !== strikerRole) return false;
      if (q && !`${s.name} ${s.hanViet} ${s.skillName}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const countEl = root.querySelector('#striker-count-line');
    const gridEl = root.querySelector('#striker-grid');
    if (countEl) countEl.innerHTML = `Hiển thị <span class="font-black text-amber-400">${list.length}</span> / ${STRIKERS.length} viện trợ`;
    if (gridEl) {
      gridEl.innerHTML = list
        .map((s) => {
          const rm = ROLE_META[s.role] || ROLE_META.ki;
          const fb = escapeHtml(avatarFallbackDataUri(s.name, s.role));
          return `
            <a href="#/vien-tro/${s.slug}" class="group flex flex-col items-center p-2 rounded-2xl bg-arcade-850 border border-arcade-700 hover:border-amber-400/70 transition">
              <div class="relative w-full aspect-square rounded-2xl p-1 bg-arcade-950 shadow-lg overflow-hidden">
                <img src="${escapeHtml(s.orbImg || fighterAvatarUrl(s.slug))}" alt="${escapeHtml(s.name)}" loading="lazy"
                     class="w-full h-full object-contain group-hover:scale-105 transition"
                     onerror="this.onerror=null;this.src='${fb}'" />
                <span class="absolute top-1 right-1 px-1.5 py-0.5 rounded-full bg-arcade-950/90 border border-white/20 text-[9px] font-black text-white shadow">${rm.label}</span>
              </div>
              <span class="mt-2 text-[11px] font-bold text-center line-clamp-1 text-slate-200 group-hover:text-amber-300">${escapeHtml(s.name)}</span>
            </a>
          `;
        })
        .join('');
    }
  };

  root.innerHTML = `
    <div class="space-y-5">
      <!-- Banner -->
      <section class="rounded-3xl bg-gradient-to-r from-arcade-800 via-arcade-850 to-amber-950/30 border border-amber-500/30 p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div>
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-black uppercase tracking-wider mb-2">
            ⚡ HỆ THỐNG CHIẾN ĐẤU • ${STRIKERS.length} VIỆN TRỢ
          </div>
          <h1 class="text-2xl sm:text-3xl font-black text-white">Kỹ Năng & Cơ Chế Viện Trợ (Strikers)</h1>
          <p class="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
            Tra cứu đầy đủ điều kiện kích hoạt xuất trận, kỹ năng viện trợ và các mốc nâng cấp phẩm chất (Trắng, Lục, Lam, Tím, Cam, Đỏ...) giúp tối ưu hóa đội hình thi đấu.
          </p>
        </div>

        <a href="#/tinh-nang/quy-tac-thi-trien-vien-tro"
           class="shrink-0 flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-lg transition">
          <span class="text-2xl">📖</span>
          <div>
            <div class="font-black text-sm">Quy Tắc Thi Triển Viện Trợ</div>
            <div class="text-[11px] font-bold opacity-80">Cơ chế điểm vàng & điểm xanh →</div>
          </div>
        </a>
      </section>

      <!-- Search & Filter -->
      <section class="rounded-2xl bg-arcade-800 border border-arcade-700 p-4 space-y-3">
        <div class="relative">
          <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
          <input id="striker-search" type="search" value="${escapeHtml(strikerQuery)}"
            placeholder="Nhập tên Viện trợ, kỹ năng hoặc tên võ sĩ..."
            class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-arcade-900 border border-arcade-600 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-amber-400" />
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs text-slate-400 font-bold mr-1">Thuộc tính:</span>
          ${[
            ['all', `Tất cả (${counts.all})`],
            ['da', `🔴 Đả (${counts.da})`],
            ['ve', `🟠 Vệ (${counts.ve})`],
            ['ki', `🟣 Kĩ (${counts.ki})`],
          ]
            .map(
              ([k, lbl]) => `
            <button data-st-role="${k}" class="px-3.5 py-1.5 rounded-xl text-xs font-black border transition cursor-pointer ${
              strikerRole === k
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-arcade-900 border-arcade-700 text-slate-300 hover:border-arcade-500'
            }">${lbl}</button>
          `
            )
            .join('')}
        </div>
      </section>

      <div id="striker-count-line" class="text-xs text-slate-400"></div>

      <div id="striker-grid" class="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12 gap-2.5 sm:gap-3 rounded-2xl bg-arcade-800/60 border border-arcade-700 p-3 sm:p-4"></div>
    </div>
  `;

  root.querySelector('#striker-search')?.addEventListener('input', (e) => {
    strikerQuery = e.target.value;
    renderGrid();
  });
  root.querySelectorAll('[data-st-role]').forEach((btn) => {
    btn.addEventListener('click', () => {
      strikerRole = btn.dataset.stRole;
      renderStrikers(root);
    });
  });

  renderGrid();
}

export function renderStrikerDetail(root, slug) {
  const s = STRIKER_BY_SLUG[slug];
  if (!s) {
    root.innerHTML = `<div class="py-16 text-center"><h2 class="text-xl font-black text-rose-400">Không tìm thấy Viện Trợ</h2><a href="#/vien-tro" class="mt-3 inline-block text-sm text-sky-400">← Quay lại Viện Trợ</a></div>`;
    return;
  }

  const rm = ROLE_META[s.role] || ROLE_META.ki;
  const fb = escapeHtml(avatarFallbackDataUri(s.name, s.role));
  const sameRole = STRIKERS.filter((x) => x.role === s.role && x.slug !== s.slug).slice(0, 10);

  const tierColors = {
    slate: 'border-slate-500/40 bg-slate-500/10 text-slate-200',
    emerald: 'border-emerald-500/45 bg-emerald-500/10 text-emerald-300',
    sky: 'border-sky-500/45 bg-sky-500/10 text-sky-300',
    purple: 'border-purple-500/45 bg-purple-500/10 text-purple-300',
    amber: 'border-amber-500/50 bg-amber-500/10 text-amber-300',
    rose: 'border-rose-500/55 bg-rose-500/10 text-rose-300',
  };

  root.innerHTML = `
    <div class="max-w-5xl mx-auto space-y-5">
      <div class="text-xs text-slate-400 flex items-center gap-2">
        <a href="#/" class="hover:text-white">🏠 Trang chủ</a> /
        <a href="#/vien-tro" class="hover:text-white">Viện Trợ</a> /
        <span class="text-amber-300 font-bold">${escapeHtml(s.name)}</span>
      </div>

      <section class="rounded-3xl bg-arcade-850 border-2 ${rm.borderClass} p-5 sm:p-7 flex flex-col sm:flex-row items-center gap-5 shadow-xl">
        <div class="w-24 h-24 rounded-2xl p-1 bg-arcade-950 shrink-0 shadow-lg">
          <img src="${escapeHtml(s.orbImg || fighterAvatarUrl(s.slug))}" alt="${escapeHtml(s.name)}" class="w-full h-full object-contain" onerror="this.onerror=null;this.src='${fb}'" />
        </div>
        <div class="text-center sm:text-left">
          <span class="inline-block px-2.5 py-0.5 rounded-full border ${rm.badgeClass} text-[11px] font-black mb-2">● ${rm.fullLabel.toUpperCase()}</span>
          <h1 class="text-2xl sm:text-4xl font-black text-white">${escapeHtml(s.name)}</h1>
          <p class="text-sm font-bold text-amber-300 mt-1">Kỹ năng: ${escapeHtml(s.skillName)}</p>
          <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 mt-4">
            <a href="#/nhan-vat/${s.slug}" class="px-3.5 py-2 rounded-xl bg-arcade-900 border border-sky-500/40 text-xs font-bold text-sky-300 hover:bg-arcade-700">
              Hồ sơ Võ sĩ gốc: ${escapeHtml(s.name)} →
            </a>
            <a href="#/tinh-nang/quy-tac-thi-trien-vien-tro" class="px-3.5 py-2 rounded-xl bg-arcade-900 border border-arcade-600 text-xs font-bold text-slate-200 hover:bg-arcade-700">
              📖 Xem Quy tắc tích điểm
            </a>
          </div>
        </div>
      </section>

      ${
        s.condition
          ? `<section class="rounded-2xl bg-amber-500/10 border border-amber-500/40 p-4 flex items-center gap-3">
              <span class="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-lg shrink-0">⚡</span>
              <div>
                <div class="text-xs font-black uppercase text-amber-400">ĐIỀU KIỆN KÍCH HOẠT VIỆN TRỢ TRONG TRẬN ĐẤU</div>
                <p class="text-xs sm:text-sm text-slate-200 mt-0.5">${escapeHtml(s.condition)}</p>
              </div>
            </section>`
          : ''
      }

      <section class="space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-base sm:text-lg font-black text-white">🛡️ Hiệu Ứng Theo Phẩm Chất Viện Trợ</h2>
          <span class="text-xs text-slate-400">6 mốc nâng cấp</span>
        </div>
        ${s.tiers
          .map(
            (t, idx) => `
          <div class="rounded-2xl bg-arcade-800 border ${tierColors[t.color] || 'border-arcade-700'} p-4 sm:p-5">
            <div class="flex items-center justify-between mb-2">
              <div class="flex items-center gap-2.5">
                <span class="px-2.5 py-0.5 rounded bg-black/35 border border-white/15 text-[11px] font-black">${escapeHtml(t.key)}</span>
                <span class="text-sm font-black text-white">${escapeHtml(t.title)}</span>
              </div>
              <span class="text-xs font-mono text-slate-400">Tầng #${idx + 1}</span>
            </div>
            <p class="text-xs sm:text-sm leading-relaxed text-slate-200">${formatSkillText(t.text)}</p>
          </div>
        `
          )
          .join('')}
      </section>

      <section class="rounded-2xl bg-arcade-800 border border-arcade-700 p-4">
        <h3 class="text-sm font-black text-white mb-3">Viện Trợ Khác Cùng Hệ (${sameRole.length})</h3>
        <div class="grid grid-cols-5 sm:grid-cols-10 gap-2">
          ${sameRole
            .map((x) => {
              const xfb = escapeHtml(avatarFallbackDataUri(x.name, x.role));
              return `
                <a href="#/vien-tro/${x.slug}" class="flex flex-col items-center p-1.5 rounded-xl bg-arcade-900 border border-arcade-700 hover:border-amber-400/60 transition">
                  <img src="${fighterAvatarUrl(x.slug)}" alt="${escapeHtml(x.name)}" class="w-12 h-12 rounded-full object-cover" onerror="this.onerror=null;this.src='${xfb}'" />
                  <span class="text-[10px] font-bold text-slate-300 mt-1 line-clamp-1">${escapeHtml(x.name)}</span>
                </a>
              `;
            })
            .join('')}
        </div>
      </section>
    </div>
  `;
}
