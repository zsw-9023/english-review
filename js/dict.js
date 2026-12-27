// Offline English->Chinese point-and-lookup dictionary.
import { esc, icon, speak } from './ui.js';

let dictPromise = null;
let sheet = null;

function ensureDict() {
  if (window.EN_ZH_DICT) return Promise.resolve(window.EN_ZH_DICT);
  if (!dictPromise) {
    dictPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'js/dict-data.js';
      s.async = true;
      s.onload = () => window.EN_ZH_DICT ? resolve(window.EN_ZH_DICT) : reject(new Error('dict empty'));
      s.onerror = () => { dictPromise = null; reject(new Error('dict load failed')); };
      document.head.appendChild(s);
    });
  }
  return dictPromise;
}

export function preloadDict() { ensureDict().catch(() => {}); }

function lookupOne(D, key) {
  if (Object.prototype.hasOwnProperty.call(D.words, key)) return { head: key, text: D.words[key] };
  const via = D.forms && D.forms[key];
  if (via && Object.prototype.hasOwnProperty.call(D.words, via)) return { head: via, text: D.words[via] };
  return null;
}

function stemCandidates(w) {
  const out = [];
  const add = (x) => { if (x && x.length >= 2 && !out.includes(x)) out.push(x); };
  if (w.endsWith('ies')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('ied')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('es')) add(w.slice(0, -2));
  if (w.endsWith('s') && !w.endsWith('ss')) add(w.slice(0, -1));
  if (w.endsWith('ed')) { add(w.slice(0, -2)); add(w.slice(0, -1)); }
  if (w.endsWith('ing')) { add(w.slice(0, -3)); add(w.slice(0, -3) + 'e'); }
  if (w.endsWith('er')) { add(w.slice(0, -2)); add(w.slice(0, -1)); }
  if (w.endsWith('est')) { add(w.slice(0, -3)); add(w.slice(0, -2)); }
  if (w.endsWith('ly')) { add(w.slice(0, -2)); add(w.slice(0, -2) + 'e'); }
  const dbl = w.match(/^([a-z]+)([bcdfghjklmnpqrstvwxz])\2(ed|ing|er|est)$/);
  if (dbl) add(dbl[1] + dbl[2]);
  return out;
}

export async function lookupWord(raw) {
  const D = await ensureDict();
  let w = String(raw || '').toLowerCase().replace(/[’']s$/, '').replace(/^[^a-z]+|[^a-z]+$/g, '');
  if (!w) return null;
  let hit = lookupOne(D, w);
  if (hit) return { head: hit.head, text: hit.text };
  if (/[-–]/.test(w)) {
    const parts = w.split(/[-–]/).filter(Boolean);
    const hits = parts.map((p) => lookupOne(D, p) || stemCandidates(p).map((c) => lookupOne(D, c)).find(Boolean));
    if (parts.length > 1 && hits.every(Boolean)) {
      return {
        head: w,
        text: parts.map((p, i) => `【${p}】${hits[i].text.split('\n')[0]}`).join('\n'),
        compound: true,
      };
    }
  }
  for (const c of stemCandidates(w)) {
    hit = lookupOne(D, c);
    if (hit) return { head: hit.head, text: hit.text };
  }
  return null;
}

function wordFromClick(e) {
  let node = null, offset = 0;
  if (document.caretRangeFromPoint) {
    const r = document.caretRangeFromPoint(e.clientX, e.clientY);
    if (r) { node = r.startContainer; offset = r.startOffset; }
  } else if (document.caretPositionFromPoint) {
    const p = document.caretPositionFromPoint(e.clientX, e.clientY);
    if (p) { node = p.offsetNode; offset = p.offset; }
  }
  if (!node || node.nodeType !== 3) return '';
  const text = node.nodeValue || '';
  const isWord = (c) => /[A-Za-z'’\-]/.test(c);
  let idx = -1;
  for (const probe of [offset, offset - 1, offset + 1, offset - 2]) {
    if (probe >= 0 && probe < text.length && /[A-Za-z]/.test(text[probe])) { idx = probe; break; }
  }
  if (idx < 0) return '';
  let s = idx, t = idx;
  while (s > 0 && isWord(text[s - 1])) s -= 1;
  while (t < text.length && isWord(text[t])) t += 1;
  return text.slice(s, t).replace(/^['’\-]+|['’\-]+$/g, '');
}

export function closeDict() {
  if (sheet) { sheet.remove(); sheet = null; }
}

function showLoading(raw) {
  closeDict();
  const bd = document.createElement('div');
  bd.className = 'dict-backdrop';
  bd.innerHTML = `<div class="dict-sheet" role="dialog" aria-label="词典释义"><div class="dict-body">
    <div class="dict-head"><div class="dict-word">${esc(raw)}</div><button type="button" class="icon-btn" data-dict-close aria-label="关闭">${icon('x')}</button></div>
    <div class="small muted" style="margin-top:8px">正在加载词典…</div></div></div>`;
  bd.addEventListener('click', (ev) => { if (ev.target === bd) closeDict(); });
  bd.querySelector('[data-dict-close]').addEventListener('click', closeDict);
  document.body.appendChild(bd);
  sheet = bd;
  return bd;
}

function renderSheet(bd, raw, res) {
  const body = bd.querySelector('.dict-body');
  if (!res) {
    body.innerHTML = `
      <div class="dict-head"><div><div class="dict-word">${esc(raw)}</div></div><button type="button" class="icon-btn" data-dict-close aria-label="关闭">${icon('x')}</button></div>
      <div class="small muted" style="margin-top:8px">词库暂未收录该词（可能是专有名词或生僻词）。</div>`;
  } else {
    const base = res.head && res.head.toLowerCase() !== raw.toLowerCase() ? `<span class="badge plain">原形 ${esc(res.head)}</span>` : '';
    body.innerHTML = `
      <div class="dict-head">
        <div>
          <div class="dict-word">${esc(raw)}</div>
          <div class="row" style="gap:6px;margin-top:4px">${base}<span class="small muted">点击空白处关闭</span></div>
        </div>
        <button type="button" class="icon-btn" data-dict-close aria-label="关闭">${icon('x')}</button>
      </div>
      <div class="dict-def">${esc(res.text)}</div>
      <div class="row" style="margin-top:12px">
        <button type="button" class="btn small soft" data-dict-speak>${icon('volume')}朗读</button>
      </div>`;
  }
  body.querySelector('[data-dict-close]').addEventListener('click', closeDict);
  const sp = body.querySelector('[data-dict-speak]');
  if (sp && res) sp.addEventListener('click', () => speak((res.head || raw).replace(/-/g, ' '), sp));
}

async function handleLookup(raw) {
  const bd = showLoading(raw);
  try {
    const res = await lookupWord(raw);
    if (sheet !== bd) return;
    renderSheet(bd, raw, res);
  } catch (err) {
    if (sheet !== bd) return;
    bd.querySelector('.dict-body').innerHTML = `
      <div class="dict-head"><div class="dict-word">${esc(raw)}</div><button type="button" class="icon-btn" data-dict-close aria-label="关闭">${icon('x')}</button></div>
      <div class="small muted" style="margin-top:8px">词典加载失败，请联网打开一次页面后再试。</div>`;
    bd.querySelector('[data-dict-close]').addEventListener('click', closeDict);
  }
}

function onClick(e) {
  if (e.target.closest('.dict-backdrop')) return;
  if (e.target.closest('button, a, input, textarea, select, label, summary, [contenteditable]')) return;
  const scope = e.target.closest('[data-lookup]');
  if (!scope) return;
  const raw = wordFromClick(e);
  if (!raw) return;
  // caret node must belong to the lookup scope
  let node = null;
  if (document.caretRangeFromPoint) {
    const r = document.caretRangeFromPoint(e.clientX, e.clientY);
    if (r) node = r.startContainer;
  } else if (document.caretPositionFromPoint) {
    const p = document.caretPositionFromPoint(e.clientX, e.clientY);
    if (p) node = p.offsetNode;
  }
  if (!node || !scope.contains(node.nodeType === 3 ? node.parentElement : node)) return;
  e.preventDefault();
  e.stopPropagation();
  handleLookup(raw);
}

let inited = false;
export function initDictionary() {
  if (inited) return;
  inited = true;
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDict(); });
  window.addEventListener('hashchange', closeDict);
  setTimeout(preloadDict, 1000);
}
