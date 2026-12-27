import { icon, esc, toast } from '../ui.js';
import { getState, setTransA, setTransB } from '../store.js';

const GRADE_LABEL = { known: '掌握', fuzzy: '模糊', unknown: '不会' };
const GRADE_BADGE = { known: 'ok', fuzzy: 'accent', unknown: 'danger' };

function gradeRow(grade) {
  const opts = [['known', '掌握'], ['fuzzy', '模糊'], ['unknown', '不会']];
  return `<div class="rate">
    ${opts.map(([g, label]) => `<button type="button" class="rate-pill ${grade === g ? 'active ' + g : ''}" data-grade="${g}">${label}</button>`).join('')}
  </div>`;
}

function enWordCount(text) {
  return (String(text || '').match(/[A-Za-z][A-Za-z'-]*/g) || []).length;
}

export function renderTranslation(root, ctx) {
  const data = window.COURSE_DATA;
  const tab = ctx.query.tab === 'b' ? 'b' : 'a';
  const selected = ctx.query.u && data.units.some((u) => u.id === ctx.query.u) ? ctx.query.u : data.units[0].id;
  const focusN = ctx.query.n ? Number(ctx.query.n) : null;
  const state = getState();

  const unit = data.units.find((u) => u.id === selected);

  const tabsHtml = `
    <div class="segmented" role="tablist">
      <a href="#/translation?tab=a&u=${selected}" style="text-align:center;text-decoration:none;display:block;padding:8px 6px;border-radius:11px;font-size:13px;font-weight:650;${tab === 'a' ? 'background:var(--surface);color:var(--text);box-shadow:0 2px 8px rgba(0,0,0,.07);' : 'color:var(--muted);'}">英译中 · Part A</a>
      <a href="#/translation?tab=b&u=${selected}" style="text-align:center;text-decoration:none;display:block;padding:8px 6px;border-radius:11px;font-size:13px;font-weight:650;${tab === 'b' ? 'background:var(--surface);color:var(--text);box-shadow:0 2px 8px rgba(0,0,0,.07);' : 'color:var(--muted);'}">中译英 · Part B</a>
    </div>`;

  const chipsHtml = `
    <div class="chips">
      ${data.units.map((u) => {
        if (tab === 'a') {
          const total = u.reading.paragraphs.length;
          const known = u.reading.paragraphs.filter((p) => state.transA[`${u.id}:${p.n}`]?.grade === 'known').length;
          return `<a class="chip ${u.id === selected ? 'active' : ''}" data-ta-chip="${u.id}" href="#/translation?tab=a&u=${u.id}">Unit ${u.number} · ${known}/${total}</a>`;
        }
        const g = state.transB[u.id]?.grade;
        return `<a class="chip ${u.id === selected ? 'active' : ''}" data-tb-chip="${u.id}" href="#/translation?tab=b&u=${u.id}">Unit ${u.number}${g ? ' · ' + GRADE_LABEL[g] : ''}</a>`;
      }).join('')}
    </div>`;

  if (tab === 'a') {
    const paras = unit.reading.paragraphs;
    const total = paras.length;
    const known = paras.filter((p) => state.transA[`${unit.id}:${p.n}`]?.grade === 'known').length;
    const graded = paras.filter((p) => state.transA[`${unit.id}:${p.n}`]?.grade).length;

    const cards = paras.map((p) => {
      const rec = state.transA[`${unit.id}:${p.n}`] || { grade: '', draft: '' };
      return `
        <article class="card q-card" data-n="${p.n}" data-focus="${p.n}" style="${focusN === p.n ? 'border-color:var(--accent);box-shadow:0 0 0 2px var(--accent-weak);' : ''}">
          <div class="q-meta">
            <span class="small muted">Paragraph ${p.n}</span>
            ${rec.grade
              ? `<span class="badge ${GRADE_BADGE[rec.grade]}" data-grade-badge>${GRADE_LABEL[rec.grade]}</span>`
              : '<span class="badge plain" data-grade-badge>未自评</span>'}
          </div>
          <div class="para-en" data-lookup>${esc(p.en)}</div>
          <div class="row wrap" style="gap:8px">
            <button type="button" class="btn small soft" data-action="toggle-draft">${icon('pen')}写译文</button>
            <button type="button" class="btn small" data-action="reveal">${icon('eye')}显示参考译文</button>
          </div>
          <div class="draft-wrap ${rec.draft ? '' : 'hidden'}" data-draft-wrap>
            <div class="field-label">我的译文（自动保存）</div>
            <textarea class="textarea" data-draft placeholder="在这里写下你的中文译文，再对照参考答案">${esc(rec.draft || '')}</textarea>
          </div>
          <div class="reveal-box hidden" data-reveal>
            <div class="field-label" style="margin-bottom:4px">参考译文</div>
            <div data-lookup>${esc(p.zh)}</div>
          </div>
          <div class="row between wrap" style="gap:8px">
            <span class="small muted">对照后自评</span>
            ${gradeRow(rec.grade)}
          </div>
        </article>`;
    }).join('');

    root.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">Part IV-A · 10 分</div>
          <h1 class="page-title">英译中</h1>
          <div class="subtitle">课文原文段落 · 先自己译，再对照参考译文</div>
        </div>
      </div>
      ${tabsHtml}
      ${chipsHtml}
      <section class="card">
        <div class="section-title">
          <span>Unit ${unit.number} · ${esc(unit.title)}</span>
          <span class="badge">掌握 ${known}/${total}</span>
        </div>
        <div class="progress-line" style="margin-top:10px">
          <div class="progress ok"><i style="width:${Math.round(known / total * 100)}%"></i></div>
          <span class="progress-num">已练 ${graded}/${total}</span>
        </div>
        <div class="small muted" style="margin-top:8px">提示：可以口译或手写，再点“显示参考译文”核对，最后用“掌握 / 模糊 / 不会”标记。</div>
      </section>
      ${cards}
    `;

    root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (btn) {
        const card = btn.closest('[data-n]');
        const n = Number(card.dataset.n);
        if (btn.dataset.action === 'reveal') {
          const box = card.querySelector('[data-reveal]');
          const hidden = box.classList.toggle('hidden');
          btn.innerHTML = `${icon(hidden ? 'eye' : 'eyeOff')}${hidden ? '显示参考译文' : '隐藏参考译文'}`;
        } else if (btn.dataset.action === 'toggle-draft') {
          const wrap = card.querySelector('[data-draft-wrap]');
          const hidden = wrap.classList.toggle('hidden');
          if (!hidden) {
            const ta = wrap.querySelector('textarea');
            ta.focus();
          }
          btn.innerHTML = `${icon('pen')}${hidden ? '写译文' : '收起译文'}`;
        }
        return;
      }
      const pill = e.target.closest('[data-grade]');
      if (pill) {
        const card = pill.closest('[data-n]');
        const n = Number(card.dataset.n);
        const g = pill.dataset.grade;
        const prevGrade = getState().transA[`${unit.id}:${n}`]?.grade;
        const finalGrade = prevGrade === g ? '' : g;
        setTransA(unit.id, n, { grade: finalGrade });
        card.querySelectorAll('[data-grade]').forEach((b) => {
          b.classList.remove('active', 'known', 'fuzzy', 'unknown');
          if (b.dataset.grade === finalGrade) b.classList.add('active', finalGrade);
        });
        const badge = card.querySelector('[data-grade-badge]');
        if (badge) {
          badge.className = `badge ${finalGrade ? GRADE_BADGE[finalGrade] : 'plain'}`;
          badge.textContent = finalGrade ? GRADE_LABEL[finalGrade] : '未自评';
        }
        // update top summary
        const fresh = getState();
        const knownN = paras.filter((p) => fresh.transA[`${unit.id}:${p.n}`]?.grade === 'known').length;
        const gradedN = paras.filter((p) => fresh.transA[`${unit.id}:${p.n}`]?.grade).length;
        const bar = root.querySelector('.progress-line .progress i');
        const num = root.querySelector('.progress-num');
        const badgeTop = root.querySelector('.section-title .badge');
        if (bar) bar.style.width = `${Math.round(knownN / total * 100)}%`;
        if (num) num.textContent = `已练 ${gradedN}/${total}`;
        if (badgeTop) badgeTop.textContent = `掌握 ${knownN}/${total}`;
        const chip = root.querySelector(`[data-ta-chip="${unit.id}"]`);
        if (chip) chip.textContent = `Unit ${unit.number} · ${knownN}/${total}`;
        if (finalGrade) toast(finalGrade === 'known' ? '已标记掌握' : '已加入错题本');
      }
    });

    root.addEventListener('input', (e) => {
      const ta = e.target;
      if (!ta.matches('[data-draft]')) return;
      const card = ta.closest('[data-n]');
      const n = Number(card.dataset.n);
      setTransA(unit.id, n, { draft: ta.value });
    });

  } else {
    const rec = state.transB[unit.id] || { grade: '', draft: '' };
    const total = data.units.length;
    const known = data.units.filter((u) => state.transB[u.id]?.grade === 'known').length;

    root.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">Part IV-B · 10 分</div>
          <h1 class="page-title">中译英</h1>
          <div class="subtitle">Unit Test Translation · 段落翻译</div>
        </div>
      </div>
      ${tabsHtml}
      ${chipsHtml}
      <section class="card">
        <div class="section-title">
          <span>全部单元</span>
          <span class="badge">掌握 ${known}/${total}</span>
        </div>
        <div class="progress-line" style="margin-top:10px">
          <div class="progress ok"><i style="width:${Math.round(known / total * 100)}%"></i></div>
          <span class="progress-num">${known}/${total}</span>
        </div>
      </section>
      <article class="card q-card" data-unit="${unit.id}">
        <div class="q-meta">
          <span class="eyebrow">Unit ${unit.number} · Unit Test Translation</span>
          <span class="badge ${rec.grade ? GRADE_BADGE[rec.grade] : 'plain'}" data-grade-badge>${rec.grade ? GRADE_LABEL[rec.grade] : '未自评'}</span>
        </div>
        <div class="q-text" data-lookup>${esc(unit.translation.instruction || 'Translate the following paragraph into English.')}</div>
        <div class="reveal-box" style="border-style:solid;background:var(--surface)">
          <div class="field-label" style="margin-bottom:4px">题目（中文）</div>
          <div style="font-size:15px;line-height:1.8" data-lookup>${esc(unit.translation.zh)}</div>
        </div>
        <div>
          <div class="row between" style="margin-bottom:6px">
            <span class="field-label" style="margin:0">我的译文（自动保存）</span>
            <span class="counter" data-counter>${enWordCount(rec.draft)} words</span>
          </div>
          <textarea class="textarea" style="min-height:170px" data-draft placeholder="在这里写下你的英文译文…">${esc(rec.draft || '')}</textarea>
        </div>
        <div class="row wrap" style="gap:8px">
          <button type="button" class="btn small" data-action="reveal">${icon('eye')}显示参考答案</button>
        </div>
        <div class="reveal-box hidden" data-reveal>
          <div class="field-label" style="margin-bottom:4px">参考答案</div>
          <div class="prose-en" data-lookup>${esc(unit.translation.en)}</div>
        </div>
        <div class="row between wrap" style="gap:8px">
          <span class="small muted">对照后自评</span>
          ${gradeRow(rec.grade)}
        </div>
      </article>
      <div class="center small muted" style="padding:0 12px">对照参考答案时重点关注：术语是否准确、句式是否完整、时态与衔接是否自然。</div>
    `;

    const card = root.querySelector('[data-unit]');
    const ta = card.querySelector('[data-draft]');
    const counter = card.querySelector('[data-counter]');
    ta.addEventListener('input', () => {
      setTransB(unit.id, { draft: ta.value });
      counter.textContent = `${enWordCount(ta.value)} words`;
    });

    root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action="reveal"]');
      if (btn) {
        const box = card.querySelector('[data-reveal]');
        const hidden = box.classList.toggle('hidden');
        btn.innerHTML = `${icon(hidden ? 'eye' : 'eyeOff')}${hidden ? '显示参考答案' : '隐藏参考答案'}`;
        return;
      }
      const pill = e.target.closest('[data-grade]');
      if (pill) {
        const g = pill.dataset.grade;
        const current = getState().transB[unit.id]?.grade === g ? '' : g;
        setTransB(unit.id, { grade: current });
        card.querySelectorAll('[data-grade]').forEach((b) => {
          b.classList.remove('active', 'known', 'fuzzy', 'unknown');
          if (b.dataset.grade === current) b.classList.add('active', current);
        });
        const badge = card.querySelector('[data-grade-badge]');
        if (badge) {
          badge.className = `badge ${current ? GRADE_BADGE[current] : 'plain'}`;
          badge.textContent = current ? GRADE_LABEL[current] : '未自评';
        }
        const fresh = getState();
        const knownN = data.units.filter((u) => fresh.transB[u.id]?.grade === 'known').length;
        const topBadge = root.querySelector('.section-title .badge');
        const bar = root.querySelector('.progress-line .progress i');
        const num = root.querySelector('.section-title + .progress-line .progress-num');
        if (topBadge) topBadge.textContent = `掌握 ${knownN}/${total}`;
        if (bar) bar.style.width = `${Math.round(knownN / total * 100)}%`;
        if (num) num.textContent = `${knownN}/${total}`;
        const chip = root.querySelector(`[data-tb-chip="${unit.id}"]`);
        if (chip) chip.textContent = `Unit ${unit.number}${current ? ' · ' + GRADE_LABEL[current] : ''}`;
        if (current) toast(current === 'known' ? '已标记掌握' : '已加入错题本');
      }
    });
  }
}
