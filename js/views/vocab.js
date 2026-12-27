import { icon, esc, richText, practiceTabs, toast } from '../ui.js';
import { getState, recordWp, computeStats } from '../store.js';

const KIND_LABEL = { choice: '选择填空', replace: '同义替换', form: '适当形式填空' };

function norm(s) {
  return String(s || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.。]+$/, '');
}

function qTextHtml(text) {
  return richText(text).replace(/_{3,}/g, '<span class="blank-inline"></span>');
}

function unitProgress(data, unitId) {
  const st = getState();
  const unit = data.units.find((u) => u.id === unitId);
  const qs = unit?.wordsAndPhrases?.questions || [];
  return { done: qs.filter((q) => st.wp[`${unitId}:${q.n}`]?.last === 'correct').length, total: qs.length };
}

function optionHtml(q, o) {
  return `<button type="button" class="option" data-label="${esc(o.label)}">
    <span class="opt-label">${esc(o.label)}</span>
    <span class="opt-text">${esc(o.text)}</span>
  </button>`;
}

function questionHtml(unit, q, data) {
  const st = getState();
  const prev = st.wp[`${unit.id}:${q.n}`];
  const kind = unit.wordsAndPhrases.kind;
  const isChoice = kind === 'choice' || kind === 'replace';
  const statusBadge = prev
    ? (prev.last === 'correct' ? '<span class="badge ok" data-status>已掌握</span>' : '<span class="badge danger" data-status>上次答错</span>')
    : '<span class="badge plain" data-status>未做</span>';
  return `
    <div class="card q-card" data-q="${q.n}" data-kind="${kind}" data-focus="${q.n}">
      <div class="q-meta">
        <span class="small muted">第 ${q.n} 题</span>
        ${statusBadge}
      </div>
      <div class="q-text" data-lookup>${qTextHtml(q.text)}</div>
      ${isChoice
        ? `<div class="options">${q.options.map((o) => optionHtml(q, o)).join('')}</div>`
        : `<div class="q-input-row">
             <input class="input" type="text" data-answer-input placeholder="输入单词或短语（注意词形变化）" autocomplete="off" autocapitalize="off" spellcheck="false">
             <button type="button" class="btn primary" data-action="check-form">提交</button>
           </div>
           <div><button type="button" class="btn ghost small" data-action="reveal-form">不会，看答案</button></div>`}
      <div class="answer-slot"></div>
    </div>`;
}

function unitSectionHtml(unit, data) {
  const wp = unit.wordsAndPhrases;
  const p = unitProgress(data, unit.id);
  const pctVal = p.total ? Math.round(p.done / p.total * 100) : 0;
  return `
    <section class="unit-block" data-unit="${unit.id}">
      <div class="unit-head">
        <div class="unit-head-top">
          <div>
            <div class="eyebrow">Unit ${unit.number} · Words and phrases</div>
            <div class="unit-title">${esc(unit.title)}</div>
          </div>
          <span class="badge">${KIND_LABEL[wp.kind] || '练习'}</span>
        </div>
        <div class="progress-line" data-wp-bar="${unit.id}">
          <div class="progress"><i style="width:${pctVal}%"></i></div>
          <span class="progress-num" data-wp-num="${unit.id}">${p.done}/${p.total}</span>
        </div>
      </div>
      ${wp.kind === 'form' && wp.wordBank?.length ? `
        <div class="card soft flat" style="padding:12px">
          <div class="small muted" style="margin-bottom:8px">词库 · 点击可填入输入框</div>
          <div class="bank-chips">
            ${wp.wordBank.map((w) => `<button type="button" class="bank-chip" data-bank-word="${esc(w)}">${esc(w)}</button>`).join('')}
          </div>
        </div>` : ''}
      ${wp.questions.map((q) => questionHtml(unit, q, data)).join('')}
    </section>`;
}

export function renderVocab(root, ctx) {
  const data = window.COURSE_DATA;
  const state = getState();
  const selected = ctx.query.u && data.units.some((u) => u.id === ctx.query.u) ? ctx.query.u : 'all';
  const focusN = ctx.query.focus ? Number(ctx.query.focus) : null;
  const units = selected === 'all' ? data.units : data.units.filter((u) => u.id === selected);

  const totalDone = data.units.reduce((acc, u) => acc + unitProgress(data, u.id).done, 0);
  const totalAll = data.units.reduce((acc, u) => acc + unitProgress(data, u.id).total, 0);

  root.innerHTML = `
    <div class="page-head">
      <div>
        <div class="eyebrow">Part II · Vocabulary</div>
        <h1 class="page-title">词汇与短语</h1>
        <div class="subtitle">Words and phrases · 共 ${totalAll} 题 · 已掌握 <span data-vocab-total>${totalDone}</span> 题</div>
      </div>
    </div>
    ${practiceTabs('vocab')}
    <div class="chips">
      <a class="chip ${selected === 'all' ? 'active' : ''}" href="#/practice/vocab">全部</a>
      ${data.units.map((u) => {
        const p = unitProgress(data, u.id);
        return `<a class="chip ${selected === u.id ? 'active' : ''}" data-vocab-chip="${u.id}" href="#/practice/vocab?u=${u.id}">Unit ${u.number} · ${p.done}/${p.total}</a>`;
      }).join('')}
    </div>
    ${units.map((u) => unitSectionHtml(u, data)).join('')}
  `;

  // mark focused card
  if (focusN) {
    root.querySelectorAll('.q-card').forEach((c) => {
      if (Number(c.dataset.q) === focusN) c.classList.add('focus');
    });
  }

  // remember last focused input per unit block (for bank chip insertion)
  root.addEventListener('focusin', (e) => {
    if (e.target.matches('[data-answer-input]')) {
      const block = e.target.closest('.unit-block');
      if (block) block._lastInput = e.target;
    }
  });

  function refreshProgress(unitId) {
    const p = unitProgress(data, unitId);
    const bar = root.querySelector(`[data-wp-bar="${unitId}"] i`);
    const num = root.querySelector(`[data-wp-num="${unitId}"]`);
    if (bar) bar.style.width = `${p.total ? Math.round(p.done / p.total * 100) : 0}%`;
    if (num) num.textContent = `${p.done}/${p.total}`;
    const unit = data.units.find((u) => u.id === unitId);
    const chip = root.querySelector(`[data-vocab-chip="${unitId}"]`);
    if (chip && unit) chip.textContent = `Unit ${unit.number} · ${p.done}/${p.total}`;
    const totalEl = root.querySelector('[data-vocab-total]');
    if (totalEl) totalEl.textContent = computeStats(data).wp.done;
  }

  function findQuestion(unitId, n) {
    const unit = data.units.find((u) => u.id === unitId);
    return { unit, q: unit?.wordsAndPhrases?.questions.find((x) => x.n === Number(n)) };
  }

  function showAnswerSlot(card, correct, html, explanation) {
    const slot = card.querySelector('.answer-slot');
    slot.innerHTML = `
      <div class="answer-box ${correct ? 'ok' : 'bad'}">
        <span>${correct ? '✓' : '✗'}</span>
        <div class="grow">${html}</div>
      </div>
      ${explanation ? `<div class="explain-box" data-lookup><div class="explain-title">解析</div>${esc(explanation)}</div>` : ''}
      <button type="button" class="btn ghost small" data-action="retry" style="margin-top:6px">再练一次</button>`;
  }

  function setStatus(card, correct) {
    const badge = card.querySelector('[data-status]');
    if (badge) {
      badge.className = `badge ${correct ? 'ok' : 'danger'}`;
      badge.textContent = correct ? '已掌握' : '上次答错';
    }
  }

  root.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-bank-word]');
    if (chip) {
      const block = chip.closest('.unit-block');
      const input = block?._lastInput || block?.querySelector('[data-answer-input]:not(:disabled)');
      if (input && !input.disabled) {
        input.value = chip.dataset.bankWord;
        input.focus();
      }
      return;
    }

    const opt = e.target.closest('.option');
    if (opt) {
      const card = opt.closest('.q-card');
      if (!card || card.dataset.answered === '1') return;
      const block = card.closest('.unit-block');
      const unitId = block.dataset.unit;
      const { q } = findQuestion(unitId, card.dataset.q);
      if (!q) return;
      const label = opt.dataset.label;
      const correct = label === q.answer;
      const chosen = q.options.find((o) => o.label === label);
      card.dataset.answered = '1';
      card.querySelectorAll('.option').forEach((b) => {
        b.disabled = true;
        if (b.dataset.label === q.answer) b.classList.add('correct');
        else if (b === opt && !correct) b.classList.add('wrong');
      });
      recordWp(unitId, q, chosen ? `${chosen.label}. ${chosen.text}` : label, correct);
      setStatus(card, correct);
      refreshProgress(unitId);
      if (correct) {
        showAnswerSlot(card, true, `回答正确 · 答案 <strong>${esc(q.answer)}. ${esc(q.answerText)}</strong>`, q.explanation);
      } else {
        showAnswerSlot(card, false, `正确答案：<strong>${esc(q.answer)}. ${esc(q.answerText)}</strong><br><span class="small">你的选择：${esc(label)}. ${esc(chosen?.text || '')}</span>`, q.explanation);
      }
      return;
    }

    const actionBtn = e.target.closest('[data-action]');
    if (!actionBtn) return;
    const card = actionBtn.closest('.q-card');
    if (!card) return;
    const block = card.closest('.unit-block');
    const unitId = block.dataset.unit;
    const { q } = findQuestion(unitId, card.dataset.q);
    if (!q) return;
    const action = actionBtn.dataset.action;

    if (action === 'retry') {
      card.dataset.answered = '';
      card.querySelector('.answer-slot').innerHTML = '';
      card.querySelectorAll('.option').forEach((b) => {
        b.disabled = false;
        b.classList.remove('correct', 'wrong', 'selected');
      });
      const input = card.querySelector('[data-answer-input]');
      const submit = card.querySelector('[data-action="check-form"]');
      const reveal = card.querySelector('[data-action="reveal-form"]');
      if (input) { input.disabled = false; input.value = ''; input.focus(); }
      if (submit) submit.disabled = false;
      if (reveal) reveal.disabled = false;
      return;
    }

    if (action === 'check-form' || action === 'reveal-form') {
      if (card.dataset.answered === '1') return;
      const input = card.querySelector('[data-answer-input]');
      const raw = action === 'reveal-form' ? '' : (input?.value || '').trim();
      if (action === 'check-form' && !raw) { toast('先输入答案'); return; }
      const correct = action !== 'reveal-form' && norm(raw) === norm(q.answerText || q.answer);
      card.dataset.answered = '1';
      if (input) input.disabled = true;
      card.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      recordWp(unitId, q, raw, correct);
      setStatus(card, correct);
      refreshProgress(unitId);
      if (correct) {
        showAnswerSlot(card, true, `回答正确 · 答案 <strong>${esc(q.answerText)}</strong>`, q.explanation);
      } else {
        showAnswerSlot(card, false,
          `参考答案：<strong>${esc(q.answerText)}</strong><br><span class="small">${action === 'reveal-form' ? '已记入错题本，注意正确词形。' : `你的答案：${esc(raw)} · 注意正确词形。`}</span>`, q.explanation);
      }
    }
  });

  root.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-answer-input]')) {
      e.preventDefault();
      const card = e.target.closest('.q-card');
      const btn = card?.querySelector('[data-action="check-form"]');
      if (btn && !btn.disabled) btn.click();
    }
  });
}
