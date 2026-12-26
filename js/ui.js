// Shared UI helpers & inline SVG icons
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  practice: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m8 10 2 2 4-4"/><path d="M8 16h8"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5z"/>',
  translate: '<path d="M4 5h10"/><path d="M9 3v2"/><path d="M5.5 5c.7 3.2 3 6 6.5 7.5"/><path d="M11.5 5c-.8 3.6-3.4 6.8-7.5 8.5"/><path d="M13 20l4-10 4 10"/><path d="M14.5 16.5h5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
  headphones: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.5" y="13" width="5" height="7" rx="2"/><rect x="16.5" y="13" width="5" height="7" rx="2"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  chevronRight: '<path d="m9 5 7 7-7 7"/>',
  check: '<path d="m4.5 12.5 5 5 10-11"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.2A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.1 3.9"/><path d="M6.4 6.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.2-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  volume: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
  rotate: '<path d="M3 12a9 9 0 0 1 15.5-6.3L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 21v-5h5"/>',
  star: '<path d="m12 3 2.7 5.6 6.3.9-4.5 4.4 1 6.1L12 17.1 6.5 20l1-6.1L3 9.5l6.3-.9z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  fileText: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/><path d="M9 13h7M9 17h7"/>',
  sparkles: '<path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
  upload: '<path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M4 21h16"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 14h10l1-14"/><path d="M10 11v6M14 11v6"/>',
  play: '<path d="M7 4v16l13-8z"/>',
  pause: '<path d="M7 4v16M17 4v16"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r=".6" fill="currentColor"/>',
  flag: '<path d="M5 21V4"/><path d="M5 5h11l-2 4 2 4H5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
};

export function icon(name, cls = '') {
  const body = ICONS[name] || ICONS.info;
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// [[u]]...[[/u]] -> <u>...</u> (everything else escaped)
export function richText(text) {
  return esc(text).replaceAll('[[u]]', '<u>').replaceAll('[[/u]]', '</u>');
}

export function pct(done, total) {
  if (!total) return 0;
  return Math.max(0, Math.min(100, Math.round((done / total) * 100)));
}

let toastTimer = null;
export function toast(message) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  root.innerHTML = `<div class="toast">${esc(message)}</div>`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { root.innerHTML = ''; }, 1800);
}

let speakingBtn = null;
export function speak(text, btn) {
  if (!('speechSynthesis' in window)) {
    toast('当前浏览器不支持朗读');
    return;
  }
  if (speakingBtn === btn) {
    window.speechSynthesis.cancel();
    btn.classList.remove('playing');
    speakingBtn = null;
    return;
  }
  window.speechSynthesis.cancel();
  document.querySelectorAll('.icon-btn.playing').forEach((b) => b.classList.remove('playing'));
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = 0.95;
  u.onend = () => { btn.classList.remove('playing'); if (speakingBtn === btn) speakingBtn = null; };
  u.onerror = () => { btn.classList.remove('playing'); if (speakingBtn === btn) speakingBtn = null; };
  btn.classList.add('playing');
  speakingBtn = btn;
  window.speechSynthesis.speak(u);
}

export function gradeLabel(g) {
  return { known: '掌握', fuzzy: '模糊', unknown: '不会' }[g] || '';
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.ceil((target - today) / 86400000);
}

export function practiceTabs(active) {
  const tabs = [
    { key: 'vocab', label: '词汇短语', href: '#/practice/vocab' },
    { key: 'cloze', label: '选词填空', href: '#/practice/cloze' },
    { key: 'listening', label: '听力', href: '#/practice/listening' },
    { key: 'reading', label: '阅读', href: '#/practice/reading' },
  ];
  return `<div class="segmented" role="tablist">
    ${tabs.map((t) => `<a role="tab" href="${t.href}" style="text-align:center;text-decoration:none;display:block;padding:8px 6px;border-radius:11px;font-size:13px;font-weight:650;${t.key === active ? 'background:var(--surface);color:var(--text);box-shadow:0 2px 8px rgba(0,0,0,.07);' : 'color:var(--muted);'}">${t.label}</a>`).join('')}
  </div>`;
}
