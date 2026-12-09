// Shared utilities, visual helpers, and skill highlighter

export const ROLE_META = {
  da: {
    key: 'da',
    label: 'Đả',
    fullLabel: 'Hệ Đả (ATK)',
    shortDesc: 'Thiên về sát thương chủ lực & kết liễu',
    badgeClass: 'bg-red-500/20 text-red-300 border-red-500/45',
    pillBg: 'bg-red-500/15 text-red-400 border-red-500/40',
    borderClass: 'border-red-500/60 shadow-glow-da',
    dot: '🔴',
    hex: '#ef4444',
  },
  ve: {
    key: 've',
    label: 'Vệ',
    fullLabel: 'Hệ Vệ (DEF)',
    shortDesc: 'Thiên về chống chịu, bảo kê & phản kích',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/45',
    pillBg: 'bg-amber-500/15 text-amber-400 border-amber-500/40',
    borderClass: 'border-amber-500/60 shadow-glow-ve',
    dot: '🟠',
    hex: '#f59e0b',
  },
  ki: {
    key: 'ki',
    label: 'Kĩ',
    fullLabel: 'Hệ Kĩ (SKILL)',
    shortDesc: 'Thiên về hỗ trợ khống chế & buff đội hình',
    badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/45',
    pillBg: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
    borderClass: 'border-fighter-ki shadow-glow-ki',
    dot: '🟣',
    hex: '#805ad5',
  },
};

export const SOUL_META = {
  bear: { key: 'bear', name: 'Hùng Hồn (Gấu)', short: 'Hồn Gấu', desc: 'Hồi nộ nhanh khi vào trận, mở đầu tung Tuyệt kĩ sớm', color: 'text-amber-400', icon: '🐻' },
  tiger: { key: 'tiger', name: 'Hổ Hồn (Hổ)', short: 'Hồn Hổ', desc: 'Hồi nộ khi hạ gục địch hoặc đồng minh, bùng nổ sát thương', color: 'text-red-400', icon: '🐯' },
  snake: { key: 'snake', name: 'Xà Hồn (Rắn)', short: 'Hồn Rắn', desc: 'Hồi nộ liên tục mỗi khi tấn công và tung Độc chiêu', color: 'text-emerald-400', icon: '🐍' },
  turtle: { key: 'turtle', name: 'Quy Hồn (Rùa)', short: 'Hồn Rùa', desc: 'Tăng tốc độ luân chuyển nộ khí khi chịu đòn', color: 'text-purple-400', icon: '🐢' },
  other: { key: 'other', name: 'Hồn Lực Đặc Biệt', short: 'Khác', desc: 'Cơ chế tích nộ đa dạng thích ứng đội hình', color: 'text-sky-400', icon: '✨' },
};

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatSkillText(text) {
  let html = escapeHtml(text);
  // Highlight [Bracket] labels
  html = html.replace(/\[([^\]]+)\]/g, '<span class="hl-bracket">[$1]</span>');
  // Highlight formulas ⟨...⟩ or <...>
  html = html.replace(/⟨([^⟩]+)⟩/g, '<span class="hl-formula">$1</span>');
  // Highlight quoted statuses "..."
  html = html.replace(/&quot;([^&]+)&quot;/g, '<span class="hl-status">"$1"</span>');
  // Highlight stacks like 5 tầng, 3 lần, 2 lượt
  html = html.replace(/(\d+(?:\.\d+)?\s*(?:tầng|lần|lượt|điểm|ô|mục tiêu))/gi, '<span class="hl-stack">$1</span>');
  // Highlight percentages and numbers with % or nộ
  html = html.replace(/(\d+(?:\.\d+)?%|\d+\s*nộ|\+\d+)/gi, '<span class="hl-num">$1</span>');
  return html;
}

export function avatarFallbackDataUri(name = 'KOF', role = 'ki') {
  const initials = (name || 'KOF')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');
  const bg = role === 'da' ? '#7f1d1d' : role === 've' ? '#78350f' : '#4c1d95';
  const stroke = ROLE_META[role]?.hex || '#805ad5';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg}"/>
        <stop offset="100%" stop-color="#0d1117"/>
      </linearGradient>
    </defs>
    <rect width="160" height="160" rx="18" fill="url(#g)" stroke="${stroke}" stroke-width="4"/>
    <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#f8fafc" font-family="system-ui, sans-serif" font-weight="900" font-size="48">${escapeHtml(initials)}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function cardFallbackDataUri(name = 'KOF', role = 'ki', aptitude = 15) {
  const bg = role === 'da' ? '#991b1b' : role === 've' ? '#92400e' : '#5b21b6';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="288" height="400" viewBox="0 0 288 400">
    <defs>
      <linearGradient id="cg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg}"/>
        <stop offset="100%" stop-color="#080b0f"/>
      </linearGradient>
    </defs>
    <rect width="288" height="400" rx="16" fill="url(#cg)"/>
    <text x="24" y="48" fill="#fbbf24" font-family="system-ui, sans-serif" font-weight="900" font-size="30">TC ${aptitude}</text>
    <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-weight="900" font-size="22">${escapeHtml(name.slice(0, 18))}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function fighterAvatarUrl(slug) {
  return `/media/images/nhan-vat/goc/avatars/${slug}.png`;
}

export function fighterCardUrl(slug) {
  return `/media/images/nhan-vat/goc/cards/${slug}.png`;
}

export function showToast(msg) {
  const box = document.getElementById('toast-box');
  if (!box) return;
  box.textContent = msg;
  box.classList.remove('hidden');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => box.classList.add('hidden'), 2400);
}

export function openModal(html, maxWidth = 'max-w-4xl') {
  const root = document.getElementById('global-modal-root');
  const content = document.getElementById('global-modal-content');
  if (!root || !content) return;
  content.className = `relative z-10 w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl bg-arcade-800 border border-arcade-600 shadow-2xl`;
  content.innerHTML = html;
  root.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

export function closeModal() {
  const root = document.getElementById('global-modal-root');
  if (!root) return;
  root.classList.add('hidden');
  document.body.style.overflow = '';
}
