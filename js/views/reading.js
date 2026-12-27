import { icon, esc, speak, toast } from '../ui.js';
import { getState, update, setReadingRead } from '../store.js';

function wordCount(paras) {
  return paras.reduce((acc, p) => acc + (p.en.match(/[A-Za-z][A-Za-z'-]*/g)?.length || 0), 0);
}

function readCount(data, unitId) {
  const st = getState();
  const unit = data.units.find((u) => u.id === unitId);
  return (unit?.reading?.paragraphs || []).filter((p) => st.readingRead[`${unitId}:${p.n}`]).length;
}

export function renderReading(root, ctx) {
  const data = window.COURSE_DATA;
  const selected = ctx.query.u && data.units.some((u) => u.id === ctx.query.u) ? ctx.query.u : data.units[0].id;
  const unit = data.units.find((u) => u.id === selected);
  const paras = unit.reading.paragraphs;
  const state = getState();
  let showZh = state.settings.showZh !== false;
  const readTotal = paras.length;
  const readDone = readCount(data, unit.id);

  const parasHtml = paras.map((p) => {
    const isRead = !!state.readingRead[`${unit.id}:${p.n}`];
    return `
      ${p.section ? `<div class="section-subhead">${esc(p.section)}</div>` : ''}
      <article class="card para-card" data-para="${p.n}">
        <div class="para-head">
          <span class="para-num">PARAGRAPH ${p.n}</span>
          <span class="badge plain">${p.en.match(/[A-Za-z][A-Za-z'-]*/g)?.length || 0} words</span>
        </div>
        <div class="para-en" data-lookup>${esc(p.en)}</div>
        <div class="para-zh ${showZh ? '' : 'hidden'}" data-lookup>${esc(p.zh)}</div>
        <div class="para-tools">
          <div class="row" style="gap:6px">
            <button type="button" class="icon-btn" data-action="speak" data-n="${p.n}" aria-label="朗读第 ${p.n} 段">${icon('volume')}</button>
            <a class="btn small ghost" href="#/translation?tab=a&u=${unit.id}&n=${p.n}">练翻译</a>
          </div>
          <button type="button" class="rate-pill ${isRead ? 'active known' : ''}" data-action="toggle-read" data-n="${p.n}">
            ${isRead ? '✓ 已读' : '标记已读'}
          </button>
        </div>
      </article>`;
  }).join('');

  root.innerHTML = `
    <div class="page-head">
      <div>
        <div class="eyebrow">Reading · 课文原文</div>
        <h1 class="page-title">课文精读</h1>
        <div class="subtitle">Unit 1–3 Reading 原文 · 英中逐段对照</div>
      </div>
    </div>
    <div class="chips">
      ${data.units.map((u) => {
        const done = readCount(data, u.id);
        const total = u.reading.paragraphs.length;
        return `<a class="chip ${u.id === unit.id ? 'active' : ''}" data-read-chip="${u.id}" href="#/reading?u=${u.id}">Unit ${u.number} · ${done}/${total}</a>`;
      }).join('')}
    </div>

    <section class="card">
      <div class="article-head">
        <div class="eyebrow">Unit ${unit.number} · ${esc(unit.title)}</div>
        <h2 class="article-title" data-lookup>${esc(unit.reading.title)}</h2>
        <div class="small muted">${paras.length} 段 · 约 ${wordCount(paras)} 词</div>
      </div>
      <div class="progress-line" style="margin-top:12px" data-read-wrap>
        <div class="progress ok"><i style="width:${Math.round(readDone / readTotal * 100)}%"></i></div>
        <span class="progress-num" data-read-num>${readDone}/${readTotal} 段已读</span>
      </div>
      <div class="row between" style="margin-top:12px">
        <button type="button" class="btn small soft" data-action="toggle-zh">${icon(showZh ? 'eyeOff' : 'eye')}<span>${showZh ? '隐藏中文译文' : '显示中文译文'}</span></button>
        <span class="small muted">点英文单词可查词</span>
      </div>
    </section>

    ${parasHtml}
  `;

  function updateReadProgress() {
    const done = readCount(data, unit.id);
    const bar = root.querySelector('[data-read-wrap] i');
    const num = root.querySelector('[data-read-num]');
    if (bar) bar.style.width = `${Math.round(done / readTotal * 100)}%`;
    if (num) num.textContent = `${done}/${readTotal} 段已读`;
    const chip = root.querySelector(`[data-read-chip="${unit.id}"]`);
    if (chip) chip.textContent = `Unit ${unit.number} · ${done}/${readTotal}`;
  }

  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;

    if (action === 'toggle-zh') {
      showZh = !showZh;
      update((s) => { s.settings.showZh = showZh; });
      root.querySelectorAll('.para-zh').forEach((el) => el.classList.toggle('hidden', !showZh));
      btn.innerHTML = `${icon(showZh ? 'eyeOff' : 'eye')}<span>${showZh ? '隐藏中文译文' : '显示中文译文'}</span>`;
      return;
    }

    if (action === 'speak') {
      const n = Number(btn.dataset.n);
      const p = paras.find((x) => x.n === n);
      if (p) speak(p.en, btn);
      return;
    }

    if (action === 'toggle-read') {
      const n = Number(btn.dataset.n);
      const nowRead = !getState().readingRead[`${unit.id}:${n}`];
      setReadingRead(unit.id, n, nowRead);
      btn.classList.toggle('active', nowRead);
      btn.classList.toggle('known', nowRead);
      btn.textContent = nowRead ? '✓ 已读' : '标记已读';
      updateReadProgress();
      if (nowRead) toast(`第 ${n} 段已标记为已读`);
    }
  });
}
