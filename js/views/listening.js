import { icon, esc, practiceTabs, toast } from '../ui.js';
import { getState, setListeningResult } from '../store.js';

function norm(s) {
  return String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.,!?;:'"()]/g, '');
}

function parseOptions(q) {
  return (q.options || []).map((o, i) => {
    if (typeof o === 'string') {
      const m = o.match(/^([A-F])[\.、\)]\s*(.*)$/);
      return m ? { label: m[1], text: m[2] } : { label: 'ABCDEF'[i] || String(i + 1), text: o };
    }
    return { label: o.label || 'ABCDEF'[i], text: o.text || '' };
  });
}

function checkQuestion(q, value) {
  const type = q.type || 'choice';
  if (type === 'tf') {
    const ans = q.answer === true || /^(true|t|正确|对|yes|y|1)$/i.test(String(q.answer));
    return value === (ans ? 'T' : 'F');
  }
  if (type === 'fill') {
    const blanks = (q.prompt || '').split(/_{2,}/).length - 1 || 1;
    const raw = q.answers ?? q.answer ?? [];
    const vals = Array.isArray(value) ? value : [value];
    let perBlank;
    if (!Array.isArray(raw)) perBlank = [[raw]];
    else if (raw.some((x) => Array.isArray(x))) perBlank = raw;
    else perBlank = raw.map((x) => [x]);
    for (let i = 0; i < blanks; i++) {
      const alts = (perBlank[i] ?? perBlank[0] ?? []).map(norm);
      if (!alts.includes(norm(vals[i] || ''))) return false;
    }
    return true;
  }
  // choice
  const opts = parseOptions(q);
  const chosen = opts.find((o) => o.label === value);
  if (!chosen) return false;
  const ans = String(q.answer ?? '').trim();
  if (ans.toUpperCase() === chosen.label.toUpperCase()) return true;
  return norm(chosen.text) === norm(ans.replace(/^[A-F][\.、\)]\s*/, ''));
}

function setStats(set) {
  const st = getState().listening?.[set.id];
  return st ? { score: st.score, total: st.total } : null;
}

function renderPending(root) {
  root.innerHTML = `
    <div class="page-head">
      <div>
        <div class="eyebrow">Part I · Listening · 20 分</div>
        <h1 class="page-title">听力</h1>
        <div class="subtitle">《新一代大学英语（发展篇）视听说教程1》Unit 1–4</div>
      </div>
    </div>
    ${practiceTabs('listening')}
    <div class="card empty">
      <div class="big-icon">${icon('headphones')}</div>
      <div class="section-title">听力素材还没导入</div>
      <p class="small" style="max-width:340px;line-height:1.7">
        需要从 U 校园 / 教材扒出 Unit 1–4 的 <b>Listening and Speaking</b> 与 <b>Viewing and Speaking</b>：
        音频、题目、答案和原文。导入后这里会自动出现音频播放和练习。
      </p>
    </div>
    <section class="card soft">
      <div class="section-title" style="margin-bottom:8px">导入后支持</div>
      <div class="list">
        <div class="kv"><span>音频播放</span><span class="badge plain">倍速 0.8× / 1.0× / 1.2×</span></div>
        <div class="kv"><span>选择题 / 判断题 / 填空题</span><span class="badge plain">自动判分</span></div>
        <div class="kv"><span>听力原文</span><span class="badge plain">交卷后可查看</span></div>
        <div class="kv"><span>离线缓存</span><span class="badge plain">播放一次后可用</span></div>
      </div>
    </section>
  `;
}

export function renderListening(root, ctx) {
  const data = window.COURSE_DATA;
  const sets = data.listening?.sets || [];
  if (!sets.length) { renderPending(root); return; }

  const activeId = ctx.query.set;
  const active = sets.find((s) => s.id === activeId);

  if (!active) {
    const units = [...new Set(sets.map((s) => s.unit))].sort((a, b) => a - b);
    const filterUnit = ctx.query.u ? Number(ctx.query.u) : null;
    const shown = filterUnit ? sets.filter((s) => s.unit === filterUnit) : sets;
    root.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">Part I · Listening · 20 分</div>
          <h1 class="page-title">听力</h1>
          <div class="subtitle">《新一代大学英语（发展篇）视听说教程1》Unit 1–4 · 共 ${sets.length} 组</div>
        </div>
      </div>
      ${practiceTabs('listening')}
      <div class="chips">
        <a class="chip ${!filterUnit ? 'active' : ''}" href="#/practice/listening">全部</a>
        ${units.map((u) => `<a class="chip ${filterUnit === u ? 'active' : ''}" href="#/practice/listening?u=${u}">Unit ${u}</a>`).join('')}
      </div>
      <div class="stack">
        ${shown.map((s) => {
          const st = setStats(s);
          return `
            <a class="card" href="#/practice/listening?set=${encodeURIComponent(s.id)}" style="text-decoration:none">
              <div class="row between" style="align-items:flex-start">
                <div class="grow">
                  <div class="eyebrow">Unit ${esc(s.unit)} · ${esc(s.section || s.book || '')}</div>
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

  // Detail / practice for one set
  const questions = active.questions || [];
  const answers = {}; // qid -> value (choice: label, tf: 'T'/'F', fill: [..])
  let submitted = false;
  let result = null; // qid -> boolean

  root.innerHTML = `
    <div class="page-head">
      <div>
        <div class="row" style="gap:8px">
          <a class="btn small ghost" href="#/practice/listening?u=${active.unit}">← 返回</a>
          <span class="eyebrow">Unit ${esc(active.unit)} · ${esc(active.section || 'Listening')}</span>
        </div>
        <h1 class="page-title">${esc(active.title || active.id)}</h1>
      </div>
    </div>
    <section class="card">
      ${active.audio
        ? `<audio id="audio" controls preload="metadata" src="${esc(active.audio)}" style="width:100%"></audio>
           <div class="row wrap" style="margin-top:10px;gap:6px">
             <span class="small muted">倍速</span>
             ${[0.8, 1.0, 1.2].map((r) => `<button type="button" class="chip ${r === 1 ? 'active' : ''}" data-rate="${r}">${r.toFixed(1)}×</button>`).join('')}
             ${active.audioNote ? `<span class="small muted">${esc(active.audioNote)}</span>` : ''}
           </div>`
        : '<div class="small muted">该组没有音频文件（纯文本练习）</div>'}
    </section>
    <div id="listen-stage" class="stack"></div>
  `;

  const audio = root.querySelector('#audio');
  root.querySelectorAll('[data-rate]').forEach((b) => {
    b.addEventListener('click', () => {
      if (!audio) return;
      audio.playbackRate = Number(b.dataset.rate);
      root.querySelectorAll('[data-rate]').forEach((x) => x.classList.toggle('active', x === b));
    });
  });

  const stage = root.querySelector('#listen-stage');

  function questionHtml(q, idx) {
    const id = q.id || `q${idx + 1}`;
    const type = q.type || 'choice';
    let body = '';
    if (type === 'fill') {
      const parts = String(q.prompt || '').split(/_{2,}/);
      body = `<div class="q-text">${parts.map((p, i) => `${esc(p)}${i < parts.length - 1 ? `<input class="input" style="display:inline-block;width:${Math.max(90, Math.min(180, 40 + (q.answers?.[i] || q.answer || '').toString().length * 12))}px;min-height:36px;padding:4px 8px;margin:0 4px;font-size:15px" data-fill="${i}" ${submitted ? 'disabled' : ''}>` : ''}`).join('')}</div>`;
    } else {
      const opts = type === 'tf'
        ? [{ label: 'T', text: 'True / 正确' }, { label: 'F', text: 'False / 错误' }]
        : parseOptions(q);
      body = `<div class="q-text">${esc(q.prompt || q.question || '')}</div>
        <div class="options">
          ${opts.map((o) => `<button type="button" class="option" data-opt="${esc(o.label)}" ${submitted ? 'disabled' : ''}>
            <span class="opt-label">${esc(o.label)}</span><span class="opt-text">${esc(o.text)}</span>
          </button>`).join('')}
        </div>`;
    }
    return `<div class="card q-card" data-qid="${esc(id)}" data-type="${esc(type)}" data-idx="${idx}">
      <div class="q-meta"><span class="small muted">第 ${idx + 1} 题 · ${{ choice: '选择', tf: '判断', fill: '填空' }[type] || '选择'}</span><span class="badge plain" data-q-badge>未做</span></div>
      ${body}
      <div class="answer-slot"></div>
    </div>`;
  }

  function correctTextFor(q) {
    const type = q.type || 'choice';
    if (type === 'tf') {
      const ans = q.answer === true || /^(true|t|正确|对|yes|y|1)$/i.test(String(q.answer));
      return ans ? 'T / 正确' : 'F / 错误';
    }
    if (type === 'fill') {
      let accepted = q.answers || q.answer || [];
      if (!Array.isArray(accepted)) accepted = [accepted];
      return accepted.map((a) => Array.isArray(a) ? a.join(' / ') : a).join('　｜　');
    }
    const opts = parseOptions(q);
    const ans = String(q.answer ?? '');
    const o = opts.find((x) => x.label === ans) || opts.find((x) => norm(x.text) === norm(ans.replace(/^[A-F][\.、\)]\s*/, '')));
    return o ? `${o.label}. ${o.text}` : ans;
  }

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
      const id = q.id || `q${i + 1}`;
      // re-render with chosen states via post-processing below
      let h = questionHtml(q, i);
      return h;
    }).join('');
    html += `<div class="stack">
      ${submitted ? `
        <details class="card fold"><summary>查看听力原文</summary><div class="small" style="margin-top:10px;line-height:1.8;white-space:pre-wrap">${esc(active.transcript || '（暂无原文）')}</div></details>` : `
        <button type="button" class="btn primary block sticky-actions" data-action="submit">交卷（${Object.keys(answers).length}/${questions.length} 题已答）</button>`}
    </div>`;
    stage.innerHTML = html;

    // Restore selected / filled answers
    stage.querySelectorAll('.q-card').forEach((card) => {
      const qid = card.dataset.qid;
      const type = card.dataset.type;
      const val = answers[qid];
      if (type === 'fill') {
        (Array.isArray(val) ? val : []).forEach((v, i) => {
          const inp = card.querySelector(`[data-fill="${i}"]`);
          if (inp) inp.value = v;
        });
      } else if (val) {
        card.querySelector(`[data-opt="${CSS.escape(val)}"]`)?.classList.add('selected');
      }
      if (submitted && result) {
        const ok = result[qid];
        const badge = card.querySelector('[data-q-badge]');
        badge.className = `badge ${ok ? 'ok' : 'danger'}`;
        badge.textContent = ok ? '正确' : '错误';
        card.querySelectorAll('.option').forEach((b) => {
          b.classList.add('option');
          const q = questions[Number(card.dataset.idx)];
          if (checkQuestion(q, b.dataset.opt)) b.classList.add('correct');
          if (b.dataset.opt === val && !ok) b.classList.add('wrong');
          b.disabled = true;
        });
        card.querySelectorAll('input').forEach((inp) => { inp.disabled = true; });
        card.querySelector('.answer-slot').innerHTML = ok
          ? `<div class="answer-box ok"><span>✓</span><div>回答正确</div></div>`
          : `<div class="answer-box bad"><span>✗</span><div>正确答案：<strong>${esc(correctTextFor(questions[Number(card.dataset.idx)]))}</strong></div></div>`;
      }
    });
  }

  function fillValue(card, q) {
    const inputs = [...card.querySelectorAll('[data-fill]')];
    if (inputs.length) return inputs.map((i) => i.value);
    return answers[card.dataset.qid] || '';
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
      const qid = card.dataset.qid;
      answers[qid] = opt.dataset.opt;
      card.querySelectorAll('[data-opt]').forEach((b) => b.classList.toggle('selected', b === opt));
      // update submit count
      const btn = stage.querySelector('[data-action="submit"]');
      if (btn) btn.textContent = `交卷（${Object.keys(answers).filter((k) => {
        const v = answers[k];
        return Array.isArray(v) ? v.some((x) => x.trim()) : !!v;
      }).length}/${questions.length} 题已答）`;
      return;
    }
    const submitBtn = e.target.closest('[data-action="submit"]');
    if (submitBtn) {
      // gather fill values
      stage.querySelectorAll('.q-card[data-type="fill"]').forEach((card) => {
        const q = questions[Number(card.dataset.idx)];
        answers[card.dataset.qid] = fillValue(card, q);
      });
      const missing = questions.filter((q, i) => {
        const id = q.id || `q${i + 1}`;
        const v = answers[id];
        return Array.isArray(v) ? !v.length || v.some((x) => !String(x).trim()) : !v;
      }).length;
      if (missing > 0) { toast(`还有 ${missing} 题未作答`); return; }
      result = {};
      let score = 0;
      questions.forEach((q, i) => {
        const id = q.id || `q${i + 1}`;
        const ok = checkQuestion(q, answers[id]);
        result[id] = ok;
        if (ok) score += 1;
      });
      setListeningResult(active.id, score, questions.length);
      submitted = true;
      paint();
      toast(`得分 ${score}/${questions.length}`);
    }
  });

  stage.addEventListener('input', (e) => {
    if (!e.target.matches('[data-fill]')) return;
    const card = e.target.closest('.q-card');
    const q = questions[Number(card.dataset.idx)];
    answers[card.dataset.qid] = fillValue(card, q);
  });
}
