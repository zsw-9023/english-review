import { icon } from './ui.js';
import { renderHome } from './views/home.js';
import { renderVocab } from './views/vocab.js';
import { renderCloze } from './views/cloze.js';
import { renderReading } from './views/reading.js';
import { renderTranslation } from './views/translation.js';
import { renderListening } from './views/listening.js';
import { renderReadingPractice } from './views/reading-practice.js';
import { renderWriting } from './views/writing.js';
import { renderMe } from './views/me.js';
import { initDictionary } from './dict.js';

const ROUTES = {
  '/': renderHome,
  '/practice/vocab': renderVocab,
  '/practice/cloze': renderCloze,
  '/practice/listening': renderListening,
  '/practice/reading': renderReadingPractice,
  '/reading': renderReading,
  '/translation': renderTranslation,
  '/writing': renderWriting,
  '/me': renderMe,
};

const ALIASES = {
  '/practice': '/practice/vocab',
  '/vocab': '/practice/vocab',
  '/cloze': '/practice/cloze',
  '/listening': '/practice/listening',
};

const TABS = [
  { key: 'home', label: '首页', icon: 'home', href: '#/' },
  { key: 'practice', label: '练习', icon: 'practice', href: '#/practice/vocab' },
  { key: 'reading', label: '课文', icon: 'book', href: '#/reading' },
  { key: 'translation', label: '翻译', icon: 'translate', href: '#/translation' },
  { key: 'me', label: '我的', icon: 'user', href: '#/me' },
];

const viewEl = document.getElementById('view');
const tabbarEl = document.getElementById('tabbar');

function renderTabbar() {
  tabbarEl.innerHTML = TABS.map((t) => `
    <a class="tab" data-tab="${t.key}" href="${t.href}" aria-label="${t.label}">
      ${icon(t.icon)}<span>${t.label}</span>
    </a>`).join('');
}

function parseHash() {
  let raw = location.hash.replace(/^#/, '') || '/';
  const qIndex = raw.indexOf('?');
  const pathPart = qIndex >= 0 ? raw.slice(0, qIndex) : raw;
  const queryPart = qIndex >= 0 ? raw.slice(qIndex + 1) : '';
  let path = pathPart || '/';
  if (!path.startsWith('/')) path = '/' + path;
  if (ALIASES[path]) path = ALIASES[path];
  const query = {};
  new URLSearchParams(queryPart).forEach((v, k) => { query[k] = v; });
  return { path: path.replace(/\/+$/, '') || '/', query };
}

function activeTabFor(path) {
  if (path === '/') return 'home';
  if (path.startsWith('/practice')) return 'practice';
  if (path === '/reading') return 'reading';
  if (path === '/translation') return 'translation';
  if (path === '/me') return 'me';
  return '';
}

function navigate(hash) {
  if (location.hash === hash) { handleRoute(); return; }
  location.hash = hash;
}

function handleRoute() {
  const { path, query } = parseHash();
  const render = ROUTES[path];
  if (!render) {
    viewEl.innerHTML = `<div class="page"><div class="card empty"><div class="big-icon">${icon('info')}</div><p>页面不存在</p><a class="btn primary" href="#/">回到首页</a></div></div>`;
    return;
  }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  const active = activeTabFor(path);
  tabbarEl.querySelectorAll('.tab').forEach((el) => {
    el.classList.toggle('active', el.dataset.tab === active);
  });
  viewEl.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'page';
  viewEl.appendChild(root);
  try {
    render(root, { query, navigate, path, rerender: handleRoute });
  } catch (err) {
    console.error(err);
    viewEl.innerHTML = `<div class="page"><div class="card empty"><div class="big-icon">${icon('info')}</div><p>页面加载出错：${String(err.message || err)}</p><a class="btn primary" href="#/">回到首页</a></div></div>`;
  }
  window.scrollTo(0, 0);
  if (query.focus) {
    requestAnimationFrame(() => {
      const target = document.querySelector(`[data-focus="${CSS.escape(query.focus)}"]`);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }
}

window.addEventListener('hashchange', handleRoute);
let started = false;
function startApp() {
  if (started) return;
  started = true;
  initDictionary();
  renderTabbar();
  if (!location.hash) location.hash = '#/';
  handleRoute();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startApp);
else startApp();

// Capture Android/Chrome install prompt for the "我的" page.
window.__deferredInstall = null;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  window.__deferredInstall = event;
  document.dispatchEvent(new CustomEvent('orca-install-ready'));
});

// Register service worker for offline use (HTTPS or localhost).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const sw = reg.installing;
        if (!sw) return;
        sw.addEventListener('statechange', () => {
          if (sw.state === 'installed' && navigator.serviceWorker.controller) {
            // New version available; it activates on next load.
            console.info('[app] new version cached, will apply on next launch');
          }
        });
      });
    }).catch((err) => console.warn('[app] SW registration failed', err));
  });
}
