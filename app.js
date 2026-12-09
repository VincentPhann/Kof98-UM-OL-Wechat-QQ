import { initFighters } from './data/fighters.js';
import { initStrikers } from './data/strikers.js';
import { initTags } from './data/tags.js';
import { initSystems } from './data/systems.js';
import { initFeatures } from './data/real-features.js';
import { initEightGates } from './data/eight-gates.js';
import { initQuests } from './data/real-quests.js';
import { renderFighterDirectory, renderFighterDetail } from './views/fighters.js';
import { renderStrikers, renderStrikerDetail } from './views/strikers.js';
import { renderBonds } from './views/bonds.js';
import { renderFeatures } from './views/features.js';
import { renderChests } from './views/chests.js';
import { renderCardBook } from './views/cardBook.js';
import { renderWorldTree } from './views/worldTree.js';
import { renderMissions } from './views/missions.js';
import { renderTags, renderTagDetail } from './views/tags.js';
import { openModal, closeModal } from './utils.js';

const NAV_ITEMS = [
  { route: '/nhan-vat', match: ['/', '/nhan-vat'], icon: '🥋', label: 'Võ Sĩ (15)' },
  { route: '/tu-chat-khac', match: ['/tu-chat-khac'], icon: '⭐', label: 'Tư Chất Khác' },
  { route: '/vien-tro', match: ['/vien-tro'], icon: '🤝', label: 'Viện Trợ' },
  { route: '/duyen-ngam', match: ['/duyen-ngam'], icon: '💞', label: 'Duyên Ngầm' },
  { route: '/tinh-nang', match: ['/tinh-nang'], icon: '📜', label: 'Tính Năng' },
  { route: '/ruong', match: ['/ruong'], icon: '🎁', label: 'Rương' },
  { route: '/so-suu-tap-the', match: ['/so-suu-tap-the'], icon: '🃏', label: 'Sổ Thẻ' },
  { route: '/cay-the-gioi', match: ['/cay-the-gioi'], icon: '🌳', label: 'Cây Thế Giới' },
  { route: '/nhiem-vu-tan-thu', match: ['/nhiem-vu-tan-thu'], icon: '🎯', label: 'Nhiệm Vụ 7 Ngày' },
  { route: '/nhan', match: ['/nhan'], icon: '🏷️', label: 'Nhãn' },
];

const MOBILE_DOCK = [
  { route: '/nhan-vat', match: ['/', '/nhan-vat', '/tu-chat-khac'], icon: '🖼️', label: 'Võ Sĩ' },
  { route: '/vien-tro', match: ['/vien-tro'], icon: '👥', label: 'Viện Trợ' },
  { route: '/duyen-ngam', match: ['/duyen-ngam'], icon: '🤍', label: 'Duyên Ngầm' },
  { route: '/tinh-nang', match: ['/tinh-nang'], icon: '📑', label: 'Tính Năng' },
];

function getHashPath() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [path] = raw.split('?');
  return path.endsWith('/') && path.length > 1 ? path.slice(0, -1) : path;
}

function isRouteActive(path, matches) {
  return matches.some((m) => (m === '/' ? path === '/' : path === m || path.startsWith(`${m}/`)));
}

function renderNav(currentPath) {
  const desktopNav = document.getElementById('desktop-nav');
  if (desktopNav) {
    desktopNav.innerHTML = NAV_ITEMS.map((item) => {
      const active = isRouteActive(currentPath, item.match);
      return `
        <a href="#${item.route}"
           class="px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition ${
             active
               ? 'bg-arcade-700 text-amber-300 shadow-inner'
               : 'text-slate-600 dark:text-slate-300 hover:bg-arcade-700/60 hover:text-white'
           }">
          <span>${item.icon}</span>
          <span>${item.label}</span>
        </a>
      `;
    }).join('');
  }

  const dockEl = document.getElementById('mobile-dock-items');
  if (dockEl) {
    dockEl.innerHTML =
      MOBILE_DOCK.map((item) => {
        const active = isRouteActive(currentPath, item.match);
        return `
          <a href="#${item.route}" class="flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
            active ? 'bg-white/15 text-amber-300' : 'text-slate-300'
          }">
            <span class="text-base leading-none">${item.icon}</span>
            <span class="text-[10px] font-bold mt-1">${item.label}</span>
          </a>
        `;
      }).join('') +
      `<button id="mobile-menu-trigger" type="button" class="flex flex-col items-center justify-center py-1.5 rounded-xl text-slate-300 cursor-pointer">
        <span class="text-base leading-none">☰</span>
        <span class="text-[10px] font-bold mt-1">Menu</span>
      </button>`;

    document.getElementById('mobile-menu-trigger')?.addEventListener('click', () => {
      document.getElementById('mobile-dock-sheet')?.classList.remove('hidden');
    });
  }

  const sheetLinks = document.getElementById('mobile-sheet-links');
  if (sheetLinks) {
    sheetLinks.innerHTML = NAV_ITEMS.map((item) => {
      const active = isRouteActive(currentPath, item.match);
      return `
        <a href="#${item.route}" class="mobile-sheet-link flex items-center gap-2 p-2.5 rounded-xl border text-xs font-bold ${
          active ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-arcade-900 border-arcade-700 text-slate-200'
        }">
          <span>${item.icon}</span>
          <span class="truncate">${item.label}</span>
        </a>
      `;
    }).join('');

    sheetLinks.querySelectorAll('.mobile-sheet-link').forEach((a) => {
      a.addEventListener('click', () => document.getElementById('mobile-dock-sheet')?.classList.add('hidden'));
    });
  }
}

function toggleTheme() {
  const html = document.documentElement;
  const next = html.classList.contains('dark') ? 'light' : 'dark';
  html.classList.remove('dark', 'light');
  html.classList.add(next);
  localStorage.setItem('kof98_theme', next);
  syncThemeIcon();
}

function syncThemeIcon() {
  const btn = document.getElementById('theme-toggle-btn');
  if (!btn) return;
  const isDark = document.documentElement.classList.contains('dark');
  btn.textContent = isDark ? '☀️' : '🌙';
}

function openPwaGuideModal() {
  openModal(
    `
    <div class="p-5 sm:p-6 space-y-4">
      <div class="flex items-center justify-between pb-3 border-b border-arcade-700">
        <h3 class="text-base sm:text-lg font-black text-white">📲 Cài Đặt Ứng Dụng KOF98 Server Trung</h3>
        <button id="pwa-m-close" class="w-8 h-8 rounded-lg bg-arcade-700 text-slate-200 font-bold cursor-pointer">✕</button>
      </div>
      <div class="space-y-2.5 text-xs sm:text-sm text-slate-300">
        <p>• <strong>Trên Chrome / Edge (PC):</strong> Nhấn biểu tượng <em>Cài đặt (Install)</em> ở góc phải thanh địa chỉ trình duyệt.</p>
        <p>• <strong>Trên iOS Safari:</strong> Nhấn nút <em>Chia sẻ (Share)</em> → chọn <em>Thêm vào MH chính (Add to Home Screen)</em>.</p>
        <p>• <strong>Trên Android Chrome:</strong> Nhấn menu <em>⋮</em> → chọn <em>Cài đặt ứng dụng</em>.</p>
      </div>
    </div>
  `,
    'max-w-lg'
  );
  document.getElementById('pwa-m-close')?.addEventListener('click', closeModal);
}

function route() {
  const path = getHashPath();
  const root = document.getElementById('app-root');
  if (!root) return;

  renderNav(path);
  window.scrollTo({ top: 0 });

  if (path === '/' || path === '/nhan-vat') {
    renderFighterDirectory(root, 'tc15');
  } else if (path === '/tu-chat-khac') {
    renderFighterDirectory(root, 'other');
  } else if (path.startsWith('/nhan-vat/')) {
    renderFighterDetail(root, path.slice('/nhan-vat/'.length));
  } else if (path === '/vien-tro') {
    renderStrikers(root);
  } else if (path.startsWith('/vien-tro/')) {
    renderStrikerDetail(root, path.slice('/vien-tro/'.length));
  } else if (path === '/duyen-ngam') {
    renderBonds(root);
  } else if (path === '/tinh-nang') {
    renderFeatures(root);
  } else if (path.startsWith('/tinh-nang/')) {
    renderFeatures(root, path.slice('/tinh-nang/'.length));
  } else if (path === '/ruong') {
    renderChests(root);
  } else if (path === '/so-suu-tap-the') {
    renderCardBook(root);
  } else if (path === '/cay-the-gioi') {
    renderWorldTree(root);
  } else if (path === '/nhiem-vu-tan-thu') {
    renderMissions(root);
  } else if (path === '/nhan') {
    renderTags(root);
  } else if (path.startsWith('/nhan/')) {
    renderTagDetail(root, path.slice('/nhan/'.length));
  } else {
    renderFighterDirectory(root, 'tc15');
  }
}

async function startApp() {
  syncThemeIcon();
  document.getElementById('theme-toggle-btn')?.addEventListener('click', toggleTheme);
  document.getElementById('mobile-theme-btn')?.addEventListener('click', toggleTheme);
  document.getElementById('pwa-install-btn')?.addEventListener('click', openPwaGuideModal);
  document.getElementById('mobile-pwa-btn')?.addEventListener('click', () => {
    document.getElementById('mobile-dock-sheet')?.classList.add('hidden');
    openPwaGuideModal();
  });
  document.getElementById('mobile-sheet-close')?.addEventListener('click', () => {
    document.getElementById('mobile-dock-sheet')?.classList.add('hidden');
  });
  document.getElementById('mobile-sheet-backdrop')?.addEventListener('click', () => {
    document.getElementById('mobile-dock-sheet')?.classList.add('hidden');
  });
  document.getElementById('global-modal-backdrop')?.addEventListener('click', closeModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  await Promise.all([
    initFighters(),
    initStrikers(),
    initTags(),
    initSystems(),
    initFeatures(),
    initEightGates(),
    initQuests(),
  ]);

  window.addEventListener('hashchange', route);
  route();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startApp);
} else {
  startApp();
}
