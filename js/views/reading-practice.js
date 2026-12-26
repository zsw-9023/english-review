import { icon, esc, practiceTabs, toast } from '../ui.js';
import { getState, setReadingResult } from '../store.js';

function parseOptions(q) {
  return (q.options || []).map((o, i) => {
    if (typeof o === 'string') {
      const m = o.match(/^([A-F])[\.、\)]\s*(.*)$/);
      return m ? { label: m[1], text: m[2] } : { label: 'ABCDEF'[i] || String(i + 1), text: o };
    }
    return { label: o.label || 'ABCDEF'[i], text: o.text || '' };
  });
}

export function renderReadingPractice(root, ctx) {
  const data = window.COURSE_DATA;
  const sets = data.readingPractice?.sets || [];

  if (!sets.length) {
    root.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">Part III · Reading · 30 分</div>
          <h1 class="page-title">阅读</h1>
          <div class="subtitle">3 篇课外文章 · 六级难度 · 15 题 × 2 分</div>
        </div>
      </div>
      ${practiceTabs('reading')}
      <div class="card empty">
        <div class="big-icon">${icon('list')}</div>
        <div class="section-title">阅读练习还没添加</div>
        <p class="small" style="max-width:340px;line-height:1.7">
          考试阅读来自课外，难度约六级。可以把六级真题或模拟题（文章 + 5 道选择题 + 答案解析）发给我，导入后这里会出现计时练习和自动判分。
        </p>
      </div>
      <section class="card soft">
        <div class="section-title" style="margin-bottom:8px">建议准备</div>
        <div class="list">
          <div class="kv"><span>题材</span><span class="muted">科技、社会、健康、教育、经济</span></div>
          <div class="kv"><span>题量</span><span class="muted">每次 1 篇 5 题，模拟考试节奏</span></div>
          <div class="kv"><span>难度</span><span class="muted">CET-6 仔细阅读 / 长篇阅读</span></div>
        </div>
      </section>
    `;
    return;
  }

  const activeId = ctx.query.set;
  const active = sets.find((s) => s.id === activeId);

  if (!active) {
    root.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">Part III · Reading · 30 分</div>
          <h1 class="page-title">阅读</h1>
          <div class="subtitle">课外六级难度 · 共 ${sets.length} 篇</div>
        </div>
      </div>
      ${practiceTabs('reading')}
      <div class="stack">
        ${sets.map((s) => {
          const st = getState().readingPractice?.[s.id];
          return `<a class="card" href="#/practice/reading?set=${encodeURIComponent(s.id)}" style="text-decoration:none">
            <div class="row between" style="align-items:flex-start">
              <div class="grow">
                <div class="eyebrow">${esc(s.source || 'Reading Practice')}</div>
                <div class="list-title" style="margin-top:3px">${esc(s.title || s.id)}</div>
                <div class="list-sub">${(s.questions || []).length} 题</div>
              </div>
              <div class="row" style="gap:6px">
                ${st ? `<span class="badge ok">${st.score}/${st.total}</span>` : ''}
                <span class="arrow">${icon('chevronRight')}</span>
              </div>
            </div>
          </a>`;
        }).join('')}
      </div>
    `;
    return;
  }

  const questions = active.questions || [];
  const answers = {};
  let submitted = false;
  let result = null;

  root.innerHTML = `
    <div class="page-head">
      <div>
        <div class="row" style="gap:8px">
          <a class="btn small ghost" href="#/practice/reading">← 返回</a>
          <span class="eyebrow">${esc(active.source || 'Reading Practice')}</span>
        </div>
        <h1 class="page-title">${esc(active.title || active.id)}</h1>
      </div>
    </div>
    <article class="card">
      <div class="prose-en" style="white-space:pre-wrap">${esc(active.passage || '')}</div>
    </article>
    <div id="rp-stage" class="stack"></div>
  `;
  const stage = root.querySelector('#rp-stage');

  function paint() {
    let html = '';
    if (submitted && result) {
      const score = Object.values(result).filter(Boolean).length;
      html += `<div class="card" style="background:var(--primary-weak);border-color:transparent;box-shadow:none">
        <div class="row between">
          <div><div class="small muted">本次得分</div><div class="score-hero"><b>${score}</b><span class="muted">/ ${questions.length}</span></div></div>
          <button type="button" class="btn small soft" data-action="retry">再做一次</button>
        </div>
      </div>`;
    }
    html += questions.map((q, i) => {
      const opts = parseOptions(q);
      return `<div class="card q-card" data-idx="${i}">
        <div class="q-meta"><span class="small muted">第 ${i + 1} 题</span><span class="badge plain" data-q-badge>未做</span></div>
        <div class="q-text">${esc(q.prompt || q.question || '')}</div>
        <div class="options">
          ${opts.map((o) => `<button type="button" class="option" data-opt="${esc(o.label)}"><span class="opt-label">${esc(o.label)}</span><span class="opt-text">${esc(o.text)}</span></button>`).join('')}
        </div>
        <div class="answer-slot"></div>
      </div>`;
    }).join('');
    if (!submitted) {
      html += `<button type="button" class="btn primary block sticky-actions" data-action="submit">交卷（${Object.keys(answers).length}/${questions.length} 题已答）</button>`;
    }
    stage.innerHTML = html;

    if (submitted && result) {
      stage.querySelectorAll('.q-card').forEach((card) => {
        const i = Number(card.dataset.idx);
        const q = questions[i];
        const val = answers[i];
        const ok = result[i];
        const ans = String(q.answer || '').trim();
        const badge = card.querySelector('[data-q-badge]');
        badge.className = `badge ${ok ? 'ok' : 'danger'}`;
        badge.textContent = ok ? '正确' : '错误';
        card.querySelectorAll('.option').forEach((b) => {
          b.disabled = true;
          const opts = parseOptions(q);
          const correctOpt = opts.find((o) => o.label.toUpperCase() === ans.toUpperCase());
          if (correctOpt && b.dataset.opt === correctOpt.label) b.classList.add('correct');
          else if (b.dataset.opt === val && !ok) b.classList.add('wrong');
        });
        card.querySelector('.answer-slot').innerHTML = `
          <div class="answer-box ${ok ? 'ok' : 'bad'}">
            <span>${ok ? '✓' : '✗'}</span>
            <div>正确答案：<strong>${esc(ans)}</strong>${q.explanation ? `<br><span class="small">${esc(q.explanation)}</span>` : ''}</div>
          </div>`;
      });
    } else {
      stage.querySelectorAll('.q-card').forEach((card) => {
        const val = answers[Number(card.dataset.idx)];
        if (val) card.querySelector(`[data-opt="${CSS.escape(val)}"]`)?.classList.add('selected');
      });
    }
  }

  paint();

  stage.addEventListener('click', (e) => {
    if (submitted) {
      if (e.target.closest('[data-action="retry"]')) {
        submitted = false; result = null;
        Object.keys(answers).forEach((k) => delete answers[k]);
        paint();
      }
      return;
    }
    const opt = e.target.closest('[data-opt]');
    if (opt) {
      const card = opt.closest('.q-card');
      const idx = Number(card.dataset.idx);
      answers[idx] = opt.dataset.opt;
      card.querySelectorAll('[data-opt]').forEach((b) => b.classList.toggle('selected', b === opt));
      const btn = stage.querySelector('[data-action="submit"]');
      if (btn) btn.textContent = `交卷（${Object.keys(answers).length}/${questions.length} 题已答）`;
      return;
    }
    if (e.target.closest('[data-action="submit"]')) {
      const missing = questions.length - Object.keys(answers).length;
      if (missing > 0) { toast(`还有 ${missing} 题未作答`); return; }
      result = {};
      let score = 0;
      questions.forEach((q, i) => {
        const ok = String(answers[i]).toUpperCase() === String(q.answer || '').trim().toUpperCase();
        result[i] = ok;
        if (ok) score += 1;
      });
      setReadingResult(active.id, score, questions.length);
      submitted = true;
      paint();
      toast(`得分 ${score}/${questions.length}`);
    }
  });
}
